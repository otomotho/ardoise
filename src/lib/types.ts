export interface User {
	id: string;
	email: string;
	name?: string;
}

export interface Group {
	id: string;
	name: string;
	owner: string;
	members: string[];
	currency: string;
	invite_code: string;
	archived?: boolean;
	created?: string;
	updated?: string;
	expand?: { members?: User[] };
}

export interface Expense {
	id: string;
	group: string;
	description: string;
	amount_cents: number;
	currency: string;
	exchange_rate: number;
	amount_group_cents: number;
	paid_by: string;
	date: string;
	split_mode: 'equal' | 'custom';
	created_by: string;
	gift_for?: string;
	expand?: { paid_by?: User };
}

export interface ExpenseShare {
	id: string;
	expense: string;
	user: string;
	share_cents: number;
}

export interface Settlement {
	id: string;
	group: string;
	from: string;
	to: string;
	amount_cents: number;
	date: string;
	note?: string;
	expense?: string;
	expand?: { from?: User; to?: User };
}
