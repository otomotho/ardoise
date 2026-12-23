/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = new Collection({
			createRule: '@request.auth.id != "" && expense.group.members.id ?= @request.auth.id',
			deleteRule:
				'@request.auth.id != "" && (expense.created_by = @request.auth.id || expense.group.owner = @request.auth.id)',
			fields: [
				{
					autogeneratePattern: '[a-z0-9]{15}',
					help: '',
					hidden: false,
					id: 'text3208210256',
					max: 15,
					min: 15,
					name: 'id',
					pattern: '^[a-z0-9]+$',
					presentable: false,
					primaryKey: true,
					required: true,
					system: true,
					type: 'text'
				},
				{
					cascadeDelete: true,
					collectionId: 'pbc_1691921218',
					help: '',
					hidden: false,
					id: 'relation758812070',
					maxSelect: 1,
					minSelect: 0,
					name: 'expense',
					presentable: false,
					required: true,
					system: false,
					type: 'relation'
				},
				{
					cascadeDelete: false,
					collectionId: '_pb_users_auth_',
					help: '',
					hidden: false,
					id: 'relation2375276105',
					maxSelect: 1,
					minSelect: 0,
					name: 'user',
					presentable: false,
					required: true,
					system: false,
					type: 'relation'
				},
				{
					help: '',
					hidden: false,
					id: 'number1563454210',
					max: null,
					min: 0,
					name: 'share_cents',
					onlyInt: false,
					presentable: false,
					required: true,
					system: false,
					type: 'number'
				}
			],
			id: 'pbc_1897649662',
			indexes: [],
			listRule: '@request.auth.id != "" && expense.group.members.id ?= @request.auth.id',
			name: 'expense_shares',
			system: false,
			type: 'base',
			updateRule:
				'@request.auth.id != "" && (expense.created_by = @request.auth.id || expense.group.owner = @request.auth.id)',
			viewRule: '@request.auth.id != "" && expense.group.members.id ?= @request.auth.id'
		});

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_1897649662');

		return app.delete(collection);
	}
);
