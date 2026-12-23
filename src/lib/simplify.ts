export interface Transfer {
	from: string;
	to: string;
	amountCents: number;
}

/**
 * Simplifie les dettes : propose une solution compacte couvrant tous les soldes.
 * Heuristique greedy (les plus gros débiteurs paient les plus gros créanciers) :
 * bonne en pratique mais pas garantie minimale (problème NP-difficile).
 * Garantit la somme exacte (entiers), même en présence d'arrondis.
 */
export function simplifyDebts(balances: Map<string, number>): Transfer[] {
	const creditors = [...balances.entries()]
		.filter(([, v]) => v > 0)
		.map(([id, v]) => ({ id, amount: v }))
		.sort((a, b) => b.amount - a.amount);
	const debtors = [...balances.entries()]
		.filter(([, v]) => v < 0)
		.map(([id, v]) => ({ id, amount: -v }))
		.sort((a, b) => b.amount - a.amount);

	const transfers: Transfer[] = [];
	let i = 0;
	let j = 0;
	while (i < debtors.length && j < creditors.length) {
		const debtor = debtors[i];
		const creditor = creditors[j];
		const amount = Math.min(debtor.amount, creditor.amount);
		if (amount > 0) transfers.push({ from: debtor.id, to: creditor.id, amountCents: amount });
		debtor.amount -= amount;
		creditor.amount -= amount;
		if (debtor.amount === 0) i++;
		if (creditor.amount === 0) j++;
	}
	return transfers;
}
