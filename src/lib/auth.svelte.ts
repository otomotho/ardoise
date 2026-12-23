import { pb } from './pocketbase';
import type { User } from './types';

/** État d'auth réactif (runes), synchronisé avec le store PocketBase persisté en localStorage. */
export const auth = $state<{ user: User | null; ready: boolean }>({
	user: pb.authStore.record as User | null,
	ready: false
});

pb.authStore.onChange(() => {
	auth.user = pb.authStore.record as User | null;
});

/** Valide le token persisté au démarrage. */
export async function initAuth(): Promise<void> {
	if (pb.authStore.isValid) {
		try {
			await pb.collection('users').authRefresh();
		} catch {
			pb.authStore.clear();
		}
	}
	auth.ready = true;
}

export function logout(): void {
	pb.authStore.clear();
}
