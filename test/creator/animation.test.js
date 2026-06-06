import { describe, it, expect } from 'vitest';
import { poseCreature } from '../../src/creator/animation.js';

// Минимальный набор костей разных видов.
const bones = [
    { kind: 'spine', side: 'C', pairIndex: -1 },
    { kind: 'head', side: 'C', pairIndex: -1 },
    { kind: 'leg', side: 'L', pairIndex: 0 },
    { kind: 'leg', side: 'R', pairIndex: 0 },
    { kind: 'arm', side: 'L', pairIndex: 0 },
];

describe('poseCreature', () => {
    it('возвращает по позе {yaw,pitch,roll} на кость', () => {
        const poses = poseCreature(0.5, bones, {});
        expect(poses).toHaveLength(bones.length);
        for (const p of poses) {
            expect(p).toHaveProperty('yaw');
            expect(p).toHaveProperty('pitch');
            expect(p).toHaveProperty('roll');
        }
    });

    it('амплитуда ограничивает все углы', () => {
        const amplitude = 0.3;
        for (let t = 0; t < 5; t += 0.2) {
            for (const p of poseCreature(t, bones, { amplitude })) {
                expect(Math.abs(p.yaw)).toBeLessThanOrEqual(amplitude + 1e-9);
                expect(Math.abs(p.pitch)).toBeLessThanOrEqual(amplitude + 1e-9);
                expect(Math.abs(p.roll)).toBeLessThanOrEqual(amplitude + 1e-9);
            }
        }
    });

    it('ноги реально двигаются (ненулевой pitch на каком-то t)', () => {
        let moved = false;
        for (let t = 0; t < 3 && !moved; t += 0.1) {
            const poses = poseCreature(t, bones, { amplitude: 0.2, speed: 2 });
            if (Math.abs(poses[2].pitch) > 0.05) moved = true;
        }
        expect(moved).toBe(true);
    });

    it('левая и правая нога одной пары — в противофазе', () => {
        const poses = poseCreature(0.83, bones, { amplitude: 0.2, speed: 2 });
        const legL = poses[2].pitch; // L, pair 0
        const legR = poses[3].pitch; // R, pair 0
        expect(legL).toBeCloseTo(-legR, 6);
    });

    it('позвоночник двигается слабее ног (мелкое покачивание)', () => {
        let maxSpine = 0;
        let maxLeg = 0;
        for (let t = 0; t < 3; t += 0.1) {
            const poses = poseCreature(t, bones, { amplitude: 0.3, speed: 2 });
            maxSpine = Math.max(maxSpine, Math.abs(poses[0].roll), Math.abs(poses[0].pitch), Math.abs(poses[0].yaw));
            maxLeg = Math.max(maxLeg, Math.abs(poses[2].pitch));
        }
        expect(maxSpine).toBeLessThan(maxLeg);
    });

    it('детерминирована: одинаковый вход — одинаковый выход', () => {
        const a = poseCreature(1.234, bones, { amplitude: 0.25, speed: 3 });
        const b = poseCreature(1.234, bones, { amplitude: 0.25, speed: 3 });
        expect(a).toEqual(b);
    });
});
