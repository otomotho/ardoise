import type { Ledger } from './balances.ts';
import type { Transfer } from './simplify.ts';

/**
 * Remboursements directs : chaque personne ne paie que celles qui ont réellement
 * avancé pour elle, sans rediriger les dettes via des tiers.
 * Les dettes d'un même couple sont compensées (si A doit 70 à B et B 20 à A,
 * A n'envoie que 50 à B), et les remboursements déjà enregistrés sont déduits.
 */
export function directTransfers(ledger: Ledger): Transfer[] {
	const debts = new Map<string, number>();
	const add = (from: string, to: string, cents: number) =>
		debts.set(`${from}->${to}`, (debts.get(`${from}->${to}`) ?? 0) + cents);

	for (const expense of ledger.expenses) {
		for (const share of expense.shares) {
			if (share.userId !== expense.paidBy) add(share.userId, expense.paidBy, share.shareCents);
		}
	}
	for (const settlement of ledger.settlements) {
		add(settlement.from, settlement.to, -settlement.amountCents);
	}

	const transfers: Transfer[] = [];
	const seen = new Set<string>();
	for (const [key, cents] of debts) {
		const [from, to] = key.split('->');
		const pairKey = [from, to].sort().join('|');
		if (seen.has(pairKey)) continue;
		seen.add(pairKey);
		const net = cents - (debts.get(`${to}->${from}`) ?? 0);
		if (net > 0) transfers.push({ from, to, amountCents: net });
		else if (net < 0) transfers.push({ from: to, to: from, amountCents: -net });
	}
	return transfers.sort((a, b) => b.amountCents - a.amountCents);
}
