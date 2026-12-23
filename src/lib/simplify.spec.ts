import { describe, expect, it } from 'vitest';
import { simplifyDebts } from './simplify';

describe('simplifyDebts', () => {
	it('retourne un seul virement pour une dette simple', () => {
		const transfers = simplifyDebts(
			new Map([
				['a', 70],
				['b', -70]
			])
		);
		expect(transfers).toEqual([{ from: 'b', to: 'a', amountCents: 70 }]);
	});

	it('couvre tous les soldes avec des arrondis', () => {
		const balances = new Map([
			['a', 33],
			['b', 34],
			['c', -67]
		]);
		const transfers = simplifyDebts(balances);
		expect(transfers.reduce((sum, t) => sum + t.amountCents, 0)).toBe(67);
		for (const t of transfers) expect(t.from).toBe('c');
	});

	it('ne propose rien quand tout est réglé', () => {
		expect(
			simplifyDebts(
				new Map([
					['a', 0],
					['b', 0]
				])
			)
		).toEqual([]);
		expect(simplifyDebts(new Map())).toEqual([]);
	});

	it('réduit le nombre de virements (cas simple)', () => {
		const transfers = simplifyDebts(
			new Map([
				['a', 50],
				['b', 50],
				['c', -100]
			])
		);
		expect(transfers).toHaveLength(2);
	});
});
