/** Palette d'identification des membres : une couleur stable par personne. */
const PALETTE = [
	'#2f6f5e',
	'#4a6fa5',
	'#a5642f',
	'#7a4a8c',
	'#a53f4a',
	'#3f7a8c',
	'#8c7a3f',
	'#5c5c5c'
];

function hashString(value: string): number {
	let hash = 0;
	for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) | 0;
	return Math.abs(hash);
}

/** Couleur stable d'un membre, pour les avatars et les barres. */
export function memberColor(id: string): string {
	return PALETTE[hashString(id) % PALETTE.length];
}

/** Longueur relative (0 à 1) d'une valeur dans une échelle, sans division par zéro. */
export function ratio(value: number, max: number): number {
	if (max <= 0) return 0;
	return Math.min(1, Math.abs(value) / max);
}

/** Classe de couleur d'un solde. */
export function balanceClass(cents: number): 'credit' | 'debt' | '' {
	if (cents > 0) return 'credit';
	if (cents < 0) return 'debt';
	return '';
}
