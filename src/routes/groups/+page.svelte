<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { auth, initAuth } from '#lib/auth.svelte.ts';
	import { generateInviteCode, initials, memberName, pb } from '#lib/pocketbase.ts';
	import type { Group } from '#lib/types.ts';

	import { SUPPORTED_CURRENCIES as CURRENCIES } from '#lib/currency.ts';

	let groups = $state<Group[]>([]);
	let loading = $state(true);
	let error = $state('');
	let name = $state('');
	let currency = $state('EUR');
	let creating = $state(false);

	onMount(async () => {
		await initAuth();
		if (!auth.user) {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- query string ajoutée à une route résolue
			void goto(resolve('/login') + '?redirect=/groups');
			return;
		}
		await load();
	});

	async function load() {
		loading = true;
		try {
			groups = await pb.collection('groups').getFullList<Group>({
				expand: 'members'
			});
			groups.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
		} catch (err) {
			console.error(err);
			error = 'Impossible de charger les groupes.';
		} finally {
			loading = false;
		}
	}

	async function createGroup(event: SubmitEvent) {
		event.preventDefault();
		if (!auth.user || !name.trim()) return;
		creating = true;
		error = '';
		try {
			const group = await pb.collection('groups').create<Group>({
				name: name.trim(),
				owner: auth.user.id,
				members: [auth.user.id],
				currency,
				invite_code: generateInviteCode()
			});
			void goto(resolve('/groups/[id]', { id: group.id }));
		} catch {
			error = 'Impossible de créer le groupe.';
			creating = false;
		}
	}
	const activeGroups = $derived(groups.filter((group) => !group.archived));
	const archivedGroups = $derived(groups.filter((group) => group.archived));
	let showArchived = $state(false);

	async function unarchive(group: Group) {
		try {
			await pb.collection('groups').update(group.id, { archived: false });
			await load();
		} catch {
			error = 'Seul le propriétaire peut désarchiver ce groupe.';
		}
	}

	async function archive(group: Group) {
		if (!confirm(`Archiver « ${group.name} » ? Il restera consultable dans les archives.`)) return;
		try {
			await pb.collection('groups').update(group.id, { archived: true });
			await load();
		} catch {
			error = "Impossible d'archiver le groupe.";
		}
	}

	async function remove(group: Group) {
		if (
			!confirm(
				`Supprimer définitivement « ${group.name} » et toutes ses dépenses ? Cette action est irréversible.`
			)
		)
			return;
		try {
			await pb.collection('groups').delete(group.id);
			await load();
		} catch {
			error = 'Impossible de supprimer le groupe.';
		}
	}
</script>

<svelte:head>
	<title>Mes groupes · Ardoise</title>
</svelte:head>

<div class="head">
	<div>
		<h1>Mes groupes</h1>
		<p class="muted small">Voyages, colocs, dîners : un groupe par pot commun.</p>
	</div>
</div>

{#if error}<p class="error">{error}</p>{/if}

<div class="grid">
	<aside class="card">
		<h2 class="h2">Nouveau groupe</h2>
		<form onsubmit={createGroup}>
			<div class="field">
				<label for="group-name">Nom</label>
				<input id="group-name" placeholder="Week-end à Lyon" bind:value={name} required />
			</div>
			<div class="field">
				<label for="group-currency">Devise de référence</label>
				<select id="group-currency" bind:value={currency}>
					{#each CURRENCIES as c (c)}
						<option value={c}>{c}</option>
					{/each}
				</select>
			</div>
			<button class="btn" type="submit" disabled={creating}>
				{creating ? 'Création…' : 'Créer le groupe'}
			</button>
		</form>
	</aside>

	<section class="stack">
		{#if loading}
			<p class="muted">Chargement…</p>
		{:else if groups.length === 0}
			<div class="card empty">
				<p>Aucun groupe pour l'instant.</p>
				<p class="muted small">
					Créez-en un à gauche, ou rejoignez-en un avec un code d'invitation.
				</p>
				<a class="btn secondary" href={resolve('/join')}>Rejoindre un groupe</a>
			</div>
		{:else}
			{#each activeGroups as group (group.id)}
				<div class="card group-card">
					<div class="row">
						<a class="name" href={resolve('/groups/[id]', { id: group.id })}>{group.name}</a>
						<span class="pill">{group.currency}</span>
						<span class="spacer"></span>
						{#if group.owner === auth.user?.id}
							<button
								class="act"
								title="Archiver"
								aria-label="Archiver {group.name}"
								onclick={() => archive(group)}
							>
								▣
							</button>
							<button
								class="act danger"
								title="Supprimer"
								aria-label="Supprimer {group.name}"
								onclick={() => remove(group)}
							>
								✕
							</button>
						{/if}
					</div>
					<a class="meta row" href={resolve('/groups/[id]', { id: group.id })}>
						{#each group.expand?.members ?? [] as member (member.id)}
							<span class="avatar" title={memberName(member)}>
								{initials(member)}
							</span>
						{/each}
						<span class="muted small">
							{group.expand?.members?.length ?? group.members.length} membre{(group.expand?.members
								?.length ?? group.members.length) > 1
								? 's'
								: ''}
						</span>
					</a>
				</div>
			{/each}
			{#if activeGroups.length === 0}
				<p class="muted small">Aucun groupe actif.</p>
			{/if}
			{#if archivedGroups.length > 0}
				<button class="btn ghost toggle" onclick={() => (showArchived = !showArchived)}>
					{showArchived ? 'Masquer' : 'Afficher'} les archives ({archivedGroups.length})
				</button>
				{#if showArchived}
					{#each archivedGroups as group (group.id)}
						<div class="card group-card archived">
							<div class="row">
								<a class="name" href={resolve('/groups/[id]', { id: group.id })}>{group.name}</a>
								<span class="pill muted-pill">Archivé</span>
								<span class="spacer"></span>
								{#if group.owner === auth.user?.id}
									<button class="btn secondary small-btn" onclick={() => unarchive(group)}>
										Désarchiver
									</button>
									<button
										class="act danger"
										title="Supprimer"
										aria-label="Supprimer {group.name}"
										onclick={() => remove(group)}
									>
										✕
									</button>
								{/if}
							</div>
						</div>
					{/each}
				{/if}
			{/if}
		{/if}
	</section>
</div>

<style>
	.head {
		margin-bottom: 1.25rem;
	}
	.grid {
		display: grid;
		gap: 1rem;
		grid-template-columns: 1fr;
		align-items: start;
	}
	@media (min-width: 760px) {
		.grid {
			grid-template-columns: 300px 1fr;
		}
	}
	.h2 {
		font-size: 1.05rem;
	}
	.group-card {
		display: block;
		color: inherit;
		text-decoration: none;
		transition:
			transform 0.12s ease,
			border-color 0.12s ease;
	}
	.name {
		font-weight: 600;
		font-size: 1.05rem;
		color: var(--text);
		text-decoration: none;
	}
	.name:hover {
		color: var(--accent);
	}
	.meta {
		margin-top: 0.5rem;
		text-decoration: none;
		color: inherit;
	}
	.act {
		width: 1.9rem;
		height: 1.9rem;
		border-radius: 8px;
		border: 1px solid var(--border);
		background: var(--bg);
		color: var(--muted);
		font-size: 0.85rem;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}
	.act:hover {
		border-color: var(--accent);
		color: var(--accent);
	}
	.act.danger:hover {
		border-color: var(--danger);
		color: var(--danger);
	}
	.muted-pill {
		background: var(--bg);
		color: var(--muted);
		border: 1px solid var(--border);
	}
	.group-card:hover {
		transform: translateY(-1px);
		border-color: var(--accent);
	}
	.archived {
		opacity: 0.75;
	}
	.archived .name {
		font-weight: 600;
		color: var(--text);
		text-decoration: none;
	}
	.toggle {
		justify-self: start;
	}
	.small-btn {
		padding: 0.2rem 0.6rem;
		font-size: 0.8rem;
	}
	.meta {
		margin-top: 0.5rem;
	}
	.empty {
		text-align: center;
	}
	.empty .btn {
		margin-top: 0.75rem;
	}
</style>
