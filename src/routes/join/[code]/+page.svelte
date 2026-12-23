<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { auth } from '#lib/auth.svelte.ts';
	import { pb } from '#lib/pocketbase.ts';

	let joining = $state(false);
	let error = $state('');
	let joinedGroupId = $state('');

	const code = $derived((page.params.code ?? '').toUpperCase());

	onMount(() => {
		if (!auth.user) {
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- query string ajoutée à une route résolue
			void goto(resolve('/login') + '?redirect=' + encodeURIComponent('/join/' + code));
		}
	});

	async function join() {
		joining = true;
		error = '';
		try {
			const result = await pb.send<{ id: string; name: string }>('/api/ardoise/join', {
				method: 'POST',
				body: { code }
			});
			joinedGroupId = result.id;
			void goto(resolve('/groups/[id]', { id: result.id }));
		} catch {
			error = "Code d'invitation invalide.";
			joining = false;
		}
	}
</script>

<svelte:head>
	<title>Invitation · Ardoise</title>
</svelte:head>

<div class="card narrow">
	<h1>Invitation</h1>
	<p class="muted">
		Vous avez été invité à rejoindre un groupe avec le code <code>{code}</code>.
	</p>
	{#if error}<p class="error">{error}</p>{/if}
	{#if auth.user}
		<button class="btn" onclick={join} disabled={joining || !!joinedGroupId}>
			{joining ? 'Vous rejoignez…' : 'Rejoindre le groupe'}
		</button>
	{:else}
		<p class="muted small">Connectez-vous pour accepter l'invitation.</p>
	{/if}
</div>

<style>
	.narrow {
		max-width: 420px;
		margin: 2rem auto;
	}
</style>
