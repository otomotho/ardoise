export interface ExpenseRef {
	id: string;
	paidBy: string;
	date: string;
}

export interface ShareRef {
	expenseId: string;
	userId: string;
	shareCents: number;
}

export interface SettlementRef {
	id: string;
	from: string;
	to: string;
	amountCents: number;
	date: string;
	/** Si défini, le remboursement est affecté en priorité à cette dépense. */
	expenseId?: string;
}

export interface SettlementAllocation {
	settlementId: string;
	expenseId: string;
	userId: string;
	cents: number;
}

/**
 * Détaille l'affectation des remboursements aux dettes réelles (part d'un
 * participant envers le payeur d'une dépense), de la dette la plus ancienne à
 * la plus récente, en respectant la dépense ciblée si elle est renseignée.
 * Les remboursements qui ne correspondent à aucune dette restent non alloués.
 */
export function allocateSettlementDetails(
	expenses: ExpenseRef[],
	shares: ShareRef[],
	settlements: SettlementRef[]
): SettlementAllocation[] {
	const debts = expenses
		.flatMap((expense) =>
			shares
				.filter((share) => share.expenseId === expense.id)
				.filter((share) => share.userId !== expense.paidBy && share.shareCents > 0)
				.map((share) => ({
					expenseId: expense.id,
					debtor: share.userId,
					creditor: expense.paidBy,
					cents: share.shareCents,
					date: expense.date
				}))
		)
		.sort((a, b) => a.date.localeCompare(b.date));

	const remaining = debts.map((debt) => debt.cents);
	const allocations: SettlementAllocation[] = [];

	for (const settlement of [...settlements].sort((a, b) => a.date.localeCompare(b.date))) {
		let amount = settlement.amountCents;
		for (let i = 0; i < debts.length && amount > 0; i++) {
			const debt = debts[i];
			if (settlement.expenseId && debt.expenseId !== settlement.expenseId) continue;
			if (debt.debtor !== settlement.from || debt.creditor !== settlement.to) continue;
			if (remaining[i] <= 0) continue;
			const take = Math.min(remaining[i], amount);
			remaining[i] -= take;
			amount -= take;
			allocations.push({
				settlementId: settlement.id,
				expenseId: debt.expenseId,
				userId: debt.debtor,
				cents: take
			});
		}
	}
	return allocations;
}

/**
 * Couverture des parts par les remboursements déjà enregistrés.
 * Retourne une Map `${expenseId}:${userId}` → centimes remboursés.
 */
export function allocateSettlements(
	expenses: ExpenseRef[],
	shares: ShareRef[],
	settlements: SettlementRef[]
): Map<string, number> {
	const covered = new Map<string, number>();
	for (const allocation of allocateSettlementDetails(expenses, shares, settlements)) {
		const key = `${allocation.expenseId}:${allocation.userId}`;
		covered.set(key, (covered.get(key) ?? 0) + allocation.cents);
	}
	return covered;
}
