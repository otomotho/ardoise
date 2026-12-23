<script lang="ts">
	import { resolve } from '$app/paths';
	import { auth } from '#lib/auth.svelte.ts';
</script>

<section class="hero">
	<h1>Plus de moments. Zéro calcul.</h1>
	<p class="muted">
		Partagez les dépenses avec vos amis, en voyage ou à la maison. Les comptes restent clairs, qui
		doit quoi à qui est réglé sans conflit.
	</p>
	<div class="row">
		{#if auth.user}
			<a class="btn" href={resolve('/groups')}>Voir mes groupes</a>
		{:else}
			<a class="btn" href={resolve('/signup')}>Commencer gratuitement</a>
			<a class="btn secondary" href={resolve('/login')}>Se connecter</a>
		{/if}
	</div>
</section>

<section class="steps">
	<article class="card">
		<span class="pill">1</span>
		<h3>Créez un groupe</h3>
		<p class="muted small">Nommez le voyage, le dîner ou la coloc et invitez la bande.</p>
	</article>
	<article class="card">
		<span class="pill">2</span>
		<h3>Ajoutez les dépenses</h3>
		<p class="muted small">
			Montant, devise, qui a payé, qui partage. Répartition égale ou sur mesure.
		</p>
	</article>
	<article class="card">
		<span class="pill">3</span>
		<h3>Réglez les comptes</h3>
		<p class="muted small">
			Voyez les soldes et les remboursements suggérés, puis marquez-les payés.
		</p>
	</article>
</section>

<style>
	.hero {
		padding: 3rem 0 2rem;
		max-width: 640px;
	}
	.hero h1 {
		font-size: clamp(2rem, 5vw, 3rem);
	}
	.hero p {
		font-size: 1.1rem;
		margin: 0 0 1.5rem;
	}
	.steps {
		display: grid;
		gap: 1rem;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
	}
	.steps h3 {
		margin-top: 0.6rem;
	}
</style>
