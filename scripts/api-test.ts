/**
 * Tests d'intégration contre un PocketBase local (migrations appliquées).
 * Prérequis : `cd backend && ./pocketbase serve` puis `bun run test:api`.
 */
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
	const expense = await api<{ id: string }>('/api/collections/expenses/records', {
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
			created_by: alice.record.id
		}
	});
	assert(expense.status === 200, 'AC3 : dépense créée');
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

	console.log(`\n${passed} assertions passées.`);
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});
