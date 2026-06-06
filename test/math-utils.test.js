import { describe, it, expect } from 'vitest';
import { clamp } from '../src/math-utils.js';

describe('clamp', () => {
    it('возвращает значение внутри диапазона без изменений', () => {
        expect(clamp(5, 0, 10)).toBe(5);
    });

    it('обрезает по нижней границе', () => {
        expect(clamp(-3, 0, 10)).toBe(0);
    });

    it('обрезает по верхней границе', () => {
        expect(clamp(42, 0, 10)).toBe(10);
    });

    it('возвращает саму границу при равенстве', () => {
        expect(clamp(0, 0, 10)).toBe(0);
        expect(clamp(10, 0, 10)).toBe(10);
    });
});
