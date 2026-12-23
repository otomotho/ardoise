<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import BalanceList from '#lib/components/BalanceList.svelte';
	import ExpenseForm from '#lib/components/ExpenseForm.svelte';
	import HistoryList from '#lib/components/HistoryList.svelte';
	import TransferList from '#lib/components/TransferList.svelte';
	import { auth, initAuth } from '#lib/auth.svelte.ts';
	import { computeBalances } from '#lib/balances.ts';
	import { initials, memberName, pb } from '#lib/pocketbase.ts';
	import { simplifyDebts, type Transfer } from '#lib/simplify.ts';
	import type { Expense, ExpenseShare, Group, Settlement, User } from '#lib/types.ts';

	let group = $state<Group | null>(null);
	let expenses = $state<Expense[]>([]);
	let shares = $state<ExpenseShare[]>([]);
	let settlements = $state<Settlement[]>([]);
	let error = $state('');
	let copied = $state(false);

	const groupId = $derived(page.params.id ?? '');
	const members = $derived<User[]>(group?.expand?.members ?? []);
	const balances = $derived(
		computeBalances({
			expenses: expenses.map((e) => ({
				paidBy: e.paid_by,
				amountGroupCents: e.amount_group_cents,
				shares: shares
					.filter((s) => s.expense === e.id)
					.map((s) => ({ userId: s.user, shareCents: s.share_cents }))
			})),
			settlements: settlements.map((s) => ({
				from: s.from,
				to: s.to,
				amountCents: s.amount_cents
			}))
		})
	);
	const transfers = $derived(simplifyDebts(balances));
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
			const id = groupId;
			group = await pb.collection('groups').getOne<Group>(id, { expand: 'members' });
			[expenses, shares, settlements] = await Promise.all([
				pb.collection('expenses').getFullList<Expense>({
					filter: pb.filter('group = {:id}', { id }),
					sort: '-date'
				}),
				pb.collection('expense_shares').getFullList<ExpenseShare>({
					filter: pb.filter('expense.group = {:id}', { id })
				}),
				pb.collection('settlements').getFullList<Settlement>({
					filter: pb.filter('group = {:id}', { id }),
					sort: '-date'
				})
			]);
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
</script>

<svelte:head>
	<title>{group?.name ?? 'Groupe'} · Ardoise</title>
</svelte:head>

{#if error}
	<p class="error">{error}</p>
	<a class="btn secondary" href={resolve('/groups')}>Retour aux groupes</a>
{:else if !group}
	<p class="muted">Chargement…</p>
{:else}
	<header class="group-head">
		<div class="row">
			<a class="btn ghost back" href={resolve('/groups')}>←</a>
			<h1>{group.name}</h1>
			<span class="pill">{group.currency}</span>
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
				<span class="avatar" title={memberName(member)}>
					{initials(member)}
				</span>
			{/each}
			<span class="muted small">{members.length} membre{members.length > 1 ? 's' : ''}</span>
		</div>
	</header>

	<div class="panels">
		<div class="stack">
			<ExpenseForm {group} {members} oncreated={load} />
			<HistoryList
				{expenses}
				{shares}
				{settlements}
				{members}
				currency={group.currency}
				currentUserId={auth.user?.id ?? ''}
				ownerId={group.owner}
				onchanged={load}
			/>
		</div>
		<div class="stack">
			<BalanceList {members} {balances} currency={group.currency} />
			<TransferList {transfers} {members} currency={group.currency} onpaid={markPaid} />
		</div>
	</div>
{/if}

<style>
	.group-head {
		margin-bottom: 1.25rem;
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
