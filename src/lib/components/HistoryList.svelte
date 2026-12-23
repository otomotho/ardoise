<script lang="ts">
	import { formatCents } from '#lib/money.ts';
	import { memberName, pb } from '#lib/pocketbase.ts';
	import Avatar from './Avatar.svelte';
	import type { Expense, ExpenseShare, Settlement, User } from '#lib/types.ts';

	let {
		expenses,
		shares,
		settlements,
		members,
		currency,
		currentUserId,
		ownerId,
		onchanged,
		onedit
	}: {
		expenses: Expense[];
		shares: ExpenseShare[];
		settlements: Settlement[];
		members: User[];
		currency: string;
		currentUserId: string;
		ownerId: string;
		onchanged: () => void;
		onedit?: (expense: Expense) => void;
	} = $props();

	const byId = $derived(new Map(members.map((m) => [m.id, m])));

	type Entry =
		| { kind: 'expense'; date: string; expense: Expense }
		| { kind: 'settlement'; date: string; settlement: Settlement };

	const entries = $derived<Entry[]>(
		[
			...expenses.map((expense) => ({ kind: 'expense' as const, date: expense.date, expense })),
			...settlements.map((settlement) => ({
				kind: 'settlement' as const,
				date: settlement.date,
				settlement
			}))
		].sort((a, b) => (a.date < b.date ? 1 : -1))
	);

	function sharesOf(expenseId: string): ExpenseShare[] {
		return shares.filter((s) => s.expense === expenseId);
	}

	function canDeleteExpense(expense: Expense): boolean {
		return expense.created_by === currentUserId || ownerId === currentUserId;
	}

	async function removeExpense(expense: Expense) {
		if (!confirm(`Supprimer « ${expense.description} » ?`)) return;
		try {
			await pb.collection('expenses').delete(expense.id);
			onchanged();
		} catch {
			alert('Suppression refusée.');
		}
	}

	async function removeSettlement(settlement: Settlement) {
		if (!confirm('Supprimer ce remboursement ?')) return;
		try {
			await pb.collection('settlements').delete(settlement.id);
			onchanged();
		} catch {
			alert('Suppression refusée.');
		}
	}

	function shortDate(date: string): string {
		return new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
	}
</script>

<section class="card">
	<h2 class="h2">Historique</h2>
	{#if entries.length === 0}
		<p class="muted small">Aucune opération pour l'instant.</p>
	{:else}
		<ul class="list">
			{#each entries as entry (entry.kind + (entry.kind === 'expense' ? entry.expense.id : entry.settlement.id))}
				{#if entry.kind === 'expense'}
					<li>
						<Avatar user={byId.get(entry.expense.paid_by)} size="sm" />
						<div class="entry">
							<div class="line">
								<strong>{entry.expense.description}</strong>
								{#if entry.expense.gift_for}
									<span class="gift" title="Cadeau pour {entry.expense.gift_for}">
										🎁 {entry.expense.gift_for}
									</span>
								{/if}
								<span class="spacer"></span>
								<span class="amount credit">
									{formatCents(entry.expense.amount_group_cents, currency)}
								</span>
							</div>
							<div class="line meta muted small">
								<span>
									Payé par {memberName(byId.get(entry.expense.paid_by))}
									{#if entry.expense.currency !== currency}
										· {formatCents(entry.expense.amount_cents, entry.expense.currency)}
										({entry.expense.exchange_rate})
									{/if}
									· {shortDate(entry.expense.date)}
								</span>
								<span class="spacer"></span>
								<span>
									{#each sharesOf(entry.expense.id) as share (share.id)}
										<span class="chip">
											{memberName(byId.get(share.user))}
											{formatCents(share.share_cents, currency)}
										</span>
									{/each}
								</span>
							</div>
						</div>
						{#if canDeleteExpense(entry.expense)}
							{#if onedit}
								<button
									class="btn secondary icon"
									title="Modifier"
									onclick={() => onedit?.(entry.expense)}
								>
									✎
								</button>
							{/if}
							<button
								class="btn danger icon"
								title="Supprimer"
								onclick={() => removeExpense(entry.expense)}
							>
								✕
							</button>
						{/if}
					</li>
				{:else}
					<li>
						<span class="avatar settle">↔</span>
						<div class="entry">
							<div class="line">
								<strong>Remboursement</strong>
								<span class="spacer"></span>
								<span class="amount">
									{formatCents(entry.settlement.amount_cents, currency)}
								</span>
							</div>
							<div class="line meta muted small">
								<span>
									{memberName(byId.get(entry.settlement.from))}
									a payé
									{memberName(byId.get(entry.settlement.to))}
									· {shortDate(entry.settlement.date)}
								</span>
							</div>
						</div>
						<button
							class="btn danger icon"
							title="Supprimer"
							onclick={() => removeSettlement(entry.settlement)}
						>
							✕
						</button>
					</li>
				{/if}
			{/each}
		</ul>
	{/if}
</section>

<style>
	.h2 {
		font-size: 1.05rem;
		margin-bottom: 0.25rem;
	}
	.entry {
		flex: 1;
		min-width: 0;
	}
	.line {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		flex-wrap: wrap;
	}
	.chip {
		display: inline-block;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 0 0.5rem;
		margin-left: 0.25rem;
		font-size: 0.75rem;
		white-space: nowrap;
	}
	.gift {
		display: inline-block;
		background: var(--accent-soft);
		color: var(--accent);
		border-radius: 999px;
		padding: 0 0.55rem;
		font-size: 0.75rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.avatar.settle {
		background: var(--bg);
		color: var(--muted);
	}
	.btn.icon {
		padding: 0.2rem 0.55rem;
		border-radius: 8px;
	}
</style>
