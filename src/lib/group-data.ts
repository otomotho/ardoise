import { pb } from './pocketbase.ts';
import type { Ledger } from './balances.ts';
import type { Expense, ExpenseShare, Group, Settlement } from './types.ts';

export interface GroupData {
	group: Group;
	expenses: Expense[];
	shares: ExpenseShare[];
	settlements: Settlement[];
}

/** Charge tout ce qu'affiche un groupe : le groupe, ses dépenses, ses parts, ses remboursements. */
export async function loadGroupData(id: string): Promise<GroupData> {
	const [group, expenses, shares, settlements] = await Promise.all([
		pb.collection('groups').getOne<Group>(id, { expand: 'members' }),
		pb.collection('expenses').getFullList<Expense>({
			filter: pb.filter('group = {:id}', { id }),
			sort: '-date'
		}),
		pb.collection('expense_shares').getFullList<ExpenseShare>({
			filter: pb.filter('expense.group = {:id}', { id })
		}),
		pb.collection('settlements').getFullList<Settlement>({
			filter: pb.filter('group = {:id}', { id }),
			sort: '-date'
		})
	]);
	return { group, expenses, shares, settlements };
}

/** Convertit les records PocketBase en registre de comptes pour les calculs. */
export function toLedger(data: GroupData): Ledger {
	return {
		expenses: data.expenses.map((expense) => ({
			paidBy: expense.paid_by,
			amountGroupCents: expense.amount_group_cents,
			shares: data.shares
				.filter((share) => share.expense === expense.id)
				.map((share) => ({ userId: share.user, shareCents: share.share_cents }))
		})),
		settlements: data.settlements.map((settlement) => ({
			from: settlement.from,
			to: settlement.to,
			amountCents: settlement.amount_cents
		}))
	};
}
