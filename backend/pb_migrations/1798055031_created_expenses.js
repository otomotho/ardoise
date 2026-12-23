/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = new Collection({
			createRule:
				'@request.auth.id != "" && group.members.id ?= @request.auth.id && created_by = @request.auth.id',
			deleteRule:
				'@request.auth.id != "" && (created_by = @request.auth.id || group.owner = @request.auth.id)',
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
					collectionId: 'pbc_3346940990',
					help: '',
					hidden: false,
					id: 'relation1841317061',
					maxSelect: 1,
					minSelect: 0,
					name: 'group',
					presentable: false,
					required: true,
					system: false,
					type: 'relation'
				},
				{
					autogeneratePattern: '',
					help: '',
					hidden: false,
					id: 'text1843675174',
					max: 200,
					min: 0,
					name: 'description',
					pattern: '',
					presentable: false,
					primaryKey: false,
					required: true,
					system: false,
					type: 'text'
				},
				{
					help: '',
					hidden: false,
					id: 'number4216875057',
					max: null,
					min: 1,
					name: 'amount_cents',
					onlyInt: false,
					presentable: false,
					required: true,
					system: false,
					type: 'number'
				},
				{
					autogeneratePattern: '',
					help: '',
					hidden: false,
					id: 'text1767278655',
					max: 3,
					min: 0,
					name: 'currency',
					pattern: '',
					presentable: false,
					primaryKey: false,
					required: true,
					system: false,
					type: 'text'
				},
				{
					help: '',
					hidden: false,
					id: 'number3914473387',
					max: null,
					min: 0,
					name: 'exchange_rate',
					onlyInt: false,
					presentable: false,
					required: true,
					system: false,
					type: 'number'
				},
				{
					help: '',
					hidden: false,
					id: 'number280551384',
					max: null,
					min: 1,
					name: 'amount_group_cents',
					onlyInt: false,
					presentable: false,
					required: true,
					system: false,
					type: 'number'
				},
				{
					cascadeDelete: false,
					collectionId: '_pb_users_auth_',
					help: '',
					hidden: false,
					id: 'relation2335707122',
					maxSelect: 1,
					minSelect: 0,
					name: 'paid_by',
					presentable: false,
					required: true,
					system: false,
					type: 'relation'
				},
				{
					help: '',
					hidden: false,
					id: 'date2862495610',
					max: '',
					min: '',
					name: 'date',
					presentable: false,
					required: true,
					system: false,
					type: 'date'
				},
				{
					help: '',
					hidden: false,
					id: 'select188982912',
					maxSelect: 1,
					name: 'split_mode',
					presentable: false,
					required: true,
					system: false,
					type: 'select',
					values: ['equal', 'custom']
				},
				{
					cascadeDelete: false,
					collectionId: '_pb_users_auth_',
					help: '',
					hidden: false,
					id: 'relation3725765462',
					maxSelect: 1,
					minSelect: 0,
					name: 'created_by',
					presentable: false,
					required: true,
					system: false,
					type: 'relation'
				}
			],
			id: 'pbc_1691921218',
			indexes: [],
			listRule: '@request.auth.id != "" && group.members.id ?= @request.auth.id',
			name: 'expenses',
			system: false,
			type: 'base',
			updateRule:
				'@request.auth.id != "" && (created_by = @request.auth.id || group.owner = @request.auth.id)',
			viewRule: '@request.auth.id != "" && group.members.id ?= @request.auth.id'
		});

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_1691921218');

		return app.delete(collection);
	}
);
