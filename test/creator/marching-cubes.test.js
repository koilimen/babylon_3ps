import { describe, it, expect } from 'vitest';
import { polygonize } from '../../src/creator/marching-cubes.js';

// Поле метабола: поверхность {f = 1} это сфера радиуса R (R^2/d^2 = 1 => d = R).
const R = 1.5;
const sphereField = (x, y, z) => (R * R) / (x * x + y * y + z * z + 1e-6);
const BOUNDS = { min: { x: -3, y: -3, z: -3 }, max: { x: 3, y: 3, z: 3 } };

function edgeKey(a, b) {
    return a < b ? `${a}_${b}` : `${b}_${a}`;
}

describe('polygonize (marching cubes)', () => {
    it('сфера: непустой меш, индексы кратны 3', () => {
        const { positions, indices } = polygonize(sphereField, BOUNDS, { resolution: 24, isolevel: 1 });
        expect(positions.length).toBeGreaterThan(0);
        expect(indices.length % 3).toBe(0);
        expect(indices.length).toBeGreaterThan(0);
    });

    it('вершины лежат примерно на сфере радиуса R', () => {
        const { positions } = polygonize(sphereField, BOUNDS, { resolution: 28, isolevel: 1 });
        let min = Infinity;
        let max = -Infinity;
        for (let i = 0; i < positions.length; i += 3) {
            const r = Math.hypot(positions[i], positions[i + 1], positions[i + 2]);
            min = Math.min(min, r);
            max = Math.max(max, r);
        }
        expect(min).toBeGreaterThan(R * 0.8);
        expect(max).toBeLessThan(R * 1.2);
    });

    it('меш водонепроницаем: каждое ребро принадлежит ровно двум треугольникам', () => {
        const { indices } = polygonize(sphereField, BOUNDS, { resolution: 20, isolevel: 1 });
        const counts = new Map();
        for (let i = 0; i < indices.length; i += 3) {
            const tri = [indices[i], indices[i + 1], indices[i + 2]];
            for (let e = 0; e < 3; e++) {
                const k = edgeKey(tri[e], tri[(e + 1) % 3]);
                counts.set(k, (counts.get(k) || 0) + 1);
            }
        }
        let nonManifold = 0;
        for (const c of counts.values()) {
            if (c !== 2) nonManifold++;
        }
        expect(nonManifold).toBe(0);
    });

    it('нормали направлены наружу сферы', () => {
        const { positions, normals } = polygonize(sphereField, BOUNDS, { resolution: 20, isolevel: 1 });
        let checked = 0;
        for (let i = 0; i < positions.length; i += 3) {
            const px = positions[i], py = positions[i + 1], pz = positions[i + 2];
            const len = Math.hypot(px, py, pz) || 1;
            const dot = (normals[i] * px + normals[i + 1] * py + normals[i + 2] * pz) / len;
            expect(dot).toBeGreaterThan(0.5);
            if (++checked >= 50) break;
        }
        expect(checked).toBeGreaterThan(0);
    });

    it('пустое поле (всюду ниже iso) не даёт треугольников', () => {
        const { indices } = polygonize(() => 0, BOUNDS, { resolution: 12, isolevel: 1 });
        expect(indices.length).toBe(0);
    });

    it('поле всюду выше iso (нет пересечения поверхности) не даёт треугольников', () => {
        const { indices } = polygonize(() => 5, BOUNDS, { resolution: 12, isolevel: 1 });
        expect(indices.length).toBe(0);
    });

    it('больше разрешение — больше вершин', () => {
        const low = polygonize(sphereField, BOUNDS, { resolution: 12, isolevel: 1 });
        const high = polygonize(sphereField, BOUNDS, { resolution: 28, isolevel: 1 });
        expect(high.positions.length).toBeGreaterThan(low.positions.length);
    });
});
