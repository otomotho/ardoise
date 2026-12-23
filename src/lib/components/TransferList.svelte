<script lang="ts">
	import { formatCents } from '#lib/money.ts';
	import { memberName } from '#lib/pocketbase.ts';
	import type { User } from '#lib/types.ts';
	import type { Transfer } from '#lib/simplify.ts';
	import Avatar from './Avatar.svelte';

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
	<div class="head">
		<h2>Qui rembourse qui</h2>
		{#if transfers.length > 0}
			<span class="pill">{transfers.length} virement{transfers.length > 1 ? 's' : ''}</span>
		{/if}
	</div>
	{#if transfers.length === 0}
		<p class="done">
			<span class="check">✓</span> Tout est réglé, personne ne doit rien.
		</p>
	{:else}
		<ul class="rows">
			{#each transfers as transfer (transfer.from + transfer.to + transfer.amountCents)}
				<li>
					<span class="who">
						<Avatar user={byId.get(transfer.from)} size="sm" />
						<span class="name">{memberName(byId.get(transfer.from))}</span>
					</span>
					<span class="arrow" aria-label="rembourse">→</span>
					<span class="who">
						<Avatar user={byId.get(transfer.to)} size="sm" />
						<span class="name">{memberName(byId.get(transfer.to))}</span>
					</span>
					<span class="spacer"></span>
					<strong class="amount">{formatCents(transfer.amountCents, currency)}</strong>
					<button class="btn secondary small-btn" onclick={() => onpaid(transfer)}>
						Marquer payé
					</button>
				</li>
			{/each}
		</ul>
		<p class="muted small">
			Calculé sur l'ensemble du groupe, détentes simplifiées. Ça ne correspond pas forcément à une
			dépense précise.
		</p>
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
	}
	h2 {
		font-size: 1.05rem;
		margin: 0;
	}
	.done {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0.6rem 0 0;
		font-size: 0.92rem;
	}
	.check {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.3rem;
		height: 1.3rem;
		border-radius: 50%;
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 700;
		font-size: 0.8rem;
	}
	.rows {
		list-style: none;
		margin: 0.5rem 0;
		padding: 0;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex-wrap: wrap;
		padding: 0.45rem 0;
	}
	li + li {
		border-top: 1px solid var(--border);
	}
	.who {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}
	.name {
		font-weight: 500;
		font-size: 0.9rem;
	}
	.arrow {
		color: var(--muted);
		font-weight: 700;
	}
	.amount {
		font-variant-numeric: tabular-nums;
		margin-left: 0.25rem;
	}
	.small-btn {
		padding: 0.25rem 0.7rem;
		font-size: 0.82rem;
	}
</style>
