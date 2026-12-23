import { describe, expect, it } from 'vitest';
import type { Ledger } from './balances';
import { directTransfers } from './direct';

function expense(paidBy: string, total: number, shares: [string, number][]) {
	return {
		paidBy,
		amountGroupCents: total,
		shares: shares.map(([userId, shareCents]) => ({ userId, shareCents }))
	};
}

describe('directTransfers', () => {
	it('ne rembourse que ceux qui ont avancé', () => {
		const transfers = directTransfers({
			expenses: [
				expense('a', 100, [
					['a', 30],
					['b', 70]
				])
			],
			settlements: []
		});
		expect(transfers).toEqual([{ from: 'b', to: 'a', amountCents: 70 }]);
	});

	it('compense les dettes croisées d’un même couple', () => {
		const transfers = directTransfers({
			expenses: [
				expense('a', 100, [
					['a', 30],
					['b', 70]
				]),
				expense('b', 40, [
					['a', 20],
					['b', 20]
				])
			],
			settlements: []
		});
		// b doit 70 à a, a doit 20 à b → un seul virement de 50.
		expect(transfers).toEqual([{ from: 'b', to: 'a', amountCents: 50 }]);
	});

	it('déduit les remboursements déjà enregistrés', () => {
		const ledger: Ledger = {
			expenses: [
				expense('a', 100, [
					['a', 30],
					['b', 70]
				])
			],
			settlements: [{ from: 'b', to: 'a', amountCents: 50 }]
		};
		expect(directTransfers(ledger)).toEqual([{ from: 'b', to: 'a', amountCents: 20 }]);
	});

	it('ne propose rien quand tout est réglé', () => {
		expect(directTransfers({ expenses: [], settlements: [] })).toEqual([]);
	});
});
