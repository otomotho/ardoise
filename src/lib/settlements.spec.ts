import { describe, expect, it } from 'vitest';
import { allocateSettlements, allocateSettlementDetails } from './settlements';

const expenses = [
	{ id: 'e1', paidBy: 'soeur', date: '2026-12-01' },
	{ id: 'e2', paidBy: 'thomas', date: '2026-12-02' },
	{ id: 'e3', paidBy: 'soeur', date: '2026-12-03' }
];
const shares = [
	{ expenseId: 'e1', userId: 'frere', shareCents: 7000 },
	{ expenseId: 'e1', userId: 'thomas', shareCents: 7000 },
	{ expenseId: 'e1', userId: 'soeur', shareCents: 7000 },
	{ expenseId: 'e2', userId: 'frere', shareCents: 2298 },
	{ expenseId: 'e2', userId: 'soeur', shareCents: 2297 },
	{ expenseId: 'e3', userId: 'frere', shareCents: 1000 }
];

describe('allocateSettlements', () => {
	it('affecte un remboursement à la dette correspondante', () => {
		const covered = allocateSettlements(expenses, shares, [
			{ id: 's1', from: 'frere', to: 'soeur', amountCents: 7000, date: '2026-12-10' }
		]);
		expect(covered.get('e1:frere')).toBe(7000);
		expect(covered.get('e2:frere')).toBeUndefined();
	});

	it('couvre les dettes de la plus ancienne à la plus récente pour le même couple', () => {
		const covered = allocateSettlements(expenses, shares, [
			{ id: 's1', from: 'frere', to: 'soeur', amountCents: 5000, date: '2026-12-10' },
			{ id: 's2', from: 'frere', to: 'soeur', amountCents: 2500, date: '2026-12-11' }
		]);
		// e1 (1er déc.) est soldée, puis 500 sur e3 (3 déc.) ; e2 est due à Thomas, pas à Sœur.
		expect(covered.get('e1:frere')).toBe(7000);
		expect(covered.get('e3:frere')).toBe(500);
		expect(covered.get('e2:frere')).toBeUndefined();
	});

	it('ignore le surplus qui ne correspond à aucune dette', () => {
		const covered = allocateSettlements(expenses, shares, [
			{ id: 's1', from: 'frere', to: 'soeur', amountCents: 99999, date: '2026-12-10' }
		]);
		expect([...covered.values()].reduce((a, b) => a + b, 0)).toBe(7000 + 1000);
	});

	it('affecte en priorité la dépense indiquée sur le remboursement', () => {
		const covered = allocateSettlements(expenses, shares, [
			{
				id: 's1',
				from: 'frere',
				to: 'soeur',
				amountCents: 1500,
				date: '2026-12-10',
				expenseId: 'e3'
			}
		]);
		expect(covered.get('e3:frere')).toBe(1000);
		expect(covered.get('e1:frere')).toBeUndefined();
	});

	it('ne couvre rien pour un remboursement sans dette associée', () => {
		const covered = allocateSettlements(expenses, shares, [
			{ id: 's1', from: 'thomas', to: 'frere', amountCents: 1000, date: '2026-12-10' }
		]);
		expect(covered.size).toBe(0);
	});

	it('détaille les allocations par remboursement', () => {
		const allocations = allocateSettlementDetails(expenses, shares, [
			{ id: 's1', from: 'frere', to: 'soeur', amountCents: 7500, date: '2026-12-10' }
		]);
		expect(allocations).toEqual([
			{ settlementId: 's1', expenseId: 'e1', userId: 'frere', cents: 7000 },
			{ settlementId: 's1', expenseId: 'e3', userId: 'frere', cents: 500 }
		]);
	});
});
