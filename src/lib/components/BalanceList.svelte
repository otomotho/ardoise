<script lang="ts">
	import { formatCents } from '#lib/money.ts';
	import { memberName } from '#lib/pocketbase.ts';
	import type { User } from '#lib/types.ts';

	let {
		members,
		balances,
		currency
	}: { members: User[]; balances: Map<string, number>; currency: string } = $props();

	const rows = $derived(
		members
			.map((m) => ({ member: m, balance: balances.get(m.id) ?? 0 }))
			.sort((a, b) => b.balance - a.balance)
	);
</script>

<section class="card">
	<h2 class="h2">Soldes</h2>
	<ul class="list">
		{#each rows as { member, balance } (member.id)}
			<li>
				<span class="avatar">{memberName(member).slice(0, 2).toUpperCase()}</span>
				<span class="name">{memberName(member)}</span>
				<span class="spacer"></span>
				{#if balance > 0}
					<span class="amount credit">+{formatCents(balance, currency)}</span>
				{:else if balance < 0}
					<span class="amount debt">{formatCents(balance, currency)}</span>
				{:else}
					<span class="muted small">à jour</span>
				{/if}
			</li>
		{/each}
	</ul>
</section>

<style>
	.h2 {
		font-size: 1.05rem;
		margin-bottom: 0.25rem;
	}
	.name {
		font-weight: 500;
	}
</style>
