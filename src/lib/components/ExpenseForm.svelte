<script lang="ts">
	import { auth } from '#lib/auth.svelte.ts';
	import { convertCents, formatCents, splitEqual, toCents } from '#lib/money.ts';
	import { generateId, memberName, pb } from '#lib/pocketbase.ts';
	import type { Expense, ExpenseShare, Group, User } from '#lib/types.ts';
	import { validateExpense } from '#lib/validation.ts';

	let {
		group,
		members,
		editing = null,
		oncreated,
		onfinished
	}: {
		group: Group;
		members: User[];
		editing?: { expense: Expense; shares: ExpenseShare[] } | null;
		oncreated: () => void;
		onfinished?: () => void;
	} = $props();

	import { SUPPORTED_CURRENCIES as CURRENCIES } from '#lib/currency.ts';

	let open = $state(false);
	let description = $state('');
	let amount = $state('');
	// svelte-ignore state_referenced_locally
	// Initialisation volontaire : la devise et les participants par défaut sont figés à l'ouverture.
	let currency = $state(group.currency);
	let exchangeRate = $state('');
	let paidBy = $state(auth.user?.id ?? '');
	let giftFor = $state('');
	let date = $state(new Date().toISOString().slice(0, 10));
	// svelte-ignore state_referenced_locally
	// Initialisation volontaire : tous les membres sont participants par défaut.
	let participants = $state<string[]>(members.map((m) => m.id));
	let splitMode = $state<'equal' | 'custom'>('equal');
	let customShares = $state<Record<string, string>>({});
	let errors = $state<string[]>([]);
	let saving = $state(false);

	// Borné à zéro : un montant ou un taux négatif est refusé par la validation, jamais rendu.
	const amountCents = $derived(Math.max(0, toCents(amount) || 0));
	const rate = $derived(
		currency === group.currency ? 1 : Math.max(0, Number(exchangeRate.replace(',', '.')) || 0)
	);
	const amountGroupCents = $derived(convertCents(amountCents, rate));
	const equalShares = $derived(
		participants.length ? splitEqual(amountGroupCents, participants.length) : []
	);

	function toggleParticipant(id: string, checked: boolean) {
		participants = checked ? [...participants, id] : participants.filter((p) => p !== id);
	}

	function fillEqualCustom() {
		const shares = splitEqual(amountGroupCents, participants.length || 1);
		customShares = Object.fromEntries(
			participants.map((id, i) => [id, ((shares[i] ?? 0) / 100).toFixed(2)])
		);
	}

	function reset() {
		description = '';
		amount = '';
		currency = group.currency;
		exchangeRate = '';
		paidBy = auth.user?.id ?? '';
		giftFor = '';
		date = new Date().toISOString().slice(0, 10);
		participants = members.map((m) => m.id);
		splitMode = 'equal';
		customShares = {};
		errors = [];
	}

	function cancel() {
		open = false;
		reset();
		onfinished?.();
	}

	// Pré-remplit le formulaire quand une dépense à modifier est fournie.
	$effect(() => {
		if (!editing) return;
		const { expense, shares } = editing;
		description = expense.description;
		amount = (expense.amount_cents / 100).toFixed(2).replace('.', ',');
		currency = expense.currency;
		exchangeRate = expense.currency === group.currency ? '' : String(expense.exchange_rate);
		paidBy = expense.paid_by;
		giftFor = expense.gift_for ?? '';
		date = expense.date.slice(0, 10);
		participants = shares.map((s) => s.user);
		splitMode = expense.split_mode;
		customShares = Object.fromEntries(
			shares.map((s) => [s.user, (s.share_cents / 100).toFixed(2).replace('.', ',')])
		);
		errors = [];
		open = true;
		requestAnimationFrame(() => {
			document
				.getElementById('expense-form')
				?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		});
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		errors = [];
		if (!auth.user) return;

		const shares: Record<string, number> =
			splitMode === 'equal'
				? Object.fromEntries(participants.map((id, i) => [id, equalShares[i] ?? 0]))
				: Object.fromEntries(participants.map((id) => [id, toCents(customShares[id] ?? '0') || 0]));

		const input = {
			description,
			amountCents: amountGroupCents,
			currency: group.currency,
			participants,
			splitMode,
			customShares: shares
		};
		errors = validateExpense(input);
		if (currency !== group.currency && rate <= 0) errors.push('Taux de change invalide.');
		if (errors.length) return;

		const payload = {
			description: description.trim(),
			amount_cents: amountCents,
			currency,
			exchange_rate: rate,
			amount_group_cents: amountGroupCents,
			paid_by: paidBy,
			gift_for: giftFor.trim(),
			date: new Date(date + 'T12:00:00').toISOString(),
			split_mode: splitMode
		};

		saving = true;
		try {
			if (editing) {
				const expenseId = editing.expense.id;
				await pb.collection('expenses').update(expenseId, payload);
				const oldShares = await pb.collection('expense_shares').getFullList<ExpenseShare>({
					filter: pb.filter('expense = {:id}', { id: expenseId })
				});
				for (const share of oldShares) await pb.collection('expense_shares').delete(share.id);
				for (const [userId, shareCents] of Object.entries(shares)) {
					await pb.collection('expense_shares').create({
						expense: expenseId,
						user: userId,
						share_cents: shareCents
					});
				}
				reset();
				open = false;
				onfinished?.();
			} else {
				const expenseId = generateId();
				await pb.collection('expenses').create({
					id: expenseId,
					group: group.id,
					created_by: auth.user.id,
					...payload
				});
				try {
					for (const [userId, shareCents] of Object.entries(shares)) {
						await pb.collection('expense_shares').create({
							expense: expenseId,
							user: userId,
							share_cents: shareCents
						});
					}
				} catch (shareError) {
					// Nettoyage : pas de dépense orpheline sans parts.
					await pb
						.collection('expenses')
						.delete(expenseId)
						.catch(() => undefined);
					throw shareError;
				}
				reset();
				open = false;
				oncreated();
			}
		} catch {
			errors = ["Impossible d'enregistrer la dépense."];
		} finally {
			saving = false;
		}
	}
</script>

<section class="card" id="expense-form">
	<div class="row">
		<h2 class="h2">Dépenses</h2>
		<span class="spacer"></span>
		<button class="btn" onclick={() => (open ? cancel() : (open = true))}>
			{open ? 'Fermer' : 'Ajouter une dépense'}
		</button>
	</div>

	{#if open}
		<form onsubmit={submit} class="form">
			{#if editing}
				<p class="pill editing">Modification de « {editing.expense.description} »</p>
			{/if}
			<div class="two">
				<div class="field">
					<label for="exp-desc">Libellé</label>
					<input
						id="exp-desc"
						placeholder="Courses, taxi, resto…"
						bind:value={description}
						required
					/>
				</div>
				<div class="field">
					<label for="exp-date">Date</label>
					<input id="exp-date" type="date" bind:value={date} required />
				</div>
			</div>

			<div class="three">
				<div class="field">
					<label for="exp-amount">Montant</label>
					<input
						id="exp-amount"
						inputmode="decimal"
						placeholder="42,50"
						bind:value={amount}
						required
					/>
				</div>
				<div class="field">
					<label for="exp-currency">Devise</label>
					<select id="exp-currency" bind:value={currency}>
						{#each CURRENCIES as c (c)}
							<option value={c}>{c}</option>
						{/each}
					</select>
				</div>
				{#if currency !== group.currency}
					<div class="field">
						<label for="exp-rate">Taux ({currency} → {group.currency})</label>
						<input id="exp-rate" inputmode="decimal" bind:value={exchangeRate} required />
					</div>
				{/if}
				<div class="field">
					<label for="exp-paid-by">Payé par</label>
					<select id="exp-paid-by" bind:value={paidBy}>
						{#each members as m (m.id)}
							<option value={m.id}>{memberName(m)}</option>
						{/each}
					</select>
				</div>
				<div class="field">
					<label for="exp-gift-for">Cadeau pour (optionnel)</label>
					<input
						id="exp-gift-for"
						list="exp-gift-suggestions"
						placeholder="Maman, Mamie…"
						bind:value={giftFor}
					/>
					<datalist id="exp-gift-suggestions">
						{#each members as m (m.id)}
							<option value={memberName(m)}></option>
						{/each}
					</datalist>
				</div>
			</div>

			{#if currency !== group.currency && amountGroupCents > 0}
				<p class="muted small">Total converti : {formatCents(amountGroupCents, group.currency)}</p>
			{/if}

			<fieldset>
				<legend>Participants</legend>
				<div class="checks">
					{#each members as m (m.id)}
						<label class="check">
							<input
								type="checkbox"
								checked={participants.includes(m.id)}
								onchange={(e) => toggleParticipant(m.id, e.currentTarget.checked)}
							/>
							{memberName(m)}
						</label>
					{/each}
				</div>
			</fieldset>

			<fieldset>
				<legend>Répartition</legend>
				<div class="row">
					<label class="check">
						<input type="radio" bind:group={splitMode} value="equal" /> Égale
					</label>
					<label class="check">
						<input type="radio" bind:group={splitMode} value="custom" /> Personnalisée
					</label>
					{#if splitMode === 'custom'}
						<button type="button" class="btn ghost" onclick={fillEqualCustom}>
							Pré-remplir à parts égales
						</button>
					{/if}
				</div>
				{#if splitMode === 'equal'}
					<ul class="shares">
						{#each participants as id, i (id)}
							<li>
								<span>{memberName(members.find((m) => m.id === id))}</span>
								<span>{formatCents(equalShares[i] ?? 0, group.currency)}</span>
							</li>
						{/each}
					</ul>
				{:else}
					{#each participants as id (id)}
						<div class="field share-field">
							<label for={`share-${id}`}>{memberName(members.find((m) => m.id === id))}</label>
							<input id={`share-${id}`} inputmode="decimal" bind:value={customShares[id]} />
						</div>
					{/each}
				{/if}
			</fieldset>

			{#each errors as error (error)}
				<p class="error">{error}</p>
			{/each}

			<div class="row">
				<button class="btn" type="submit" disabled={saving}>
					{saving ? 'Enregistrement…' : 'Enregistrer la dépense'}
				</button>
				<button type="button" class="btn secondary" onclick={cancel}>Annuler</button>
			</div>
		</form>
	{/if}
</section>

<style>
	.h2 {
		font-size: 1.05rem;
		margin: 0;
	}
	.editing {
		margin-bottom: 0.75rem;
	}
	.form {
		margin-top: 1rem;
	}
	.two {
		display: grid;
		gap: 0 1rem;
		grid-template-columns: 1fr;
	}
	.three {
		display: grid;
		gap: 0 1rem;
		grid-template-columns: 1fr;
	}
	@media (min-width: 640px) {
		.two {
			grid-template-columns: 2fr 1fr;
		}
		.three {
			grid-template-columns: repeat(2, 1fr);
		}
	}
	fieldset {
		border: 1px solid var(--border);
		border-radius: 10px;
		padding: 0.6rem 0.9rem 0.2rem;
		margin: 0 0 1rem;
	}
	legend {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--muted);
		padding: 0 0.3rem;
	}
	.checks {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
		margin-bottom: 0.6rem;
	}
	.check {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.95rem;
	}
	.shares {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0;
	}
	.shares li {
		display: flex;
		justify-content: space-between;
		padding: 0.25rem 0;
		font-size: 0.9rem;
	}
	.share-field input {
		max-width: 160px;
	}
</style>
