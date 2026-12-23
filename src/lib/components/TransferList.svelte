<script lang="ts">
	import { formatCents } from '#lib/money.ts';
	import { memberName } from '#lib/pocketbase.ts';
	import type { User } from '#lib/types.ts';
	import type { Transfer } from '#lib/simplify.ts';
	import Avatar from './Avatar.svelte';

	let {
		transfers,
		directs,
		members,
		currency,
		onpaid
	}: {
		transfers: Transfer[];
		directs: Transfer[];
		members: User[];
		currency: string;
		onpaid: (transfer: Transfer) => Promise<void>;
	} = $props();

	const byId = $derived(new Map(members.map((m) => [m.id, m])));
	let mode = $state<'direct' | 'simplified'>('direct');
	const shown = $derived(mode === 'direct' ? directs : transfers);
</script>

<section class="card">
	<div class="head">
		<h2>Qui rembourse qui</h2>
		{#if shown.length > 0}
			<span class="pill">{shown.length} virement{shown.length > 1 ? 's' : ''}</span>
		{/if}
	</div>
	<div class="modes" role="group" aria-label="Mode de remboursement">
		<button
			class="mode {mode === 'direct' ? 'active' : ''}"
			onclick={() => (mode = 'direct')}
			title="Chacun rembourse les personnes qui ont réellement avancé pour lui"
		>
			Direct
		</button>
		<button
			class="mode {mode === 'simplified' ? 'active' : ''}"
			onclick={() => (mode = 'simplified')}
			title="Regroupe les dettes pour réduire le nombre de virements"
		>
			Simplifié
		</button>
	</div>
	{#if shown.length === 0}
		<p class="done">
			<span class="check">✓</span> Tout est réglé, personne ne doit rien.
		</p>
	{:else}
		<ul class="rows">
			{#each shown as transfer (transfer.from + transfer.to + transfer.amountCents)}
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
			{mode === 'direct'
				? 'Direct : chacun ne rembourse que les personnes qui ont réellement avancé pour lui.'
				: 'Simplifié : les dettes sont regroupées pour réduire le nombre de virements, ce qui peut faire payer quelqu’un qui n’a rien avancé pour toi.'}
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
	.modes {
		display: inline-flex;
		background: var(--bg);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 2px;
		margin: 0.4rem 0 0.2rem;
	}
	.mode {
		border: none;
		background: transparent;
		color: var(--muted);
		font-size: 0.8rem;
		font-weight: 600;
		padding: 0.2rem 0.75rem;
		border-radius: 999px;
		cursor: pointer;
	}
	.mode.active {
		background: var(--accent);
		color: #fff;
	}
	@media (prefers-color-scheme: dark) {
		.mode.active {
			color: #10120f;
		}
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
