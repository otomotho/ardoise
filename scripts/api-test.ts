/**
 * Tests d'intégration contre un PocketBase local (migrations appliquées).
 * Prérequis : `cd backend && ./pocketbase serve` puis `bun run test:api`.
 */
import { computeBalances } from '#lib/balances.ts';
import { simplifyDebts } from '#lib/simplify.ts';

const BASE = process.env.POCKETBASE_URL ?? 'http://127.0.0.1:8090';
const stamp = Date.now();
const run = Math.random().toString(36).slice(2, 6);

let passed = 0;
function assert(condition: unknown, message: string): asserts condition {
	if (!condition) throw new Error('ÉCHEC : ' + message);
	passed++;
	console.log('  ok  ' + message);
}

interface ApiOptions {
	method?: string;
	body?: unknown;
	token?: string;
}
async function api<T = unknown>(
	path: string,
	opts: ApiOptions = {}
): Promise<{ status: number; data: T }> {
	const res = await fetch(BASE + path, {
		method: opts.method ?? (opts.body ? 'POST' : 'GET'),
		headers: {
			'content-type': 'application/json',
			...(opts.token ? { authorization: opts.token } : {})
		},
		body: opts.body ? JSON.stringify(opts.body) : undefined
	});
	const text = await res.text();
	return { status: res.status, data: (text ? JSON.parse(text) : null) as T };
}

interface Auth {
	record: { id: string };
	token: string;
}
async function signup(name: string): Promise<Auth> {
	const email = `${name}-${stamp}-${run}@test.local`;
	const password = 'motdepasse123';
	const created = await api('/api/collections/users/records', {
		body: { email, password, passwordConfirm: password, name }
	});
	assert(created.status === 200, `inscription de ${name}`);
	const auth = await api<Auth>('/api/collections/users/auth-with-password', {
		body: { identity: email, password }
	});
	assert(auth.status === 200, `connexion de ${name}`);
	return auth.data;
}

/** Scénario famille : cadeaux de Noël et anniversaires, répartis sur mesure. */
async function familyScenario(): Promise<void> {
	const thomas = await signup('famille-thomas');
	const maman = await signup('famille-maman');
	const papa = await signup('famille-papa');
	const frere = await signup('famille-frere');
	const soeur = await signup('famille-soeur');

	const code = 'F' + String(stamp).slice(-5);
	const group = await api<{ id: string }>('/api/collections/groups/records', {
		token: thomas.token,
		body: {
			name: 'Vacances, Noël et anniversaires',
			owner: thomas.record.id,
			members: [thomas.record.id],
			currency: 'EUR',
			invite_code: code
		}
	});
	assert(group.status === 200, 'Scénario : groupe famille créé');
	const groupId = group.data.id;

	for (const [name, member] of Object.entries({ maman, papa, frere, soeur })) {
		const joined = await api('/api/ardoise/join', { token: member.token, body: { code } });
		assert(joined.status === 200, `Scénario : ${name} rejoint le groupe`);
	}

	async function addExpense(
		description: string,
		paidBy: string,
		shares: [string, number][]
	): Promise<void> {
		const total = shares.reduce((sum, [, cents]) => sum + cents, 0);
		const expense = await api<{ id: string }>('/api/collections/expenses/records', {
			token: thomas.token,
			body: {
				group: groupId,
				description,
				amount_cents: total,
				currency: 'EUR',
				exchange_rate: 1,
				amount_group_cents: total,
				paid_by: paidBy,
				date: new Date().toISOString(),
				split_mode: 'custom',
				created_by: thomas.record.id
			}
		});
		assert(expense.status === 200, `Scénario : dépense « ${description} » créée`);
		for (const [userId, cents] of shares) {
			const share = await api('/api/collections/expense_shares/records', {
				token: thomas.token,
				body: { expense: expense.data.id, user: userId, share_cents: cents }
			});
			assert(share.status === 200, `Scénario : part de « ${description} » créée`);
		}
	}

	const ids = {
		thomas: thomas.record.id,
		maman: maman.record.id,
		papa: papa.record.id,
		frere: frere.record.id,
		soeur: soeur.record.id
	};
	await addExpense('Cadeau papa et maman', ids.thomas, [
		[ids.thomas, 4000],
		[ids.frere, 4000],
		[ids.soeur, 4000]
	]);
	await addExpense('Cadeau frère', ids.soeur, [
		[ids.thomas, 3000],
		[ids.soeur, 3000]
	]);
	await addExpense('Cadeau sœur', ids.thomas, [[ids.frere, 4000]]);
	await addExpense('Cadeau papa', ids.maman, [
		[ids.thomas, 2000],
		[ids.frere, 2000],
		[ids.soeur, 2000],
		[ids.maman, 2000]
	]);
	await addExpense('Cadeau maman', ids.papa, [
		[ids.thomas, 2000],
		[ids.frere, 2000],
		[ids.soeur, 2000],
		[ids.papa, 2000]
	]);

	// Relit ce qui est réellement stocké et recalcule les soldes depuis l'API.
	const expenses = await api<{
		items: { id: string; paid_by: string; amount_group_cents: number }[];
	}>('/api/collections/expenses/records?perPage=200', { token: thomas.token });
	const shares = await api<{ items: { expense: string; user: string; share_cents: number }[] }>(
		'/api/collections/expense_shares/records?perPage=500',
		{ token: thomas.token }
	);
	const balances = computeBalances({
		expenses: expenses.data.items.map((e) => ({
			paidBy: e.paid_by,
			amountGroupCents: e.amount_group_cents,
			shares: shares.data.items
				.filter((s) => s.expense === e.id)
				.map((s) => ({ userId: s.user, shareCents: s.share_cents }))
		})),
		settlements: []
	});
	const expected: Record<string, number> = {
		thomas: 5000,
		maman: 6000,
		papa: 6000,
		frere: -12000,
		soeur: -5000
	};
	for (const [name, cents] of Object.entries(expected)) {
		assert(
			balances.get(ids[name as keyof typeof ids]) === cents,
			`Scénario : solde ${name} = ${cents}`
		);
	}
	assert(
		[...balances.values()].reduce((a, b) => a + b, 0) === 0,
		'Scénario : soldes à somme nulle'
	);

	const transfers = simplifyDebts(balances);
	assert(transfers.length === 3, 'Scénario : 3 remboursements suffisent');
	for (const transfer of transfers) {
		const name = Object.entries(ids).find(([, id]) => id === transfer.from)?.[0];
		console.log(`    ${name} doit ${(transfer.amountCents / 100).toFixed(2)} €`);
	}
}

async function main(): Promise<void> {
	const health = await api('/api/health');
	assert(health.status === 200, 'PocketBase joignable');

	const alice = await signup('alice');
	const bob = await signup('bob');
	const mallory = await signup('mallory');

	// AC1 : session persistée = token utilisable pour rafraîchir l'auth.
	const refresh = await api('/api/collections/users/auth-refresh', {
		method: 'POST',
		token: alice.token
	});
	assert(refresh.status === 200, 'AC1 : token de session rafraîchi');

	// AC2 : création d'un groupe + jointure par code d'invitation.
	const inviteCode = 'T' + String(stamp).slice(-5);
	const group = await api<{ id: string }>('/api/collections/groups/records', {
		token: alice.token,
		body: {
			name: 'Groupe de test',
			owner: alice.record.id,
			members: [alice.record.id],
			currency: 'EUR',
			invite_code: inviteCode
		}
	});
	assert(group.status === 200, 'AC2 : groupe créé');
	const groupId = group.data.id;

	const join = await api<{ id: string }>('/api/ardoise/join', {
		token: bob.token,
		body: { code: inviteCode }
	});
	assert(join.status === 200 && join.data.id === groupId, 'AC2 : bob rejoint par code');
	const bobView = await api(`/api/collections/groups/records/${groupId}`, { token: bob.token });
	assert(bobView.status === 200, 'AC2 : bob lit le groupe');

	const badJoin = await api('/api/ardoise/join', { token: bob.token, body: { code: 'NOPE99' } });
	assert(badJoin.status === 404, 'AC2 : code invalide refusé');

	// AC6 : isolation d'un non-membre.
	const malloryGroups = await api<{ totalItems: number }>('/api/collections/groups/records', {
		token: mallory.token
	});
	assert(malloryGroups.data.totalItems === 0, 'AC6 : aucun groupe visible par un non-membre');
	const malloryView = await api(`/api/collections/groups/records/${groupId}`, {
		token: mallory.token
	});
	assert(malloryView.status === 404, 'AC6 : lecture du groupe refusée');
	const malloryExpenses = await api<{ totalItems: number }>('/api/collections/expenses/records', {
		token: mallory.token
	});
	assert(malloryExpenses.data.totalItems === 0, 'AC6 : aucune dépense visible');
	const malloryCreate = await api('/api/collections/expenses/records', {
		token: mallory.token,
		body: {
			group: groupId,
			description: 'intrusion',
			amount_cents: 100,
			currency: 'EUR',
			exchange_rate: 1,
			amount_group_cents: 100,
			paid_by: mallory.record.id,
			date: new Date().toISOString(),
			split_mode: 'equal',
			created_by: mallory.record.id
		}
	});
	assert(malloryCreate.status === 400, 'AC6 : création de dépense refusée');

	// AC3 : dépense créée par alice, parts par alice.
	const expense = await api<{ id: string; gift_for?: string }>(
		'/api/collections/expenses/records',
		{
			token: alice.token,
			body: {
				group: groupId,
				description: 'Restaurant',
				amount_cents: 2550,
				currency: 'EUR',
				exchange_rate: 1,
				amount_group_cents: 2550,
				paid_by: alice.record.id,
				date: new Date().toISOString(),
				split_mode: 'equal',
				gift_for: 'Maman',
				created_by: alice.record.id
			}
		}
	);
	assert(expense.status === 200, 'AC3 : dépense créée');
	assert(expense.data.gift_for === 'Maman', 'AC3 : destinataire du cadeau enregistré');
	const share = await api('/api/collections/expense_shares/records', {
		token: alice.token,
		body: { expense: expense.data.id, user: bob.record.id, share_cents: 1275 }
	});
	assert(share.status === 200, 'AC3 : part créée par le créateur de la dépense');

	// Règles durcies : bob (membre mais pas créateur) ne peut pas ajouter de part.
	const bobShare = await api('/api/collections/expense_shares/records', {
		token: bob.token,
		body: { expense: expense.data.id, user: bob.record.id, share_cents: 1 }
	});
	assert(bobShare.status === 400, 'Règle : part refusée à un non-créateur');

	// AC5 : remboursement entre membres.
	const settlement = await api('/api/collections/settlements/records', {
		token: bob.token,
		body: {
			group: groupId,
			from: bob.record.id,
			to: alice.record.id,
			amount_cents: 1275,
			date: new Date().toISOString(),
			note: 'Remboursement'
		}
	});
	assert(settlement.status === 200, 'AC5 : remboursement enregistré');
	const badSettlement = await api('/api/collections/settlements/records', {
		token: bob.token,
		body: {
			group: groupId,
			from: bob.record.id,
			to: mallory.record.id,
			amount_cents: 100,
			date: new Date().toISOString()
		}
	});
	assert(badSettlement.status === 400, 'Règle : remboursement vers un non-membre refusé');

	await familyScenario();

	console.log(`\n${passed} assertions passées.`);
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});
