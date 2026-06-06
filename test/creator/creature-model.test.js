import { describe, it, expect } from 'vitest';
import {
    createCreature,
    applyTemplate,
    templateParams,
    setSpineRadius,
    addSpineJoint,
    removeSpineJoint,
    setParam,
    MIN_RADIUS,
    TEMPLATES,
} from '../../src/creator/creature-model.js';

describe('creature-model', () => {
    it('дефолт — четвероногое с позвоночником и группами параметров', () => {
        const m = createCreature();
        expect(m.template).toBe('quadruped');
        expect(m.spine.length).toBeGreaterThanOrEqual(3);
        expect(m.legs.pairs).toBe(2);
        expect(m.head.size).toBeGreaterThan(0);
        expect(m.eyes.size).toBeGreaterThan(0);
        expect(m.mouth.enabled).toBe(true);
    });

    it('каждый шаблон даёт валидный набор параметров', () => {
        for (const t of TEMPLATES) {
            const p = templateParams(t);
            expect(p.template).toBe(t);
            expect(Array.isArray(p.spine)).toBe(true);
            expect(p.spine.length).toBeGreaterThanOrEqual(2);
            expect(p.legs.pairs).toBeGreaterThanOrEqual(0);
        }
    });

    it('шаблоны не делят ссылки (мутация одной модели не трогает другую)', () => {
        const a = createCreature();
        const b = createCreature();
        a.spine[0] = 99;
        a.legs.length = 5;
        expect(b.spine[0]).not.toBe(99);
        expect(b.legs.length).not.toBe(5);
    });

    it('applyTemplate переключает пресет на месте (та же ссылка)', () => {
        const m = createCreature();
        const ref = m;
        applyTemplate(m, 'biped');
        expect(m).toBe(ref);
        expect(m.template).toBe('biped');
        expect(m.arms.enabled).toBe(true);
    });

    it('setSpineRadius применяет нижнюю границу', () => {
        const m = createCreature();
        setSpineRadius(m, 0, -5);
        expect(m.spine[0]).toBeGreaterThanOrEqual(MIN_RADIUS);
    });

    it('addSpineJoint удлиняет цепочку', () => {
        const m = createCreature();
        const n = m.spine.length;
        addSpineJoint(m);
        expect(m.spine.length).toBe(n + 1);
        expect(m.spine[m.spine.length - 1]).toBeGreaterThanOrEqual(MIN_RADIUS);
    });

    it('removeSpineJoint не опускается ниже двух позвонков', () => {
        const m = createCreature();
        for (let i = 0; i < 10; i++) removeSpineJoint(m, 0);
        expect(m.spine.length).toBe(2);
    });

    it('setParam меняет значение в группе и игнорирует неизвестные ключи', () => {
        const m = createCreature();
        setParam(m, 'legs', 'length', 1.9);
        expect(m.legs.length).toBe(1.9);
        setParam(m, 'legs', 'nope', 5);
        expect(m.legs.nope).toBeUndefined();
    });
});
