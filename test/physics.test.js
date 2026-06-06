import { describe, it, expect } from 'vitest';
import { horizontalForward, computeMovement, applyGravity } from '../src/physics.js';

const len2 = (v) => Math.hypot(v.x, v.z);

describe('horizontalForward', () => {
    it('возвращает горизонтальный единичный вектор от from к to', () => {
        const out = horizontalForward({ x: 0, y: 5, z: 0 }, { x: 3, y: 0, z: 4 });
        expect(out.y).toBe(0);
        expect(len2(out)).toBeCloseTo(1);
        expect(out.x).toBeCloseTo(0.6);
        expect(out.z).toBeCloseTo(0.8);
    });

    it('игнорирует разницу по вертикали', () => {
        const out = horizontalForward({ x: 0, y: 0, z: 0 }, { x: 0, y: 100, z: 2 });
        expect(out.z).toBeCloseTo(1);
        expect(out.y).toBe(0);
    });

    it('возвращает нулевой вектор без NaN при совпадении по горизонтали', () => {
        const out = horizontalForward({ x: 1, y: 0, z: 1 }, { x: 1, y: 9, z: 1 });
        expect(out.x).toBe(0);
        expect(out.z).toBe(0);
        expect(Number.isNaN(out.x)).toBe(false);
    });
});

describe('computeMovement', () => {
    const forward = { x: 0, y: 0, z: 1 };

    it('движение вперёд идёт вдоль forward', () => {
        const out = computeMovement(forward, { forward: true }, 2);
        expect(out.moved).toBe(true);
        expect(out.x).toBeCloseTo(0);
        expect(out.z).toBeCloseTo(2);
    });

    it('назад инвертирует forward', () => {
        const out = computeMovement(forward, { backward: true }, 2);
        expect(out.z).toBeCloseTo(-2);
    });

    it('влево перпендикулярно forward', () => {
        const out = computeMovement(forward, { left: true }, 1);
        expect(out.x).toBeCloseTo(-1);
        expect(out.z).toBeCloseTo(0);
    });

    it('диагональ нормализуется — итоговая длина равна distance', () => {
        const out = computeMovement(forward, { forward: true, left: true }, 3);
        expect(len2(out)).toBeCloseTo(3);
    });

    it('противоположные клавиши гасят движение (moved=false)', () => {
        const out = computeMovement(forward, { forward: true, backward: true }, 5);
        expect(out.moved).toBe(false);
        expect(out.x).toBe(0);
        expect(out.z).toBe(0);
    });

    it('без клавиш движения нет', () => {
        const out = computeMovement(forward, {}, 5);
        expect(out.moved).toBe(false);
    });

    it('угол поворота соответствует направлению', () => {
        const out = computeMovement(forward, { forward: true }, 1);
        expect(out.angle).toBeCloseTo(Math.atan2(0, 1));
    });
});

describe('applyGravity', () => {
    it('уменьшает вертикальную скорость на gravity*dt', () => {
        expect(applyGravity(0, 30, 0.1)).toBeCloseTo(-3);
    });

    it('накапливается за несколько шагов', () => {
        let v = 0;
        v = applyGravity(v, 30, 0.1);
        v = applyGravity(v, 30, 0.1);
        expect(v).toBeCloseTo(-6);
    });
});
