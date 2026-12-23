<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { pb } from '#lib/pocketbase.ts';

	let email = $state('');
	let password = $state('');
	let error = $state('');
	let loading = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		loading = true;
		try {
			await pb.collection('users').authWithPassword(email, password);
			const redirect = page.url.searchParams.get('redirect');
			const target = redirect ? new URL(redirect, location.origin) : null;
			const safe =
				target && target.origin === location.origin
					? target.pathname + target.search
					: resolve('/groups');
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- redirection post-login vers un chemin interne validé
			await goto(safe);
		} catch {
			error = 'Email ou mot de passe incorrect.';
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Connexion · Ardoise</title>
</svelte:head>

<div class="card narrow">
	<h1>Connexion</h1>
	<p class="muted small">Content de vous revoir.</p>
	<form onsubmit={submit}>
		<div class="field">
			<label for="email">Email</label>
			<input id="email" type="email" autocomplete="email" bind:value={email} required />
		</div>
		<div class="field">
			<label for="password">Mot de passe</label>
			<input
				id="password"
				type="password"
				autocomplete="current-password"
				bind:value={password}
				required
			/>
		</div>
		{#if error}<p class="error">{error}</p>{/if}
		<button class="btn" type="submit" disabled={loading}>
			{loading ? 'Connexion…' : 'Se connecter'}
		</button>
	</form>
	<p class="muted small">Pas encore de compte ? <a href={resolve('/signup')}>Créer un compte</a></p>
</div>

<style>
	.narrow {
		max-width: 420px;
		margin: 2rem auto;
	}
	form {
		margin: 1rem 0;
	}
</style>
