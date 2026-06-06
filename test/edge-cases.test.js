import { describe, it, expect } from 'vitest';
import { stepPlayer } from '../src/collision.js';
import { computeMovement, horizontalForward } from '../src/physics.js';
import { clamp } from '../src/math-utils.js';
import { CONFIG } from '../src/config.js';

const HALF = { x: 0.5, y: 1, z: 0.5 };

// Сплошной блок (как реальные объекты сцены): от земли до верха y=2.
const solidBox = { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 } };
// Тонкая платформа: верх на y=2, толщина 0.1 — крайний случай, в сцене не встречается.
const platform = { min: { x: -1, y: 1.9, z: -1 }, max: { x: 1, y: 2, z: 1 } };

describe('туннелирование при больших dt', () => {
    it('при ограниченном dt игрок корректно приземляется на сплошной блок', () => {
        const pos = { x: 0, y: 10, z: 0 };
        let velocityY = 0;
        let onGround = false;
        for (let i = 0; i < 1000 && !onGround; i++) {
            const r = stepPlayer(pos, velocityY, HALF, { x: 0, z: 0 }, [solidBox], CONFIG, CONFIG.physics.maxDeltaTime);
            velocityY = r.velocityY;
            onGround = r.onGround;
        }
        expect(onGround).toBe(true);
        expect(pos.y).toBeCloseTo(solidBox.max.y + HALF.y); // встал на верх блока (y=3)
    });

    it('один огромный dt приводит к проскоку сквозь платформу (документируем failure mode)', () => {
        const pos = { x: 0, y: 10, z: 0 };
        // Большой dt: за один шаг игрок перепрыгивает зону привязки платформы.
        const r = stepPlayer(pos, 0, HALF, { x: 0, z: 0 }, [platform], CONFIG, 1);
        // Платформу проскочил — оказался на земле, а не на ней (y=3). Это и есть
        // причина, по которой dt ограничивается maxDeltaTime в кадровом цикле.
        expect(pos.y).toBeLessThan(platform.max.y);
        expect(pos.y).toBeCloseTo(CONFIG.world.groundY);
        expect(r.onGround).toBe(true);
    });
});

describe('защита от NaN', () => {
    it('computeMovement с нулевым forward и всеми клавишами не даёт NaN', () => {
        const out = computeMovement({ x: 0, y: 0, z: 0 }, { forward: true, backward: true, left: true, right: true }, 5);
        expect(out.moved).toBe(false);
        expect(Number.isNaN(out.x)).toBe(false);
        expect(Number.isNaN(out.z)).toBe(false);
    });

    it('horizontalForward в совпадающей точке не даёт NaN', () => {
        const out = horizontalForward({ x: 2, y: 1, z: 3 }, { x: 2, y: 9, z: 3 });
        expect(Number.isNaN(out.x)).toBe(false);
        expect(Number.isNaN(out.z)).toBe(false);
    });
});

describe('кламп угла камеры beta', () => {
    it('не опускается ниже нижнего предела', () => {
        const b = clamp(-10, CONFIG.camera.lowerBetaLimit, CONFIG.camera.upperBetaLimit);
        expect(b).toBe(CONFIG.camera.lowerBetaLimit);
    });

    it('не поднимается выше верхнего предела', () => {
        const b = clamp(10, CONFIG.camera.lowerBetaLimit, CONFIG.camera.upperBetaLimit);
        expect(b).toBe(CONFIG.camera.upperBetaLimit);
    });
});
