import { describe, it, expect } from 'vitest';
import { buildCreature } from '../../src/creator/creature-build.js';
import { createCreature, setParam } from '../../src/creator/creature-model.js';

describe('buildCreature', () => {
    it('квадрупед: 4 ноги (2 пары), голова последним суставом, пара глаз', () => {
        const built = buildCreature(createCreature('quadruped'));
        const legs = built.limbs.filter((l) => l.kind === 'leg');
        expect(legs.length).toBe(4);
        expect(built.spine[built.spine.length - 1].kind).toBe('head');
        expect(built.eyes.length).toBe(2);
        expect(built.mouth).not.toBeNull();
    });

    it('стопы стоят на земле (y ≈ 0)', () => {
        const built = buildCreature(createCreature('quadruped'));
        for (const leg of built.limbs.filter((l) => l.kind === 'leg')) {
            const foot = leg.joints[leg.joints.length - 1];
            expect(foot.y).toBeCloseTo(0, 5);
        }
    });

    it('длиннее ноги — выше тело (стопы остаются на земле)', () => {
        const m = createCreature('quadruped');
        const low = buildCreature(m).standHeight;
        setParam(m, 'legs', 'length', m.legs.length + 1);
        const built = buildCreature(m);
        expect(built.standHeight).toBeGreaterThan(low);
        for (const leg of built.limbs.filter((l) => l.kind === 'leg')) {
            expect(leg.joints[leg.joints.length - 1].y).toBeCloseTo(0, 5);
        }
    });

    it('билатеральная симметрия: левая и правая ноги зеркальны по X', () => {
        const built = buildCreature(createCreature('quadruped'));
        const left = built.limbs.filter((l) => l.kind === 'leg' && l.side === 'L');
        const right = built.limbs.filter((l) => l.kind === 'leg' && l.side === 'R');
        expect(left.length).toBe(right.length);
        for (let p = 0; p < left.length; p++) {
            const L = left.find((l) => l.pairIndex === p);
            const R = right.find((l) => l.pairIndex === p);
            for (let j = 0; j < L.joints.length; j++) {
                expect(L.joints[j].x).toBeCloseTo(-R.joints[j].x, 6);
                expect(L.joints[j].y).toBeCloseTo(R.joints[j].y, 6);
                expect(L.joints[j].z).toBeCloseTo(R.joints[j].z, 6);
            }
        }
    });

    it('глаза симметричны и сидят на голове', () => {
        const built = buildCreature(createCreature('quadruped'));
        const [a, b] = built.eyes;
        expect(a.x).toBeCloseTo(-b.x, 6);
        expect(a.y).toBeCloseTo(b.y, 6);
        const head = built.spine[built.spine.length - 1];
        // Глаза рядом с головой, не на другом конце тела.
        expect(Math.abs(a.z - head.z)).toBeLessThan(head.radius + a.radius + 0.5);
    });

    it('число пар ног управляется параметром legs.pairs', () => {
        const m = createCreature('quadruped');
        setParam(m, 'legs', 'pairs', 3);
        const built = buildCreature(m);
        expect(built.limbs.filter((l) => l.kind === 'leg').length).toBe(6);
    });

    it('attachIndex каждой конечности указывает на существующий позвонок', () => {
        const built = buildCreature(createCreature('quadruped'));
        for (const limb of built.limbs) {
            expect(limb.attachIndex).toBeGreaterThanOrEqual(0);
            expect(limb.attachIndex).toBeLessThan(built.spine.length);
        }
    });

    it('двуногое: 2 ноги + 2 руки, вертикальный позвоночник', () => {
        const built = buildCreature(createCreature('biped'));
        expect(built.limbs.filter((l) => l.kind === 'leg').length).toBe(2);
        expect(built.limbs.filter((l) => l.kind === 'arm').length).toBe(2);
        const ys = built.spine.map((j) => j.y);
        // У вертикального позвоночника высоты заметно различаются.
        expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(1);
    });

    it('блоб: без ног, лежит на земле, голова есть', () => {
        const built = buildCreature(createCreature('blob'));
        expect(built.limbs.filter((l) => l.kind === 'leg').length).toBe(0);
        expect(built.spine[built.spine.length - 1].kind).toBe('head');
    });

    it('выключенный рот даёт mouth = null', () => {
        const m = createCreature('quadruped');
        setParam(m, 'mouth', 'enabled', false);
        expect(buildCreature(m).mouth).toBeNull();
    });
});
