import { describe, it, expect } from 'vitest';
import {
    overlaps3D,
    resolveHorizontal,
    resolveVertical,
    resolveGround,
    stepPlayer,
} from '../src/collision.js';
import { CONFIG } from '../src/config.js';

const HALF = { x: 0.5, y: 1, z: 0.5 };
const COL = CONFIG.collision;

// Высокий блок: основание 0, верх 3.
const tallBox = { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 3, z: 2 } };

describe('overlaps3D', () => {
    it('true при пересечении по всем осям', () => {
        expect(overlaps3D({ x: 1, y: 1.5, z: 1 }, HALF, tallBox)).toBe(true);
    });

    it('false при разрыве по одной оси', () => {
        expect(overlaps3D({ x: 10, y: 1.5, z: 1 }, HALF, tallBox)).toBe(false);
    });
});

describe('resolveHorizontal', () => {
    it('выталкивает игрока из высокого блока по оси наименьшего проникновения (X)', () => {
        const pos = { x: -0.3, y: 1.5, z: 1 };
        resolveHorizontal(pos, HALF, [tallBox], COL);
        // Игрок встаёт ровно у грани min.x: правый край игрока = box.min.x.
        expect(pos.x + HALF.x).toBeCloseTo(tallBox.min.x);
    });

    it('выталкивает по Z, когда проникновение по Z меньше', () => {
        const pos = { x: 1, y: 1.5, z: -0.3 };
        resolveHorizontal(pos, HALF, [tallBox], COL);
        expect(pos.z + HALF.z).toBeCloseTo(tallBox.min.z);
    });

    it('не блокирует низкий объект (ступенька) — на него можно зайти', () => {
        const lowBox = { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 0.3, z: 2 } };
        const pos = { x: 1, y: 1, z: 1 };
        resolveHorizontal(pos, HALF, [lowBox], COL);
        expect(pos.x).toBe(1);
        expect(pos.z).toBe(1);
    });

    it('не трогает игрока вне объекта', () => {
        const pos = { x: 10, y: 1, z: 10 };
        resolveHorizontal(pos, HALF, [tallBox], COL);
        expect(pos.x).toBe(10);
    });
});

describe('resolveVertical', () => {
    it('ставит падающего игрока на верх объекта', () => {
        const pos = { x: 1, y: 2.9, z: 1 }; // низ 1.9 в зоне привязки к верху 2... верх блока 3
        const box = { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 2, z: 2 } };
        const res = resolveVertical(pos, HALF, -5, box ? [box] : [], COL);
        expect(pos.y).toBeCloseTo(box.max.y + HALF.y);
        expect(res.velocityY).toBe(0);
        expect(res.onGround).toBe(true);
    });

    it('гасит подъём при ударе головой о низ объекта', () => {
        const box = { min: { x: 0, y: 4, z: 0 }, max: { x: 2, y: 6, z: 2 } };
        const pos = { x: 1, y: 3.1, z: 1 }; // верх 4.1 в зоне низа 4
        const res = resolveVertical(pos, HALF, 5, [box], COL);
        expect(pos.y).toBeCloseTo(box.min.y - HALF.y);
        expect(res.velocityY).toBe(0);
        expect(res.onGround).toBe(false);
    });

    it('не реагирует, если игрок горизонтально не над объектом', () => {
        const box = { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 2, z: 2 } };
        const pos = { x: 10, y: 2.9, z: 1 };
        const res = resolveVertical(pos, HALF, -5, [box], COL);
        expect(res.onGround).toBe(false);
        expect(pos.y).toBe(2.9);
    });
});

describe('resolveGround', () => {
    it('ставит игрока на землю, если он не на объекте', () => {
        const pos = { x: 0, y: 0.4, z: 0 };
        const res = resolveGround(pos, -5, CONFIG.world.groundY, false);
        expect(pos.y).toBe(CONFIG.world.groundY);
        expect(res.velocityY).toBe(0);
        expect(res.onGround).toBe(true);
    });

    it('не трогает игрока, уже стоящего на объекте', () => {
        const pos = { x: 0, y: 0.4, z: 0 };
        const res = resolveGround(pos, 0, CONFIG.world.groundY, true);
        expect(pos.y).toBe(0.4);
        expect(res.onGround).toBe(true);
    });
});

describe('stepPlayer (полный шаг)', () => {
    it('игрок падает и приземляется на землю', () => {
        const pos = { x: 0, y: 5, z: 0 };
        let velocityY = 0;
        let onGround = false;
        for (let i = 0; i < 200 && !onGround; i++) {
            const r = stepPlayer(pos, velocityY, HALF, { x: 0, z: 0 }, [], CONFIG, 1 / 60);
            velocityY = r.velocityY;
            onGround = r.onGround;
        }
        expect(onGround).toBe(true);
        expect(pos.y).toBeCloseTo(CONFIG.world.groundY);
    });

    it('движение в высокий блок блокируется горизонтально', () => {
        // Игрок стоит слева от блока (правый край -0.1) и шагает вправо внутрь него.
        const pos = { x: -0.6, y: 1, z: 1 };
        stepPlayer(pos, 0, HALF, { x: 0.5, z: 0 }, [tallBox], CONFIG, 1 / 60);
        // Вытолкнут обратно: правый край игрока упирается в грань блока.
        expect(pos.x + HALF.x).toBeCloseTo(tallBox.min.x);
    });
});
