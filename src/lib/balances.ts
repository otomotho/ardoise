export interface LedgerExpense {
	paidBy: string;
	amountGroupCents: number;
	shares: { userId: string; shareCents: number }[];
}

export interface LedgerSettlement {
	from: string;
	to: string;
	amountCents: number;
}

export interface Ledger {
	expenses: LedgerExpense[];
	settlements: LedgerSettlement[];
}

/**
 * Solde par membre, en centimes : positif = on lui doit, négatif = il doit.
 * solde = payé - part + remboursements reçus - remboursements envoyés.
 * La somme des soldes vaut 0.
 */
export function computeBalances(ledger: Ledger): Map<string, number> {
	const balances = new Map<string, number>();
	const add = (userId: string, delta: number) =>
		balances.set(userId, (balances.get(userId) ?? 0) + delta);

	for (const expense of ledger.expenses) {
		add(expense.paidBy, expense.amountGroupCents);
		for (const share of expense.shares) add(share.userId, -share.shareCents);
	}

	for (const settlement of ledger.settlements) {
		add(settlement.from, settlement.amountCents);
		add(settlement.to, -settlement.amountCents);
	}

	return balances;
}
