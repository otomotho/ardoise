<script lang="ts">
	import { formatCents } from '#lib/money.ts';
	import { memberName } from '#lib/pocketbase.ts';
	import type { User } from '#lib/types.ts';
	import type { Transfer } from '#lib/simplify.ts';

	let {
		transfers,
		members,
		currency,
		onpaid
	}: {
		transfers: Transfer[];
		members: User[];
		currency: string;
		onpaid: (transfer: Transfer) => Promise<void>;
	} = $props();

	const byId = $derived(new Map(members.map((m) => [m.id, m])));
</script>

<section class="card">
	<h2 class="h2">Remboursements suggérés</h2>
	{#if transfers.length === 0}
		<p class="muted small">Tout est réglé, rien à rembourser.</p>
	{:else}
		<ul class="list">
			{#each transfers as transfer (transfer.from + transfer.to + transfer.amountCents)}
				<li>
					<span class="route">
						<strong>{memberName(byId.get(transfer.from))}</strong>
						<span class="muted">doit</span>
						<strong>{formatCents(transfer.amountCents, currency)}</strong>
						<span class="muted">à</span>
						<strong>{memberName(byId.get(transfer.to))}</strong>
					</span>
					<span class="spacer"></span>
					<button class="btn secondary" onclick={() => onpaid(transfer)}>Marquer payé</button>
				</li>
			{/each}
		</ul>
		<p class="muted small">
			Suggestions calculées sur l'ensemble du groupe, simplifiées. Elles ne correspondent pas
			forcément à une dépense précise.
		</p>
	{/if}
</section>

<style>
	.h2 {
		font-size: 1.05rem;
		margin-bottom: 0.25rem;
	}
	.route {
		display: flex;
		gap: 0.3rem;
		flex-wrap: wrap;
		align-items: baseline;
	}
</style>
