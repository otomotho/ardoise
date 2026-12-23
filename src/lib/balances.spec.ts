import { describe, expect, it } from 'vitest';
import { computeBalances, type Ledger } from './balances';

const empty: Ledger = { expenses: [], settlements: [] };

describe('computeBalances', () => {
	it('retourne une map vide sans opération', () => {
		expect([...computeBalances(empty)]).toEqual([]);
	});

	it('calcule payé - part', () => {
		const balances = computeBalances({
			expenses: [
				{
					paidBy: 'a',
					amountGroupCents: 100,
					shares: [
						{ userId: 'a', shareCents: 30 },
						{ userId: 'b', shareCents: 70 }
					]
				}
			],
			settlements: []
		});
		expect(balances.get('a')).toBe(70);
		expect(balances.get('b')).toBe(-70);
	});

	it('annule la dette après remboursement', () => {
		const balances = computeBalances({
			expenses: [
				{
					paidBy: 'a',
					amountGroupCents: 100,
					shares: [
						{ userId: 'a', shareCents: 30 },
						{ userId: 'b', shareCents: 70 }
					]
				}
			],
			settlements: [{ from: 'b', to: 'a', amountCents: 70 }]
		});
		expect(balances.get('a')).toBe(0);
		expect(balances.get('b')).toBe(0);
	});

	it('somme toujours à zéro', () => {
		const balances = computeBalances({
			expenses: [
				{
					paidBy: 'a',
					amountGroupCents: 101,
					shares: [
						{ userId: 'a', shareCents: 34 },
						{ userId: 'b', shareCents: 33 },
						{ userId: 'c', shareCents: 34 }
					]
				},
				{
					paidBy: 'c',
					amountGroupCents: 50,
					shares: [
						{ userId: 'b', shareCents: 25 },
						{ userId: 'c', shareCents: 25 }
					]
				}
			],
			settlements: [{ from: 'b', to: 'c', amountCents: 10 }]
		});
		expect([...balances.values()].reduce((a, b) => a + b, 0)).toBe(0);
	});
});
