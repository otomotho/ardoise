/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = new Collection({
			createRule: '@request.auth.id != "" && group.members.id ?= @request.auth.id',
			deleteRule: '@request.auth.id != "" && group.members.id ?= @request.auth.id',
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
					cascadeDelete: false,
					collectionId: '_pb_users_auth_',
					help: '',
					hidden: false,
					id: 'relation3105530224',
					maxSelect: 1,
					minSelect: 0,
					name: 'from',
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
					id: 'relation3616002756',
					maxSelect: 1,
					minSelect: 0,
					name: 'to',
					presentable: false,
					required: true,
					system: false,
					type: 'relation'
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
					autogeneratePattern: '',
					help: '',
					hidden: false,
					id: 'text3485334036',
					max: 200,
					min: 0,
					name: 'note',
					pattern: '',
					presentable: false,
					primaryKey: false,
					required: false,
					system: false,
					type: 'text'
				}
			],
			id: 'pbc_4149088774',
			indexes: [],
			listRule: '@request.auth.id != "" && group.members.id ?= @request.auth.id',
			name: 'settlements',
			system: false,
			type: 'base',
			updateRule: '@request.auth.id != "" && group.members.id ?= @request.auth.id',
			viewRule: '@request.auth.id != "" && group.members.id ?= @request.auth.id'
		});

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_4149088774');

		return app.delete(collection);
	}
);
