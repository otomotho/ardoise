import PocketBase from 'pocketbase';
import { PUBLIC_POCKETBASE_URL } from '$app/env/public';
import type { User } from './types';

export const pb = new PocketBase(
	PUBLIC_POCKETBASE_URL ||
		(typeof location !== 'undefined' ? location.origin : 'http://127.0.0.1:8090')
);

/** Nom affichable d'un membre : nom saisi, sinon email, sinon fallback. */
export function memberName(user?: User | null): string {
	return user?.name?.trim() || user?.email || 'Membre';
}

/** Initiales pour les avatars. */
export function initials(user?: User | null): string {
	const name = memberName(user);
	return name
		.split(/[\s@._-]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0].toUpperCase())
		.join('');
}

/** Code d'invitation court, sans caractères ambigus. */
export function generateInviteCode(length = 6): string {
	const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	const bytes = crypto.getRandomValues(new Uint8Array(length));
	return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** Identifiant de record compatible PocketBase (15 chars [a-z0-9]). */
export function generateId(): string {
	const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
	const bytes = crypto.getRandomValues(new Uint8Array(15));
	return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}
