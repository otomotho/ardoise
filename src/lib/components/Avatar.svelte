<script lang="ts">
	import { initials } from '#lib/pocketbase.ts';
	import type { User } from '#lib/types.ts';
	import { memberColor } from '#lib/ui.ts';

	let { user, size = 'md' }: { user?: User | null; size?: 'sm' | 'md' | 'lg' } = $props();
</script>

<span
	class="avatar {size}"
	style={`background: ${memberColor(user?.id ?? '')}`}
	title={user ? undefined : 'Membre inconnu'}
>
	{initials(user)}
</span>

<style>
	.avatar {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		color: #fff;
		font-weight: 700;
		flex: none;
		letter-spacing: 0.02em;
	}
	.sm {
		width: 1.4rem;
		height: 1.4rem;
		font-size: 0.6rem;
	}
	.md {
		width: 2rem;
		height: 2rem;
		font-size: 0.72rem;
	}
	.lg {
		width: 2.6rem;
		height: 2.6rem;
		font-size: 0.85rem;
	}
</style>
