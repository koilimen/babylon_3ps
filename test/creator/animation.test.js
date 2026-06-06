import { describe, it, expect } from 'vitest';
import { poseAt } from '../../src/creator/animation.js';

describe('poseAt', () => {
    it('возвращает по одному углу на кость', () => {
        const angles = poseAt(0.5, 5, {});
        expect(angles).toHaveLength(5);
    });

    it('амплитуда ограничивает углы', () => {
        const amplitude = 0.4;
        for (let t = 0; t < 5; t += 0.1) {
            for (const a of poseAt(t, 6, { amplitude })) {
                expect(Math.abs(a)).toBeLessThanOrEqual(amplitude + 1e-9);
            }
        }
    });

    it('волна бежит по цепочке: фазовый сдвиг между костями', () => {
        const opts = { amplitude: 0.3, speed: 3, phasePerBone: 0.8 };
        const angles = poseAt(1.0, 4, opts);
        // Соседние кости не синфазны (волна распространяется).
        expect(angles[0]).not.toBeCloseTo(angles[1], 5);
    });

    it('сдвиг времени на phasePerBone/speed повторяет позу соседней кости', () => {
        const opts = { amplitude: 0.3, speed: 3, phasePerBone: 0.8 };
        const t = 0.7;
        const dt = opts.phasePerBone / opts.speed;
        const a = poseAt(t, 4, opts);
        const b = poseAt(t + dt, 4, opts);
        // angle_i(t) = amplitude*sin(speed*t - i*phase); angle_{i+1}(t+dt) совпадает.
        expect(b[1]).toBeCloseTo(a[0], 6);
        expect(b[2]).toBeCloseTo(a[1], 6);
    });
});
