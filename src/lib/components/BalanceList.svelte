<script lang="ts">
	import { formatCents } from '#lib/money.ts';
	import { memberName } from '#lib/pocketbase.ts';
	import type { User } from '#lib/types.ts';
	import { balanceClass, ratio } from '#lib/ui.ts';
	import Avatar from './Avatar.svelte';

	let {
		members,
		balances,
		currency
	}: { members: User[]; balances: Map<string, number>; currency: string } = $props();

	const rows = $derived(
		members
			.map((member) => ({ member, balance: balances.get(member.id) ?? 0 }))
			.sort((a, b) => b.balance - a.balance)
			.map((row) => ({ ...row, cls: balanceClass(row.balance) }))
	);
	const max = $derived(Math.max(1, ...rows.map((r) => Math.abs(r.balance))));

	function signed(cents: number): string {
		const formatted = formatCents(Math.abs(cents), currency);
		if (cents > 0) return '+' + formatted;
		if (cents < 0) return '−' + formatted;
		return formatted;
	}
</script>

<section class="card">
	<div class="head">
		<h2>Soldes</h2>
		<span class="legend muted small">Crédit à droite · dette à gauche</span>
	</div>
	<ul class="rows">
		{#each rows as { member, balance, cls } (member.id)}
			<li>
				<Avatar user={member} />
				<div class="main">
					<div class="line">
						<span class="name">{memberName(member)}</span>
						<span class="amount {cls}">
							{balance === 0 ? 'à jour' : signed(balance)}
						</span>
					</div>
					<div class="track" aria-hidden="true">
						<span class="zero"></span>
						{#if balance !== 0}
							<span
								class="fill {cls}"
								style={`width: ${ratio(balance, max) * 50}%; ${balance > 0 ? 'left: 50%' : 'right: 50%'}`}
							></span>
						{/if}
					</div>
				</div>
			</li>
		{/each}
	</ul>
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
	.legend {
		font-size: 0.72rem;
	}
	.rows {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
	}
	li {
		display: flex;
		gap: 0.6rem;
		align-items: center;
		padding: 0.4rem 0;
	}
	li + li {
		border-top: 1px solid var(--border);
	}
	.main {
		flex: 1;
		min-width: 0;
	}
	.line {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		font-size: 0.9rem;
	}
	.name {
		font-weight: 500;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.amount {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.amount.credit {
		color: var(--credit);
		font-weight: 600;
	}
	.amount.debt {
		color: var(--debt);
		font-weight: 600;
	}
	.track {
		position: relative;
		height: 6px;
		margin-top: 0.3rem;
		background: var(--bg);
		border-radius: 999px;
		border: 1px solid var(--border);
	}
	.zero {
		position: absolute;
		left: 50%;
		top: -2px;
		bottom: -2px;
		width: 1px;
		background: var(--muted);
		opacity: 0.5;
	}
	.fill {
		position: absolute;
		top: 0;
		bottom: 0;
		border-radius: 999px;
	}
	.fill.credit {
		background: var(--credit);
	}
	.fill.debt {
		background: var(--debt);
	}
</style>
