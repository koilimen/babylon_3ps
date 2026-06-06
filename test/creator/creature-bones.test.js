import { describe, it, expect } from 'vitest';
import { flattenBones, bonePositions } from '../../src/creator/creature-bones.js';
import { buildCreature } from '../../src/creator/creature-build.js';
import { createCreature } from '../../src/creator/creature-model.js';

describe('flattenBones', () => {
    it('корень — первый позвонок (parentIndex = -1), остальные родители валидны', () => {
        const bones = flattenBones(buildCreature(createCreature('quadruped')));
        expect(bones[0].parentIndex).toBe(-1);
        for (let i = 1; i < bones.length; i++) {
            expect(bones[i].parentIndex).toBeGreaterThanOrEqual(0);
            expect(bones[i].parentIndex).toBeLessThan(bones.length);
        }
    });

    it('топологический порядок: родитель всегда раньше ребёнка', () => {
        const bones = flattenBones(buildCreature(createCreature('quadruped')));
        for (let i = 0; i < bones.length; i++) {
            expect(bones[i].parentIndex).toBeLessThan(i);
        }
    });

    it('первая кость каждой конечности крепится к кости позвоночника', () => {
        const built = buildCreature(createCreature('quadruped'));
        const bones = flattenBones(built);
        const spineCount = built.spine.length;
        const limbStarts = bones.filter((b, i) => (b.kind === 'leg' || b.kind === 'arm') && (i === 0 || bones[i - 1].kind !== b.kind || bones[i - 1].pairIndex !== b.pairIndex || bones[i - 1].side !== b.side));
        for (const b of limbStarts) {
            expect(b.parentIndex).toBeLessThan(spineCount);
        }
    });

    it('одна кость на сустав: число костей = позвонки + суммарно суставы конечностей', () => {
        const built = buildCreature(createCreature('quadruped'));
        const expected = built.spine.length + built.limbs.reduce((s, l) => s + l.joints.length, 0);
        expect(flattenBones(built).length).toBe(expected);
    });

    it('ровно один корневой узел (kind spine, parent -1)', () => {
        const bones = flattenBones(buildCreature(createCreature('quadruped')));
        expect(bones.filter((b) => b.parentIndex === -1).length).toBe(1);
    });

    it('последняя кость позвоночника — голова', () => {
        const built = buildCreature(createCreature('quadruped'));
        const bones = flattenBones(built);
        expect(bones[built.spine.length - 1].kind).toBe('head');
    });

    it('bonePositions согласован по длине с костями', () => {
        const bones = flattenBones(buildCreature(createCreature('biped')));
        const pos = bonePositions(bones);
        expect(pos.length).toBe(bones.length);
        expect(pos[0]).toEqual({ x: bones[0].x, y: bones[0].y, z: bones[0].z });
    });
});
