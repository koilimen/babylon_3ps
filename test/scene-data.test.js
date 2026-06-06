import { describe, it, expect } from 'vitest';
import { SCENE_OBJECTS, GLOWING_OBJECTS, computeAABB } from '../src/scene-data.js';

describe('данные сцены', () => {
    it('содержат ожидаемое число объектов', () => {
        expect(SCENE_OBJECTS).toHaveLength(22);
        expect(GLOWING_OBJECTS).toHaveLength(3);
    });

    it('все имена уникальны', () => {
        const names = SCENE_OBJECTS.map((o) => o.name);
        expect(new Set(names).size).toBe(names.length);
    });
});

describe('computeAABB', () => {
    it('куб: половинные размеры из width/depth, верх из height', () => {
        const box = computeAABB({ type: 'box', name: 'b', x: 5, y: 0, z: 5, width: 2, height: 2, depth: 2 });
        expect(box.min).toEqual({ x: 4, y: 0, z: 4 });
        expect(box.max).toEqual({ x: 6, y: 2, z: 6 });
    });

    it('цилиндр: покрывает полный радиус (а не вписанный квадрат)', () => {
        const box = computeAABB({ type: 'cylinder', name: 'c', x: 8, y: 0, z: 0, radius: 1, height: 4 });
        expect(box.min).toEqual({ x: 7, y: 0, z: -1 });
        expect(box.max).toEqual({ x: 9, y: 4, z: 1 });
    });

    it('сфера: верх = диаметр', () => {
        const box = computeAABB({ type: 'sphere', name: 's', x: 0, y: 0, z: 0, radius: 1.5 });
        expect(box.max.y).toBeCloseTo(3);
        expect(box.min.x).toBeCloseTo(-1.5);
    });

    it('тор: половина = радиус кольца + толщина', () => {
        const box = computeAABB({ type: 'torus', name: 't', x: 0, y: 0, z: 0, diameter: 2, thickness: 0.5 });
        expect(box.max.x).toBeCloseTo(1.5);
        expect(box.max.y).toBeCloseTo(1);
    });

    it('бросает на неизвестный тип', () => {
        expect(() => computeAABB({ type: 'wormhole', name: 'x', x: 0, y: 0, z: 0 })).toThrow(/Unknown scene object type/);
    });

    it('все объекты сцены строят валидный AABB (min < max по каждой оси)', () => {
        for (const o of SCENE_OBJECTS) {
            const box = computeAABB(o);
            expect(box.min.x).toBeLessThan(box.max.x);
            expect(box.min.y).toBeLessThanOrEqual(box.max.y);
            expect(box.min.z).toBeLessThan(box.max.z);
        }
    });
});
