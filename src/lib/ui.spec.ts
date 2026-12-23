import { describe, expect, it } from 'vitest';
import { balanceClass, memberColor, ratio } from './ui';

describe('ui', () => {
	it('donne une couleur stable par membre', () => {
		expect(memberColor('abc123')).toBe(memberColor('abc123'));
		expect(memberColor('abc123')).toMatch(/^#[0-9a-f]{6}$/);
	});

	it('calcule un ratio borné', () => {
		expect(ratio(50, 100)).toBe(0.5);
		expect(ratio(-50, 100)).toBe(0.5);
		expect(ratio(150, 100)).toBe(1);
		expect(ratio(10, 0)).toBe(0);
	});

	it('classe les soldes', () => {
		expect(balanceClass(10)).toBe('credit');
		expect(balanceClass(-10)).toBe('debt');
		expect(balanceClass(0)).toBe('');
	});
});
