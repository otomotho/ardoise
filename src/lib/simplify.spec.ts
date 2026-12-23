import { describe, expect, it } from 'vitest';
import { explainSimplification, simplifyDebts } from './simplify';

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

describe('explainSimplification', () => {
	it('détaille chaque virement avec l’état des comptes avant et après', () => {
		const steps = explainSimplification(
			new Map([
				['a', 33],
				['b', 34],
				['c', -67]
			])
		);
		expect(steps).toHaveLength(2);
		expect(steps[0]).toEqual({
			from: 'c',
			to: 'b',
			amountCents: 34,
			debtorInitialCents: 67,
			creditorInitialCents: 34,
			debtorRemainingCents: 33,
			creditorRemainingCents: 0
		});
		expect(steps[1]).toEqual({
			from: 'c',
			to: 'a',
			amountCents: 33,
			debtorInitialCents: 67,
			creditorInitialCents: 33,
			debtorRemainingCents: 0,
			creditorRemainingCents: 0
		});
	});
});
