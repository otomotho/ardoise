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

/** Valide le token persisté au démarrage (idempotent : un seul appel réseau partagé). */
let initPromise: Promise<void> | null = null;

export function initAuth(): Promise<void> {
	initPromise ??= (async () => {
		if (pb.authStore.isValid) {
			try {
				await pb.collection('users').authRefresh();
			} catch {
				pb.authStore.clear();
			}
		}
		auth.ready = true;
	})();
	return initPromise;
}

export function logout(): void {
	pb.authStore.clear();
}
