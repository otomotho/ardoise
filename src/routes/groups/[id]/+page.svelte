<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Avatar from '#lib/components/Avatar.svelte';
	import BalanceList from '#lib/components/BalanceList.svelte';
	import ExpenseForm from '#lib/components/ExpenseForm.svelte';
	import HistoryList from '#lib/components/HistoryList.svelte';
	import TransferList from '#lib/components/TransferList.svelte';
	import { auth, initAuth } from '#lib/auth.svelte.ts';
	import { balanceBreakdown } from '#lib/balances.ts';
	import { directTransfers } from '#lib/direct.ts';
	import { loadGroupData, toLedger, type GroupData } from '#lib/group-data.ts';
	import { formatCents } from '#lib/money.ts';
	import { pb } from '#lib/pocketbase.ts';
	import { simplifyDebts, type Transfer } from '#lib/simplify.ts';
	import type { Expense, ExpenseShare, User } from '#lib/types.ts';

	let data = $state<GroupData | null>(null);
	let editing = $state<{ expense: Expense; shares: ExpenseShare[] } | null>(null);
	let error = $state('');
	let copied = $state(false);

	const groupId = $derived(page.params.id ?? '');
	const group = $derived(data?.group ?? null);
	const members = $derived<User[]>(group?.expand?.members ?? []);
	const breakdown = $derived(
		data
			? balanceBreakdown(toLedger(data))
			: new Map<string, { netCents: number; paidCents: number; shareCents: number }>()
	);
	const balances = $derived(new Map([...breakdown].map(([id, d]) => [id, d.netCents])));
	const myDetail = $derived(auth.user ? breakdown.get(auth.user.id) : undefined);
	const transfers = $derived(simplifyDebts(balances));
	const directs = $derived(
		directTransfers(data ? toLedger(data) : { expenses: [], settlements: [] })
	);
	const totals = $derived({
		spent: (data?.expenses ?? []).reduce((sum, e) => sum + e.amount_group_cents, 0),
		expenses: data?.expenses.length ?? 0,
		reimbursed: (data?.settlements ?? []).reduce((sum, s) => sum + s.amount_cents, 0),
		settlements: data?.settlements.length ?? 0
	});
	const inviteUrl = $derived(
		typeof location !== 'undefined' && group ? `${location.origin}/join/${group.invite_code}` : ''
	);

	onMount(async () => {
		await initAuth();
		if (!auth.user) {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- query string ajoutée à une route résolue
			void goto(resolve('/login') + '?redirect=' + encodeURIComponent('/groups/' + groupId));
			return;
		}
		await load();
	});

	async function load() {
		error = '';
		try {
			data = await loadGroupData(groupId);
		} catch {
			error = 'Groupe introuvable ou accès refusé.';
		}
	}

	async function markPaid(transfer: Transfer) {
		if (!group) return;
		try {
			await pb.collection('settlements').create({
				group: group.id,
				from: transfer.from,
				to: transfer.to,
				amount_cents: transfer.amountCents,
				date: new Date().toISOString(),
				note: 'Remboursement'
			});
			await load();
		} catch {
			alert("Impossible d'enregistrer le remboursement.");
		}
	}

	async function copyInvite() {
		if (!inviteUrl) return;
		await navigator.clipboard.writeText(inviteUrl);
		copied = true;
		setTimeout(() => (copied = false), 1500);
	}

	async function archiveGroup() {
		if (!group) return;
		if (!confirm(`Archiver « ${group.name} » ? Il restera consultable dans les archives.`)) return;
		try {
			await pb.collection('groups').update(group.id, { archived: true });
			void goto(resolve('/groups'));
		} catch {
			alert("Impossible d'archiver le groupe.");
		}
	}

	async function deleteGroup() {
		if (!group) return;
		if (
			!confirm(
				`Supprimer définitivement « ${group.name} » et toutes ses dépenses ? Cette action est irréversible.`
			)
		)
			return;
		try {
			await pb.collection('groups').delete(group.id);
			void goto(resolve('/groups'));
		} catch {
			alert('Impossible de supprimer le groupe.');
		}
	}

	function startEdit(expense: Expense) {
		editing = {
			expense,
			shares: (data?.shares ?? []).filter((share) => share.expense === expense.id)
		};
	}

	function finishEdit() {
		editing = null;
		void load();
	}
</script>

<svelte:head>
	<title>{group?.name ?? 'Groupe'} · Ardoise</title>
</svelte:head>

{#if error}
	<p class="error">{error}</p>
	<a class="btn secondary" href={resolve('/groups')}>Retour aux groupes</a>
{:else if !group || !data}
	<p class="muted">Chargement…</p>
{:else}
	<header class="group-head">
		<div class="row">
			<a class="btn ghost back" href={resolve('/groups')}>←</a>
			<h1>{group.name}</h1>
			<span class="pill">{group.currency}</span>
			<span class="spacer"></span>
			<a class="btn secondary small-btn" href={resolve('/groups/[id]/details', { id: group.id })}>
				Détail des comptes →
			</a>
		</div>
		<div class="row invite">
			<span class="muted small">Code d'invitation :</span>
			<code>{group.invite_code}</code>
			<button class="btn secondary small-btn" onclick={copyInvite}>
				{copied ? 'Lien copié' : 'Copier le lien'}
			</button>
		</div>
		<div class="row members">
			{#each members as member (member.id)}
				<Avatar user={member} size="sm" />
			{/each}
			<span class="muted small">{members.length} membre{members.length > 1 ? 's' : ''}</span>
			{#if group.archived}
				<span class="pill muted-pill">Archivé</span>
			{/if}
		</div>
		{#if group.owner === auth.user?.id}
			<div class="row actions">
				{#if !group.archived}
					<button class="btn secondary small-btn" onclick={archiveGroup}>
						Archiver le groupe
					</button>
				{/if}
				<button class="btn danger small-btn" onclick={deleteGroup}>Supprimer le groupe</button>
			</div>
		{/if}
	</header>

	{#if myDetail}
		<div class="me {myDetail.netCents > 0 ? 'credit' : myDetail.netCents < 0 ? 'debt' : 'even'}">
			<div class="me-main">
				<span class="me-label">Ta situation</span>
				<strong class="me-value">
					{myDetail.netCents > 0
						? `On te doit ${formatCents(myDetail.netCents, group.currency)}`
						: myDetail.netCents < 0
							? `Tu dois ${formatCents(-myDetail.netCents, group.currency)}`
							: 'Tu es à jour'}
				</strong>
			</div>
			<span class="me-sub">
				Tu as avancé {formatCents(myDetail.paidCents, group.currency)} · ta part
				{formatCents(myDetail.shareCents, group.currency)}
			</span>
		</div>
	{/if}

	<div class="stats">
		<div class="stat">
			<span class="stat-label">Total dépensé</span>
			<span class="stat-value">{formatCents(totals.spent, group.currency)}</span>
		</div>
		<div class="stat">
			<span class="stat-label">Dépenses</span>
			<span class="stat-value">{totals.expenses}</span>
		</div>
		<div class="stat">
			<span class="stat-label">Remboursé</span>
			<span class="stat-value">{formatCents(totals.reimbursed, group.currency)}</span>
		</div>
		<div class="stat">
			<span class="stat-label">Remboursements</span>
			<span class="stat-value">{totals.settlements}</span>
		</div>
	</div>

	<div class="panels">
		<div class="stack">
			<ExpenseForm {group} {members} {editing} oncreated={load} onfinished={finishEdit} />
			<HistoryList
				expenses={data.expenses}
				shares={data.shares}
				settlements={data.settlements}
				{members}
				currency={group.currency}
				currentUserId={auth.user?.id ?? ''}
				ownerId={group.owner}
				onchanged={load}
				onedit={startEdit}
			/>
		</div>
		<div class="stack">
			<BalanceList {members} {balances} currency={group.currency} />
			<TransferList {transfers} {directs} {members} currency={group.currency} onpaid={markPaid} />
		</div>
	</div>
{/if}

<style>
	.group-head {
		margin-bottom: 1rem;
	}
	.back {
		padding: 0.2rem 0.6rem;
	}
	.invite {
		margin: 0.35rem 0 0.75rem;
	}
	.small-btn {
		padding: 0.25rem 0.7rem;
		font-size: 0.85rem;
	}
	.members {
		gap: 0.4rem;
	}
	.actions {
		margin-top: 0.6rem;
		gap: 0.5rem;
	}
	.muted-pill {
		background: var(--bg);
		color: var(--muted);
		border: 1px solid var(--border);
	}
	.me {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		border: 1px solid var(--border);
		border-left: 4px solid var(--muted);
		background: var(--surface);
		border-radius: var(--radius);
		padding: 0.6rem 0.9rem;
		margin-bottom: 1rem;
	}
	.me.credit {
		border-left-color: var(--credit);
	}
	.me.debt {
		border-left-color: var(--debt);
	}
	.me-main {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.me-label {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted);
	}
	.me-value {
		font-size: 1.05rem;
	}
	.me.credit .me-value {
		color: var(--credit);
	}
	.me.debt .me-value {
		color: var(--debt);
	}
	.me-sub {
		margin-left: auto;
		font-size: 0.8rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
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
		font-size: 0.75rem;
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	.stat-value {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.panels {
		display: grid;
		gap: 1rem;
		grid-template-columns: 1fr;
		align-items: start;
	}
	@media (min-width: 860px) {
		.panels {
			grid-template-columns: 1.5fr 1fr;
		}
	}
</style>
