export interface Transfer {
	from: string;
	to: string;
	amountCents: number;
}

export interface SimplificationStep extends Transfer {
	/** Dette du payeur au début de la simplification (valeur positive). */
	debtorInitialCents: number;
	/** Créance du bénéficiaire au début de la simplification (valeur positive). */
	creditorInitialCents: number;
	/** Dette restante du payeur après ce virement. */
	debtorRemainingCents: number;
	/** Créance restante du bénéficiaire après ce virement. */
	creditorRemainingCents: number;
}

/**
 * Détaille la simplification des dettes : chaque virement, avec l'état des deux
 * comptes avant et après, pour expliquer le calcul.
 * Heuristique greedy (les plus gros débiteurs paient les plus gros créanciers) :
 * bonne en pratique mais pas garantie minimale (problème NP-difficile).
 */
export function explainSimplification(balances: Map<string, number>): SimplificationStep[] {
	const creditors = [...balances.entries()]
		.filter(([, v]) => v > 0)
		.map(([id, v]) => ({ id, amount: v, initial: v }))
		.sort((a, b) => b.amount - a.amount);
	const debtors = [...balances.entries()]
		.filter(([, v]) => v < 0)
		.map(([id, v]) => ({ id, amount: -v, initial: -v }))
		.sort((a, b) => b.amount - a.amount);

	const steps: SimplificationStep[] = [];
	let i = 0;
	let j = 0;
	while (i < debtors.length && j < creditors.length) {
		const debtor = debtors[i];
		const creditor = creditors[j];
		const amount = Math.min(debtor.amount, creditor.amount);
		if (amount > 0) {
			debtor.amount -= amount;
			creditor.amount -= amount;
			steps.push({
				from: debtor.id,
				to: creditor.id,
				amountCents: amount,
				debtorInitialCents: debtor.initial,
				creditorInitialCents: creditor.initial,
				debtorRemainingCents: debtor.amount,
				creditorRemainingCents: creditor.amount
			});
		}
		if (debtor.amount === 0) i++;
		if (creditor.amount === 0) j++;
	}
	return steps;
}

/** Remboursements suggérés : la version courte des étapes détaillées. */
export function simplifyDebts(balances: Map<string, number>): Transfer[] {
	return explainSimplification(balances).map(({ from, to, amountCents }) => ({
		from,
		to,
		amountCents
	}));
}
