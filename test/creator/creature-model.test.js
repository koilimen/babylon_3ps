import { describe, it, expect } from 'vitest';
import {
    createCreature,
    addJoint,
    removeJoint,
    moveJoint,
    setRadius,
    jointPositions,
} from '../../src/creator/creature-model.js';

describe('creature-model', () => {
    it('дефолтное существо имеет цепочку суставов с радиусами', () => {
        const m = createCreature();
        expect(m.joints.length).toBeGreaterThanOrEqual(3);
        for (const j of m.joints) {
            expect(j.radius).toBeGreaterThan(0);
        }
    });

    it('addJoint продолжает цепочку', () => {
        const m = createCreature();
        const n = m.joints.length;
        addJoint(m);
        expect(m.joints.length).toBe(n + 1);
    });

    it('addJoint с явным суставом добавляет именно его (с нижней границей радиуса)', () => {
        const m = createCreature();
        addJoint(m, { x: 5, y: 1, z: 2, radius: 0.01 });
        const last = m.joints[m.joints.length - 1];
        expect(last.x).toBe(5);
        expect(last.radius).toBeGreaterThanOrEqual(0.05);
    });

    it('removeJoint удаляет, но не опускается ниже двух суставов', () => {
        const m = { joints: [{ x: 0, y: 0, z: 0, radius: 1 }, { x: 0, y: 0, z: 1, radius: 1 }] };
        removeJoint(m, 0);
        expect(m.joints.length).toBe(2); // защита от слишком короткой цепочки
    });

    it('moveJoint меняет позицию', () => {
        const m = createCreature();
        moveJoint(m, 0, { x: 3, z: -5 });
        expect(m.joints[0].x).toBe(3);
        expect(m.joints[0].z).toBe(-5);
    });

    it('setRadius применяет нижнюю границу', () => {
        const m = createCreature();
        setRadius(m, 0, -2);
        expect(m.joints[0].radius).toBeGreaterThan(0);
    });

    it('jointPositions возвращает только координаты', () => {
        const m = createCreature();
        const pts = jointPositions(m);
        expect(pts).toHaveLength(m.joints.length);
        expect(pts[0]).toEqual({ x: m.joints[0].x, y: m.joints[0].y, z: m.joints[0].z });
    });
});
