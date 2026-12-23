<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { pb } from '#lib/pocketbase.ts';

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let passwordConfirm = $state('');
	let error = $state('');
	let loading = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		error = '';
		if (password.length < 8) {
			error = 'Le mot de passe doit contenir au moins 8 caractères.';
			return;
		}
		if (password !== passwordConfirm) {
			error = 'Les mots de passe ne correspondent pas.';
			return;
		}
		loading = true;
		try {
			await pb.collection('users').create({ name, email, password, passwordConfirm });
			await pb.collection('users').authWithPassword(email, password);
			void goto(resolve('/groups'));
		} catch (err: unknown) {
			const data = (err as { response?: { data?: Record<string, { message?: string }> } })?.response
				?.data;
			error = data?.email?.message
				? 'Cet email est déjà utilisé ou invalide.'
				: 'Impossible de créer le compte. Vérifiez vos informations.';
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Créer un compte · Ardoise</title>
</svelte:head>

<div class="card narrow">
	<h1>Créer un compte</h1>
	<p class="muted small">Gratuit, sans publicité.</p>
	<form onsubmit={submit}>
		<div class="field">
			<label for="name">Nom</label>
			<input id="name" autocomplete="name" bind:value={name} />
		</div>
		<div class="field">
			<label for="email">Email</label>
			<input id="email" type="email" autocomplete="email" bind:value={email} required />
		</div>
		<div class="field">
			<label for="password">Mot de passe</label>
			<input
				id="password"
				type="password"
				autocomplete="new-password"
				bind:value={password}
				required
			/>
		</div>
		<div class="field">
			<label for="passwordConfirm">Confirmer le mot de passe</label>
			<input
				id="passwordConfirm"
				type="password"
				autocomplete="new-password"
				bind:value={passwordConfirm}
				required
			/>
		</div>
		{#if error}<p class="error">{error}</p>{/if}
		<button class="btn" type="submit" disabled={loading}>
			{loading ? 'Création…' : 'Créer mon compte'}
		</button>
	</form>
	<p class="muted small">Déjà inscrit ? <a href={resolve('/login')}>Se connecter</a></p>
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
