<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import '../app.css';
	import { auth, initAuth, logout } from '#lib/auth.svelte.ts';

	let { children }: { children: Snippet } = $props();

	onMount(() => {
		void initAuth();
	});

	function handleLogout() {
		logout();
		void goto(resolve('/'));
	}
</script>

<header class="topbar">
	<div class="wrap">
		<a class="brand" href={resolve('/')}>
			<span class="brand-mark">A</span>
			Ardoise
		</a>
		<nav class="row" aria-label="Navigation principale">
			{#if auth.user}
				<a href={resolve('/groups')}>Groupes</a>
				<button class="btn ghost" onclick={handleLogout}>Déconnexion</button>
			{:else}
				<a href={resolve('/login')}>Connexion</a>
				<a class="btn" href={resolve('/signup')}>Créer un compte</a>
			{/if}
		</nav>
	</div>
</header>

<main class="page">
	{@render children()}
</main>

<style>
	.topbar {
		background: var(--surface);
		border-bottom: 1px solid var(--border);
		position: sticky;
		top: 0;
		z-index: 10;
	}
	.wrap {
		max-width: 960px;
		margin: 0 auto;
		padding: 0.75rem 1rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 700;
		font-size: 1.1rem;
		color: var(--text);
		text-decoration: none;
	}
	.brand-mark {
		width: 1.7rem;
		height: 1.7rem;
		border-radius: 8px;
		background: var(--accent);
		color: #fff;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 0.95rem;
	}
	nav a {
		color: var(--muted);
		text-decoration: none;
		font-weight: 600;
	}
	nav a.btn {
		color: #fff;
	}
	@media (prefers-color-scheme: dark) {
		nav a.btn {
			color: #10120f;
		}
	}
</style>
