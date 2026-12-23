import { describe, expect, it } from 'vitest';
import { validateExpense, type ExpenseInput } from './validation';

const valid: ExpenseInput = {
	description: 'Courses',
	amountCents: 2500,
	currency: 'EUR',
	participants: ['a', 'b'],
	splitMode: 'equal'
};

describe('validateExpense', () => {
	it('accepte une dépense valide', () => {
		expect(validateExpense(valid)).toEqual([]);
	});

	it('refuse un montant nul ou négatif', () => {
		expect(validateExpense({ ...valid, amountCents: 0 })).not.toEqual([]);
		expect(validateExpense({ ...valid, amountCents: -100 })).not.toEqual([]);
	});

	it('refuse un libellé vide et une devise invalide', () => {
		expect(validateExpense({ ...valid, description: '  ' })).not.toEqual([]);
		expect(validateExpense({ ...valid, currency: 'EURO' })).not.toEqual([]);
	});

	it('refuse une dépense sans participant', () => {
		expect(validateExpense({ ...valid, participants: [] })).not.toEqual([]);
	});

	it('refuse une répartition dont la somme diffère du montant', () => {
		const errors = validateExpense({
			...valid,
			splitMode: 'custom',
			customShares: { a: 1000, b: 1000 }
		});
		expect(errors).toContain('La somme des parts doit être égale au montant de la dépense.');
	});

	it('accepte une répartition personnalisée exacte', () => {
		expect(
			validateExpense({ ...valid, splitMode: 'custom', customShares: { a: 500, b: 2000 } })
		).toEqual([]);
	});

	it('refuse une part négative', () => {
		expect(
			validateExpense({ ...valid, splitMode: 'custom', customShares: { a: 3000, b: -500 } })
		).not.toEqual([]);
	});
});
