export interface ExpenseInput {
	description: string;
	amountCents: number;
	currency: string;
	participants: string[];
	splitMode: 'equal' | 'custom';
	customShares?: Record<string, number>;
}

/** Valide une dépense ; retourne la liste des erreurs (vide si valide). */
export function validateExpense(input: ExpenseInput): string[] {
	const errors: string[] = [];
	if (!input.description.trim()) errors.push('Le libellé est obligatoire.');
	if (!Number.isInteger(input.amountCents) || input.amountCents <= 0)
		errors.push('Le montant doit être supérieur à zéro.');
	if (!/^[A-Z]{3}$/.test(input.currency)) errors.push('Devise invalide (ISO 4217, ex. EUR).');
	if (input.participants.length === 0) errors.push('Au moins un participant est requis.');

	if (input.splitMode === 'custom') {
		const shares = input.customShares ?? {};
		const total = input.participants.reduce((sum, id) => sum + (shares[id] ?? 0), 0);
		if (total !== input.amountCents)
			errors.push('La somme des parts doit être égale au montant de la dépense.');
		if (input.participants.some((id) => (shares[id] ?? 0) < 0))
			errors.push('Une part ne peut pas être négative.');
	}
	return errors;
}
