import { describe, it, expect } from 'vitest';
import { computeBoneWeights } from '../../src/creator/skinning.js';

const joints = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 4 },
];

describe('computeBoneWeights', () => {
    it('вершина у кости получает почти весь вес этой кости', () => {
        const positions = [0, 0, 0.01]; // вплотную к суставу 0
        const { matricesIndices, matricesWeights } = computeBoneWeights(positions, joints);
        expect(matricesIndices[0]).toBe(0);
        expect(matricesWeights[0]).toBeGreaterThan(0.99);
    });

    it('вершина посередине: веса смешаны и в сумме дают 1', () => {
        const positions = [0, 0, 2]; // ровно между суставами
        const { matricesWeights } = computeBoneWeights(positions, joints);
        const sum = matricesWeights[0] + matricesWeights[1] + matricesWeights[2] + matricesWeights[3];
        expect(sum).toBeCloseTo(1);
        expect(matricesWeights[0]).toBeCloseTo(0.5, 1);
        expect(matricesWeights[1]).toBeCloseTo(0.5, 1);
    });

    it('индексы костей валидны (в пределах числа суставов)', () => {
        const positions = [0, 0, 0, 0, 0, 4, 1, 1, 2];
        const { matricesIndices } = computeBoneWeights(positions, joints);
        for (const idx of matricesIndices) {
            expect(idx).toBeGreaterThanOrEqual(0);
            expect(idx).toBeLessThan(joints.length);
        }
    });

    it('массивы имеют длину 4 на вершину', () => {
        const positions = [0, 0, 0, 1, 1, 1];
        const { matricesIndices, matricesWeights } = computeBoneWeights(positions, joints);
        expect(matricesIndices.length).toBe(8);
        expect(matricesWeights.length).toBe(8);
    });

    it('вес ближней кости больше, чем дальней', () => {
        const positions = [0, 0, 1]; // ближе к суставу 0
        const { matricesIndices, matricesWeights } = computeBoneWeights(positions, joints);
        const w = {};
        w[matricesIndices[0]] = matricesWeights[0];
        w[matricesIndices[1]] = matricesWeights[1];
        expect(w[0]).toBeGreaterThan(w[1]);
    });
});
