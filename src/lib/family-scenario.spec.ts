import { describe, expect, it } from 'vitest';
import { computeBalances, type Ledger } from './balances';
import { simplifyDebts } from './simplify';

/**
 * Scénario famille : vacances, Noël et anniversaires.
 * Thomas, Maman, Papa, Frère, Sœur partagent des cadeaux.
 */
const ledger: Ledger = {
	expenses: [
		// Cadeau papa et maman, 120 € : payé par Thomas, partagé Thomas/Frère/Sœur.
		{
			paidBy: 'thomas',
			amountGroupCents: 12000,
			shares: [
				{ userId: 'thomas', shareCents: 4000 },
				{ userId: 'frere', shareCents: 4000 },
				{ userId: 'soeur', shareCents: 4000 }
			]
		},
		// Cadeau frère, 60 € : payé par Sœur, partagé Thomas/Sœur.
		{
			paidBy: 'soeur',
			amountGroupCents: 6000,
			shares: [
				{ userId: 'thomas', shareCents: 3000 },
				{ userId: 'soeur', shareCents: 3000 }
			]
		},
		// Cadeau sœur, 40 € : payé par Thomas, à la charge de Frère.
		{
			paidBy: 'thomas',
			amountGroupCents: 4000,
			shares: [{ userId: 'frere', shareCents: 4000 }]
		},
		// Cadeau papa, 80 € : payé par Maman, partagé Thomas/Frère/Sœur/Maman.
		{
			paidBy: 'maman',
			amountGroupCents: 8000,
			shares: [
				{ userId: 'thomas', shareCents: 2000 },
				{ userId: 'frere', shareCents: 2000 },
				{ userId: 'soeur', shareCents: 2000 },
				{ userId: 'maman', shareCents: 2000 }
			]
		},
		// Cadeau maman, 80 € : payé par Papa, partagé Thomas/Frère/Sœur/Papa.
		{
			paidBy: 'papa',
			amountGroupCents: 8000,
			shares: [
				{ userId: 'thomas', shareCents: 2000 },
				{ userId: 'frere', shareCents: 2000 },
				{ userId: 'soeur', shareCents: 2000 },
				{ userId: 'papa', shareCents: 2000 }
			]
		}
	],
	settlements: []
};

describe('scénario famille (vacances, Noël, anniversaires)', () => {
	it('calcule les soldes attendus', () => {
		const balances = computeBalances(ledger);
		expect(balances.get('thomas')).toBe(5000);
		expect(balances.get('maman')).toBe(6000);
		expect(balances.get('papa')).toBe(6000);
		expect(balances.get('frere')).toBe(-12000);
		expect(balances.get('soeur')).toBe(-5000);
	});

	it('somme à zéro et couvre toutes les dettes', () => {
		const balances = computeBalances(ledger);
		expect([...balances.values()].reduce((a, b) => a + b, 0)).toBe(0);
		expect(balances.get('frere')! + balances.get('soeur')!).toBe(
			-(balances.get('thomas')! + balances.get('maman')! + balances.get('papa')!)
		);
	});

	it('propose les remboursements attendus', () => {
		const transfers = simplifyDebts(computeBalances(ledger));
		expect(transfers).toEqual([
			{ from: 'frere', to: 'maman', amountCents: 6000 },
			{ from: 'frere', to: 'papa', amountCents: 6000 },
			{ from: 'soeur', to: 'thomas', amountCents: 5000 }
		]);
	});

	it('retombe à zéro après remboursement de tout le monde', () => {
		const transfers = simplifyDebts(computeBalances(ledger));
		const balances = computeBalances({
			...ledger,
			settlements: transfers.map((t) => ({
				from: t.from,
				to: t.to,
				amountCents: t.amountCents
			}))
		});
		expect([...balances.values()].every((v) => v === 0)).toBe(true);
	});
});
