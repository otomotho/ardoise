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

export interface BalanceDetail {
	userId: string;
	/** Total avancé pour le groupe. */
	paidCents: number;
	/** Total des parts qui lui reviennent. */
	shareCents: number;
	/** Remboursements qu'il a versés aux autres. */
	sentCents: number;
	/** Remboursements qu'il a reçus des autres. */
	receivedCents: number;
	/** payé − part + versé − reçu : positif = on lui doit, négatif = il doit. */
	netCents: number;
}

/** Détail par membre : d'où vient chaque solde. */
export function balanceBreakdown(ledger: Ledger): Map<string, BalanceDetail> {
	const details = new Map<string, BalanceDetail>();
	const get = (userId: string): BalanceDetail => {
		let detail = details.get(userId);
		if (!detail) {
			detail = {
				userId,
				paidCents: 0,
				shareCents: 0,
				sentCents: 0,
				receivedCents: 0,
				netCents: 0
			};
			details.set(userId, detail);
		}
		return detail;
	};

	for (const expense of ledger.expenses) {
		get(expense.paidBy).paidCents += expense.amountGroupCents;
		for (const share of expense.shares) get(share.userId).shareCents += share.shareCents;
	}
	for (const settlement of ledger.settlements) {
		get(settlement.from).sentCents += settlement.amountCents;
		get(settlement.to).receivedCents += settlement.amountCents;
	}
	for (const detail of details.values()) {
		detail.netCents =
			detail.paidCents - detail.shareCents + detail.sentCents - detail.receivedCents;
	}
	return details;
}

/**
 * Solde par membre, en centimes : positif = on lui doit, négatif = il doit.
 * solde = payé - part + remboursements versés - remboursements reçus.
 * La somme des soldes vaut 0.
 */
export function computeBalances(ledger: Ledger): Map<string, number> {
	return new Map(
		[...balanceBreakdown(ledger)].map(([userId, detail]) => [userId, detail.netCents])
	);
}
