/**
 * Devises supportées au MVP : uniquement celles à 2 décimales, pour rester
 * cohérent avec le stockage en centimes entiers.
 */
export const SUPPORTED_CURRENCIES = [
	'EUR',
	'USD',
	'GBP',
	'CHF',
	'CAD',
	'MAD',
	'SEK',
	'NOK',
	'PLN'
] as const;
