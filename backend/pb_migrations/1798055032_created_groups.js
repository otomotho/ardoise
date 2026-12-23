/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = new Collection({
			createRule:
				'@request.auth.id != "" && owner = @request.auth.id && members.id ?= @request.auth.id',
			deleteRule: '@request.auth.id != "" && owner = @request.auth.id',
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
					autogeneratePattern: '',
					help: '',
					hidden: false,
					id: 'text1579384326',
					max: 100,
					min: 0,
					name: 'name',
					pattern: '',
					presentable: false,
					primaryKey: false,
					required: true,
					system: false,
					type: 'text'
				},
				{
					cascadeDelete: false,
					collectionId: '_pb_users_auth_',
					help: '',
					hidden: false,
					id: 'relation3479234172',
					maxSelect: 1,
					minSelect: 0,
					name: 'owner',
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
					id: 'relation1168167679',
					maxSelect: 0,
					minSelect: 0,
					name: 'members',
					presentable: false,
					required: true,
					system: false,
					type: 'relation'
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
					autogeneratePattern: '',
					help: '',
					hidden: false,
					id: 'text1864495378',
					max: 12,
					min: 0,
					name: 'invite_code',
					pattern: '',
					presentable: false,
					primaryKey: false,
					required: true,
					system: false,
					type: 'text'
				}
			],
			id: 'pbc_3346940990',
			indexes: ['CREATE UNIQUE INDEX idx_groups_invite_code ON groups (invite_code)'],
			listRule: '@request.auth.id != "" && members.id ?= @request.auth.id',
			name: 'groups',
			system: false,
			type: 'base',
			updateRule: '@request.auth.id != "" && owner = @request.auth.id',
			viewRule: '@request.auth.id != "" && members.id ?= @request.auth.id'
		});

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_3346940990');

		return app.delete(collection);
	}
);
