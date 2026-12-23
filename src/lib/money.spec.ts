import { describe, expect, it } from 'vitest';
import { convertCents, formatCents, splitEqual, toCents } from './money';

describe('toCents', () => {
	it('parse les formats français et anglais', () => {
		expect(toCents('12,34')).toBe(1234);
		expect(toCents('12.34')).toBe(1234);
		expect(toCents('1 234,56')).toBe(123456);
		expect(toCents('7')).toBe(700);
	});
	it('rejette les entrées invalides', () => {
		expect(toCents('abc')).toBeNaN();
		expect(toCents('12,345')).toBeNaN();
		expect(toCents('')).toBeNaN();
	});
});

describe('formatCents', () => {
	it('formate en euros', () => {
		expect(formatCents(1234)).toContain('12,34');
	});
});

describe('convertCents', () => {
	it('applique un taux avec arrondi', () => {
		expect(convertCents(1000, 1.5)).toBe(1500);
		expect(convertCents(333, 1 / 3)).toBe(111);
	});
});

describe('splitEqual', () => {
	it('répartit sans perdre de centimes', () => {
		const parts = splitEqual(100, 3);
		expect(parts).toEqual([34, 33, 33]);
		expect(parts.reduce((a, b) => a + b, 0)).toBe(100);
	});
	it('gère zéro et un', () => {
		expect(splitEqual(0, 3)).toEqual([0, 0, 0]);
		expect(splitEqual(500, 1)).toEqual([500]);
	});
	it('refuse les entrées invalides', () => {
		expect(() => splitEqual(100, 0)).toThrow();
		expect(() => splitEqual(-1, 2)).toThrow();
	});
});
