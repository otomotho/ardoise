<script lang="ts">
	import { formatCents } from '#lib/money.ts';
	import { memberName } from '#lib/pocketbase.ts';
	import { allocateSettlements } from '#lib/settlements.ts';
	import type { Expense, ExpenseShare, Settlement, User } from '#lib/types.ts';
	import { memberColor } from '#lib/ui.ts';
	import Avatar from './Avatar.svelte';

	let {
		expenses,
		shares,
		settlements = [],
		members,
		currency,
		onreimburse
	}: {
		expenses: Expense[];
		shares: ExpenseShare[];
		settlements?: Settlement[];
		members: User[];
		currency: string;
		onreimburse?: (
			entries: { expenseId: string; debtor: string; creditor: string; amountCents: number }[]
		) => void;
	} = $props();

	const byId = $derived(new Map(members.map((m) => [m.id, m])));

	/** Remboursements déjà alloués aux dettes réelles, par `${expenseId}:${userId}`. */
	const coverage = $derived(
		allocateSettlements(
			expenses.map((e) => ({ id: e.id, paidBy: e.paid_by, date: e.date })),
			shares.map((s) => ({ expenseId: s.expense, userId: s.user, shareCents: s.share_cents })),
			settlements.map((s) => ({
				id: s.id,
				from: s.from,
				to: s.to,
				amountCents: s.amount_cents,
				date: s.date,
				expenseId: s.expense
			}))
		)
	);

	interface GiftGroup {
		label: string;
		isOther: boolean;
		totalCents: number;
		expenses: Expense[];
		shares: {
			userId: string;
			cents: number;
			settled: boolean;
			remaining: { expenseId: string; debtor: string; creditor: string; amountCents: number }[];
		}[];
		maxShareCents: number;
	}

	const groups = $derived.by<GiftGroup[]>(() => {
		const map: Record<
			string,
			{
				totalCents: number;
				expenses: Expense[];
				shares: Record<string, number>;
				covered: Record<string, number>;
				remaining: Record<
					string,
					{ expenseId: string; debtor: string; creditor: string; amountCents: number }[]
				>;
			}
		> = {};
		for (const expense of expenses) {
			const label = expense.gift_for?.trim() || 'Hors cadeaux';
			map[label] ??= { totalCents: 0, expenses: [], shares: {}, covered: {}, remaining: {} };
			const group = map[label];
			group.totalCents += expense.amount_group_cents;
			group.expenses.push(expense);
			for (const share of shares) {
				if (share.expense !== expense.id) continue;
				group.shares[share.user] = (group.shares[share.user] ?? 0) + share.share_cents;
				const covered = coverage.get(`${expense.id}:${share.user}`) ?? 0;
				group.covered[share.user] = (group.covered[share.user] ?? 0) + covered;
				const remaining = share.share_cents - covered;
				if (remaining > 0 && expense.paid_by !== share.user) {
					group.remaining[share.user] ??= [];
					group.remaining[share.user].push({
						debtor: share.user,
						expenseId: expense.id,
						creditor: expense.paid_by,
						amountCents: remaining
					});
				}
			}
		}
		return Object.entries(map)
			.map(([label, group]) => {
				const sorted = Object.entries(group.shares)
					.sort((a, b) => b[1] - a[1])
					.map(([userId, cents]) => ({
						userId,
						cents,
						settled: cents > 0 && (group.covered[userId] ?? 0) >= cents,
						remaining: group.remaining[userId] ?? []
					}));
				return {
					label,
					isOther: label === 'Hors cadeaux',
					totalCents: group.totalCents,
					expenses: group.expenses,
					shares: sorted,
					maxShareCents: Math.max(1, ...sorted.map((s) => s.cents))
				};
			})
			.sort((a, b) => Number(a.isOther) - Number(b.isOther) || b.totalCents - a.totalCents);
	});
</script>

<section class="card">
	<div class="head">
		<h2>Récap par cadeau</h2>
		<span class="muted small">Ce qui a été avancé, par qui, et la part de chacun</span>
	</div>
	{#if groups.length === 0}
		<p class="muted small">Aucune dépense pour l'instant.</p>
	{:else}
		<div class="gifts">
			{#each groups as group (group.label)}
				<article class="gift {group.isOther ? 'other' : ''}">
					<header>
						<span class="icon" aria-hidden="true">{group.isOther ? '•' : '🎁'}</span>
						<strong class="label">{group.label}</strong>
						<span class="spacer"></span>
						<span class="total">{formatCents(group.totalCents, currency)}</span>
					</header>

					<ul class="items">
						{#each group.expenses as expense (expense.id)}
							<li>
								<span class="desc">{expense.description}</span>
								<span class="num">{formatCents(expense.amount_group_cents, currency)}</span>
								<span class="payer muted">
									avancé par
									<Avatar user={byId.get(expense.paid_by)} size="sm" />
									{memberName(byId.get(expense.paid_by))}
								</span>
							</li>
						{/each}
					</ul>

					<div class="shares">
						<span class="shares-title muted">Parts</span>
						{#each group.shares as share (share.userId)}
							<div
								class="share {share.settled ? 'settled' : ''}"
								title={share.settled ? 'Déjà remboursé' : undefined}
							>
								<Avatar user={byId.get(share.userId)} size="sm" />
								<span class="who">{memberName(byId.get(share.userId))}</span>
								<span class="bar" aria-hidden="true">
									<span
										class="fill"
										style={`width: ${(share.cents / group.maxShareCents) * 100}%; background: ${memberColor(share.userId)}`}
									></span>
								</span>
								<span class="num">{formatCents(share.cents, currency)}</span>
								{#if !share.settled && share.remaining.length > 0 && onreimburse}
									<button
										class="mini"
										title="Enregistrer le remboursement de cette part"
										aria-label="Rembourser la part de {memberName(byId.get(share.userId))}"
										onclick={() => onreimburse(share.remaining)}
									>
										✓
									</button>
								{:else}
									<span class="mini-space"></span>
								{/if}
							</div>
						{/each}
					</div>
				</article>
			{/each}
		</div>
	{/if}
</section>

<style>
	.card {
		padding: 1rem 1.25rem;
	}
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	h2 {
		font-size: 1.05rem;
		margin: 0;
	}
	.gifts {
		display: grid;
		gap: 0.75rem;
		grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
		margin-top: 0.75rem;
	}
	.gift {
		border: 1px solid var(--border);
		border-radius: 12px;
		padding: 0.7rem 0.85rem;
		background: var(--bg);
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.gift.other {
		opacity: 0.85;
	}
	header {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}
	.icon {
		font-size: 1rem;
	}
	.label {
		font-size: 0.95rem;
	}
	.total {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.items {
		list-style: none;
		margin: 0;
		padding: 0 0 0.5rem;
		border-bottom: 1px dashed var(--border);
		display: grid;
		gap: 0.35rem;
		font-size: 0.85rem;
	}
	.items li {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0 0.5rem;
	}
	.desc {
		font-weight: 500;
	}
	.payer {
		grid-column: 1 / 2;
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.75rem;
	}
	.num {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		text-align: right;
	}
	.items .num {
		grid-row: 1 / 3;
		grid-column: 2;
		align-self: center;
	}
	.shares {
		display: grid;
		gap: 0.3rem;
	}
	.shares-title {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	.share {
		display: grid;
		grid-template-columns: auto 1fr 72px auto 1.5rem;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8rem;
	}
	.mini {
		width: 1.4rem;
		height: 1.4rem;
		border-radius: 50%;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--accent);
		font-size: 0.7rem;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0;
	}
	.mini:hover {
		background: var(--accent);
		color: #fff;
	}
	.mini-space {
		width: 1.4rem;
	}
	.share.settled {
		opacity: 0.5;
	}
	.share.settled .num {
		text-decoration: line-through;
	}
	.share.settled .bar {
		filter: grayscale(1);
	}
	.who {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.bar {
		height: 6px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 999px;
		overflow: hidden;
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: 999px;
		opacity: 0.85;
	}
</style>
