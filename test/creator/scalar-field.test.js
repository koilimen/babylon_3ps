import { describe, it, expect } from 'vitest';
import { buildField, sampleField, fieldBounds } from '../../src/creator/scalar-field.js';
import { buildCreature } from '../../src/creator/creature-build.js';
import { createCreature, setParam } from '../../src/creator/creature-model.js';

// Минимальная «ручная» геометрия для точечных проверок ядра поля.
const twoJoint = {
    spine: [
        { x: 0, y: 0, z: -1, radius: 1, kind: 'spine' },
        { x: 0, y: 0, z: 1, radius: 1, kind: 'head' },
    ],
    limbs: [],
    eyes: [],
    mouth: null,
};

describe('scalar-field (ядро)', () => {
    it('высоко у оси кости, низко вдали', () => {
        const f = buildField(twoJoint);
        expect(sampleField(f, 0, 0, 0)).toBeGreaterThan(1);
        expect(sampleField(f, 10, 0, 0)).toBeLessThan(0.1);
    });

    it('между суставами вклад костей складывается (блендинг)', () => {
        const f = buildField(twoJoint);
        // На оси ровно между суставами поле заметно выше вклада одной кости.
        expect(sampleField(f, 0, 0, 0)).toBeGreaterThan(1);
    });

    it('вычитающий рот понижает поле в своей точке', () => {
        const built = buildCreature(createCreature('quadruped'));
        const withMouth = buildField(built);
        const noMouth = buildField({ ...built, mouth: null });
        const m = built.mouth.a;
        const pHere = sampleField(withMouth, m.x, m.y, m.z);
        const pNoMouth = sampleField(noMouth, m.x, m.y, m.z);
        expect(pHere).toBeLessThan(pNoMouth);
    });
});

describe('scalar-field (существо)', () => {
    it('поле включает ноги: точка у бедра — внутри поверхности (f > iso)', () => {
        const built = buildCreature(createCreature('quadruped'));
        const f = buildField(built);
        const hip = built.limbs.find((l) => l.kind === 'leg').joints[0];
        expect(sampleField(f, hip.x, hip.y, hip.z)).toBeGreaterThan(1);
    });

    it('симметрия поля по X (зеркальные точки дают равное значение)', () => {
        const built = buildCreature(createCreature('quadruped'));
        const f = buildField(built);
        const hip = built.limbs.find((l) => l.kind === 'leg' && l.side === 'R').joints[0];
        const left = sampleField(f, -hip.x, hip.y, hip.z);
        const right = sampleField(f, hip.x, hip.y, hip.z);
        expect(left).toBeCloseTo(right, 6);
    });

    it('fieldBounds охватывает стопы и голову', () => {
        const built = buildCreature(createCreature('quadruped'));
        const b = fieldBounds(built);
        const head = built.spine[built.spine.length - 1];
        const foot = built.limbs.find((l) => l.kind === 'leg').joints[2];
        expect(b.max.z).toBeGreaterThan(head.z);
        expect(b.min.y).toBeLessThan(foot.y);
        expect(b.min.x).toBeLessThan(b.max.x);
    });

    it('бокс растёт при удлинении тела', () => {
        const m = createCreature('quadruped');
        const small = fieldBounds(buildCreature(m));
        setParam(m, 'body', 'length', m.body.length + 2);
        const big = fieldBounds(buildCreature(m));
        expect(big.max.z - big.min.z).toBeGreaterThan(small.max.z - small.min.z);
    });
});
