<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Avatar from '#lib/components/Avatar.svelte';
	import GiftRecap from '#lib/components/GiftRecap.svelte';
	import SplitBars from '#lib/components/SplitBars.svelte';
	import { auth, initAuth } from '#lib/auth.svelte.ts';
	import { balanceBreakdown, type BalanceDetail } from '#lib/balances.ts';
	import { loadGroupData, toLedger, type GroupData } from '#lib/group-data.ts';
	import { formatCents } from '#lib/money.ts';
	import { initials, memberName } from '#lib/pocketbase.ts';
	import { explainSimplification } from '#lib/simplify.ts';
	import type { User } from '#lib/types.ts';

	let data = $state<GroupData | null>(null);
	let error = $state('');

	const groupId = $derived(page.params.id ?? '');
	const group = $derived(data?.group ?? null);
	const members = $derived<User[]>(group?.expand?.members ?? []);
	const breakdown = $derived(
		data ? balanceBreakdown(toLedger(data)) : new Map<string, BalanceDetail>()
	);
	const balances = $derived(new Map([...breakdown].map(([id, d]) => [id, d.netCents])));
	const steps = $derived(explainSimplification(balances));
	const stepRows = $derived(
		steps.map((step, index) => ({
			step,
			index,
			debtor: members.find((m) => m.id === step.from),
			creditor: members.find((m) => m.id === step.to)
		}))
	);
	const rows = $derived(
		members
			.map((member) => ({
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
			.sort((a, b) => b.detail.netCents - a.detail.netCents)
	);
	const totals = $derived({
		spent: (data?.expenses ?? []).reduce((sum, e) => sum + e.amount_group_cents, 0),
		toSettle: steps.reduce((sum, s) => sum + s.amountCents, 0),
		settled: (data?.settlements ?? []).reduce((sum, s) => sum + s.amount_cents, 0)
	});

	onMount(async () => {
		await initAuth();
		if (!auth.user) {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- query string ajoutée à une route résolue
			void goto(resolve('/login') + '?redirect=' + encodeURIComponent('/groups/' + groupId));
			return;
		}
		try {
			data = await loadGroupData(groupId);
		} catch {
			error = 'Groupe introuvable ou accès refusé.';
		}
	});

	function signed(cents: number, currency: string): string {
		const formatted = formatCents(Math.abs(cents), currency);
		if (cents > 0) return '+' + formatted;
		if (cents < 0) return '−' + formatted;
		return formatted;
	}

	function sharesText(expenseId: string): string {
		if (!data) return '';
		return data.shares
			.filter((s) => s.expense === expenseId)
			.map((s) => {
				const member = members.find((m) => m.id === s.user);
				return `${initials(member)} ${formatCents(s.share_cents, group?.currency ?? 'EUR')}`;
			})
			.join(' · ');
	}
</script>

<svelte:head>
	<title>Détail des comptes · {group?.name ?? 'Ardoise'}</title>
</svelte:head>

{#if error}
	<p class="error">{error}</p>
	<a class="btn secondary" href={resolve('/groups')}>Retour aux groupes</a>
{:else if !group || !data}
	<p class="muted">Chargement…</p>
{:else}
	<header class="head">
		<div class="row">
			<a class="btn ghost back" href={resolve('/groups/[id]', { id: group.id })}>←</a>
			<h1>Détail des comptes</h1>
			<span class="pill">{group.currency}</span>
		</div>
		<p class="muted small">
			{group.name} · {members.length} membres · {data.expenses.length} dépenses
		</p>
	</header>

	<div class="stats">
		<div class="stat">
			<span class="stat-label">Total dépensé</span>
			<span class="stat-value">{formatCents(totals.spent, group.currency)}</span>
		</div>
		<div class="stat">
			<span class="stat-label">Reste à régler</span>
			<span class="stat-value">{formatCents(totals.toSettle, group.currency)}</span>
		</div>
		<div class="stat">
			<span class="stat-label">Déjà remboursé</span>
			<span class="stat-value">{formatCents(totals.settled, group.currency)}</span>
		</div>
		<div class="stat">
			<span class="stat-label">Virements nécessaires</span>
			<span class="stat-value">{steps.length}</span>
		</div>
	</div>

	<section class="card">
		<h2>Soldes détaillés</h2>
		<p class="muted small">
			Solde = payé − part + remboursements versés − remboursements reçus. Positif : on lui doit.
			Négatif : il doit.
		</p>
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th>Membre</th>
						<th class="num">Payé</th>
						<th class="num">Part</th>
						<th class="num">Versé</th>
						<th class="num">Reçu</th>
						<th class="num">Solde</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as { member, detail } (member.id)}
						<tr>
							<td>
								<span class="member">
									<Avatar user={member} size="sm" />
									{memberName(member)}
								</span>
							</td>
							<td class="num">{formatCents(detail.paidCents, group.currency)}</td>
							<td class="num">{formatCents(detail.shareCents, group.currency)}</td>
							<td class="num">{formatCents(detail.sentCents, group.currency)}</td>
							<td class="num">{formatCents(detail.receivedCents, group.currency)}</td>
							<td
								class="num strong {detail.netCents > 0
									? 'credit'
									: detail.netCents < 0
										? 'debt'
										: ''}"
							>
								{signed(detail.netCents, group.currency)}
							</td>
						</tr>
					{/each}
				</tbody>
				<tfoot>
					<tr>
						<td>Total</td>
						<td class="num">
							{formatCents(
								rows.reduce((s, r) => s + r.detail.paidCents, 0),
								group.currency
							)}
						</td>
						<td class="num">
							{formatCents(
								rows.reduce((s, r) => s + r.detail.shareCents, 0),
								group.currency
							)}
						</td>
						<td class="num">
							{formatCents(
								rows.reduce((s, r) => s + r.detail.sentCents, 0),
								group.currency
							)}
						</td>
						<td class="num">
							{formatCents(
								rows.reduce((s, r) => s + r.detail.receivedCents, 0),
								group.currency
							)}
						</td>
						<td class="num strong">
							{formatCents(
								rows.reduce((s, r) => s + r.detail.netCents, 0),
								group.currency
							)}
						</td>
					</tr>
				</tfoot>
			</table>
		</div>
	</section>

	<SplitBars {members} {breakdown} currency={group.currency} />

	<section class="card">
		<h2>Calcul des remboursements</h2>
		{#if steps.length === 0}
			<p class="muted small">Tous les comptes sont à zéro : aucun remboursement à faire.</p>
		{:else}
			<ol class="steps">
				{#each stepRows as { step, index, debtor, creditor } (step.from + step.to + index)}
					<li class="step">
						<div class="step-head">
							<span class="step-num">{index + 1}</span>
							<Avatar user={debtor} size="sm" />
							<strong>{memberName(debtor)}</strong>
							<span class="muted">verse</span>
							<strong>{formatCents(step.amountCents, group.currency)}</strong>
							<span class="muted">à</span>
							<Avatar user={creditor} size="sm" />
							<strong>{memberName(creditor)}</strong>
						</div>
						<div class="step-detail">
							<span>
								{memberName(debtor)} devait
								{formatCents(step.debtorInitialCents, group.currency)} au départ, il lui reste {formatCents(
									step.debtorRemainingCents,
									group.currency
								)}.
							</span>
							<span>
								{memberName(creditor)} devait recevoir
								{formatCents(step.creditorInitialCents, group.currency)}, il lui reste
								{formatCents(step.creditorRemainingCents, group.currency)} à recevoir.
							</span>
						</div>
					</li>
				{/each}
			</ol>
			{#if data.settlements.length > 0}
				<div class="settled">
					<h3>Déjà remboursé</h3>
					<ul>
						{#each data.settlements as settlement (settlement.id)}
							<li>
								<Avatar user={members.find((m) => m.id === settlement.from)} size="sm" />
								<span>{memberName(members.find((m) => m.id === settlement.from))}</span>
								<span class="arrow">→</span>
								<Avatar user={members.find((m) => m.id === settlement.to)} size="sm" />
								<span>{memberName(members.find((m) => m.id === settlement.to))}</span>
								<s class="amount">
									{formatCents(settlement.amount_cents, group.currency)}
								</s>
								<span class="date muted small">
									{new Date(settlement.date).toLocaleDateString('fr-FR', {
										day: 'numeric',
										month: 'short'
									})}
								</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
			<p class="muted small">
				Méthode : les plus gros débiteurs remboursent d'abord les plus gros créanciers. Cette
				méthode donne une solution compacte, pas forcément la plus courte mathématiquement possible.
			</p>
		{/if}
	</section>

	<GiftRecap expenses={data.expenses} shares={data.shares} {members} currency={group.currency} />

	<section class="card">
		<h2>Dépenses</h2>
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th>Date</th>
						<th>Libellé</th>
						<th>Payé par</th>
						<th class="num">Montant</th>
						<th>Parts</th>
					</tr>
				</thead>
				<tbody>
					{#each data.expenses as expense (expense.id)}
						<tr>
							<td class="nowrap">
								{new Date(expense.date).toLocaleDateString('fr-FR', {
									day: 'numeric',
									month: 'short'
								})}
							</td>
							<td>{expense.description}</td>
							<td><Avatar user={members.find((m) => m.id === expense.paid_by)} size="sm" /></td>
							<td class="num">
								{formatCents(expense.amount_group_cents, group.currency)}
								{#if expense.currency !== group.currency}
									<span class="muted origin">
										({formatCents(expense.amount_cents, expense.currency)})
									</span>
								{/if}
							</td>
							<td class="shares">{sharesText(expense.id)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>
{/if}

<style>
	.head {
		margin-bottom: 1rem;
	}
	.back {
		padding: 0.2rem 0.6rem;
	}
	h1 {
		margin: 0;
	}
	h2 {
		font-size: 1.05rem;
		margin-bottom: 0.25rem;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 1px;
		background: var(--border);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		overflow: hidden;
		margin-bottom: 1rem;
	}
	@media (min-width: 640px) {
		.stats {
			grid-template-columns: repeat(4, 1fr);
		}
	}
	.stat {
		background: var(--surface);
		padding: 0.6rem 0.9rem;
		display: grid;
		gap: 0.1rem;
	}
	.stat-label {
		font-size: 0.72rem;
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.stat-value {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.card {
		margin-bottom: 1rem;
	}
	.table-wrap {
		overflow-x: auto;
		margin-top: 0.5rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.88rem;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		text-align: left;
		padding: 0.4rem 0.5rem;
		border-bottom: 1px solid var(--border);
		vertical-align: middle;
	}
	th {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted);
	}
	tbody tr:hover {
		background: var(--bg);
	}
	tfoot td {
		font-weight: 600;
		border-bottom: none;
		border-top: 1px solid var(--border);
	}
	.num {
		text-align: right;
		white-space: nowrap;
	}
	.strong {
		font-weight: 700;
	}
	.credit {
		color: var(--credit);
	}
	.debt {
		color: var(--debt);
	}
	.member {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		white-space: nowrap;
	}
	.steps {
		list-style: none;
		padding: 0;
		margin: 0.75rem 0;
		display: grid;
		gap: 0.6rem;
	}
	.step {
		border: 1px solid var(--border);
		border-radius: 10px;
		padding: 0.6rem 0.8rem;
		background: var(--bg);
	}
	.step-head {
		display: flex;
		gap: 0.35rem;
		align-items: baseline;
		flex-wrap: wrap;
	}
	.step-num {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.4rem;
		height: 1.4rem;
		border-radius: 50%;
		background: var(--accent);
		color: #fff;
		font-size: 0.75rem;
		font-weight: 700;
		margin-right: 0.25rem;
	}
	.step-detail {
		display: grid;
		gap: 0.15rem;
		margin-top: 0.35rem;
		padding-left: 1.9rem;
		font-size: 0.82rem;
		color: var(--muted);
	}
	.origin {
		font-size: 0.78rem;
	}
	.shares {
		font-size: 0.8rem;
		color: var(--muted);
	}
	.nowrap {
		white-space: nowrap;
	}
	.settled {
		margin-top: 0.75rem;
		border-top: 1px dashed var(--border);
		padding-top: 0.6rem;
		opacity: 0.75;
	}
	.settled h3 {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--muted);
		margin: 0 0 0.35rem;
	}
	.settled ul {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		gap: 0.3rem;
	}
	.settled li {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.85rem;
		flex-wrap: wrap;
	}
	.amount {
		font-variant-numeric: tabular-nums;
	}
	.arrow {
		color: var(--muted);
	}
</style>
