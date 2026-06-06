import { describe, it, expect } from 'vitest';
import { fieldAt, fieldBounds } from '../../src/creator/scalar-field.js';
import { createCreature } from '../../src/creator/creature-model.js';

const oneJoint = { joints: [{ x: 0, y: 0, z: 0, radius: 1 }] };
const twoJoints = { joints: [{ x: 0, y: 0, z: -1, radius: 1 }, { x: 0, y: 0, z: 1, radius: 1 }] };

describe('fieldAt', () => {
    it('высоко у центра сустава, низко вдали', () => {
        const near = fieldAt(0.1, 0, 0, oneJoint);
        const far = fieldAt(10, 0, 0, oneJoint);
        expect(near).toBeGreaterThan(1);
        expect(far).toBeLessThan(0.1);
    });

    it('одиночный сустав: поверхность (f=1) примерно на радиусе', () => {
        // f = r^2/d^2 = 1 при d = r = 1.
        expect(fieldAt(1, 0, 0, oneJoint)).toBeCloseTo(1, 1);
    });

    it('между двумя суставами поле повышено (блендинг)', () => {
        // На оси между суставами вклад обеих костей складывается -> заметно выше 0.
        const mid = fieldAt(0, 0, 0, twoJoints);
        expect(mid).toBeGreaterThan(1);
    });

    it('пустая модель даёт 0', () => {
        expect(fieldAt(0, 0, 0, { joints: [] })).toBe(0);
    });
});

describe('fieldBounds', () => {
    it('бокс покрывает все суставы с запасом радиуса', () => {
        const b = fieldBounds(oneJoint);
        expect(b.min.x).toBeLessThan(-1);
        expect(b.max.x).toBeGreaterThan(1);
        expect(b.min.x).toBeLessThan(b.max.x);
    });

    it('для дефолтного существа бокс охватывает крайние суставы', () => {
        const model = createCreature();
        const b = fieldBounds(model);
        const zs = model.joints.map((j) => j.z);
        expect(b.min.z).toBeLessThan(Math.min(...zs));
        expect(b.max.z).toBeGreaterThan(Math.max(...zs));
    });
});
