<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';

	let code = $state('');

	function submit(event: SubmitEvent) {
		event.preventDefault();
		const clean = code.trim().toUpperCase();
		if (clean) void goto(resolve('/join/[code]', { code: clean }));
	}
</script>

<svelte:head>
	<title>Rejoindre un groupe · Ardoise</title>
</svelte:head>

<div class="card narrow">
	<h1>Rejoindre un groupe</h1>
	<p class="muted small">Saisissez le code d'invitation partagé par un membre.</p>
	<form onsubmit={submit}>
		<div class="field">
			<label for="code">Code d'invitation</label>
			<input id="code" placeholder="ABC123" bind:value={code} required />
		</div>
		<button class="btn" type="submit">Continuer</button>
	</form>
</div>

<style>
	.narrow {
		max-width: 420px;
		margin: 2rem auto;
	}
	form {
		margin-top: 1rem;
	}
</style>
