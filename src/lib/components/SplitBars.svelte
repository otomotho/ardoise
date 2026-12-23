<script lang="ts">
	import type { BalanceDetail } from '#lib/balances.ts';
	import { formatCents } from '#lib/money.ts';
	import { memberName } from '#lib/pocketbase.ts';
	import type { User } from '#lib/types.ts';
	import { memberColor } from '#lib/ui.ts';
	import Avatar from './Avatar.svelte';

	let {
		members,
		breakdown,
		currency
	}: { members: User[]; breakdown: Map<string, BalanceDetail>; currency: string } = $props();

	const rows = $derived(
		members.map((member) => ({
			member,
			detail: breakdown.get(member.id) ?? {
				userId: member.id,
				paidCents: 0,
				shareCents: 0,
				sentCents: 0,
				receivedCents: 0,
				netCents: 0
			}
		}))
	);
	const max = $derived(
		Math.max(1, ...rows.map((r) => Math.max(r.detail.paidCents, r.detail.shareCents)))
	);
</script>

<section class="card">
	<div class="head">
		<h2>Avancé et part de chacun</h2>
		<span class="legend muted small">Barre = avancé · trait = part</span>
	</div>
	<ul class="rows">
		{#each rows as { member, detail } (member.id)}
			<li>
				<Avatar user={member} />
				<div class="main">
					<div class="line">
						<span class="name">{memberName(member)}</span>
						<span class="nums muted small">
							{formatCents(detail.paidCents, currency)} avancés ·
							{formatCents(detail.shareCents, currency)} de part
						</span>
					</div>
					<div class="track" aria-hidden="true">
						<span
							class="fill"
							style={`width: ${(detail.paidCents / max) * 100}%; background: ${memberColor(member.id)}`}
						></span>
						<span class="marker" style={`left: ${(detail.shareCents / max) * 100}%`}></span>
					</div>
				</div>
			</li>
		{/each}
	</ul>
	<p class="muted small hint">
		Quand la barre dépasse le trait, la personne a avancé plus que sa part : on lui doit la
		différence. Inversement, elle doit de l'argent au groupe.
	</p>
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
		align-items: baseline;
		flex-wrap: wrap;
	}
	.name {
		font-weight: 500;
		font-size: 0.9rem;
	}
	.nums {
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
	}
	.track {
		position: relative;
		height: 8px;
		margin-top: 0.3rem;
		background: var(--bg);
		border-radius: 999px;
		border: 1px solid var(--border);
		overflow: hidden;
	}
	.fill {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		border-radius: 999px;
		opacity: 0.85;
	}
	.marker {
		position: absolute;
		top: -2px;
		bottom: -2px;
		width: 2px;
		background: var(--text);
		border-radius: 2px;
	}
	.hint {
		margin: 0.6rem 0 0;
		font-size: 0.78rem;
	}
</style>
