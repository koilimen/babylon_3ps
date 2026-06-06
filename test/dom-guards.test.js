import { describe, it, expect } from 'vitest';
import { assertCanvas } from '../src/dom-guards.js';

describe('assertCanvas', () => {
    it('возвращает канвас, если он передан', () => {
        const canvas = { id: 'renderCanvas' };
        expect(assertCanvas(canvas)).toBe(canvas);
    });

    it('бросает понятную ошибку при отсутствии канваса', () => {
        expect(() => assertCanvas(null)).toThrow(/Render canvas not found/);
        expect(() => assertCanvas(undefined)).toThrow(/Render canvas not found/);
    });
});
