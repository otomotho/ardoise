/** Montants en centimes entiers : aucune arithmétique flottante sur l'argent. */

/** Parse "12,34", "12.34", "1 234,56" → 1234, 1234, 123456. Retourne NaN si invalide. */
export function toCents(input: string): number {
	const cleaned = input.replace(/\s/g, '').replace(',', '.');
	if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return NaN;
	return Math.round(Number(cleaned) * 100);
}

/** 1234 → "12,34 €" (ou la devise demandée). */
export function formatCents(cents: number, currency = 'EUR', locale = 'fr-FR'): string {
	return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(cents / 100);
}

/** Convertit des centimes via un taux, arrondi au centime. */
export function convertCents(cents: number, rate: number): number {
	return Math.round(cents * rate);
}

/**
 * Répartit totalCents en n parts égales dont la somme vaut exactement totalCents.
 * Les `total % n` premiers reçoivent un centime de plus.
 */
export function splitEqual(totalCents: number, n: number): number[] {
	if (!Number.isInteger(totalCents) || totalCents < 0) throw new Error('total invalide');
	if (!Number.isInteger(n) || n <= 0) throw new Error('n invalide');
	const base = Math.floor(totalCents / n);
	const remainder = totalCents % n;
	return Array.from({ length: n }, (_, i) => base + (i < remainder ? 1 : 0));
}
