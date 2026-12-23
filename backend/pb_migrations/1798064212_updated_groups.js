/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_3346940990');

		// add field
		collection.fields.addAt(
			6,
			new Field({
				help: '',
				hidden: false,
				id: 'bool1639016958',
				name: 'archived',
				presentable: false,
				required: false,
				system: false,
				type: 'bool'
			})
		);

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_3346940990');

		// remove field
		collection.fields.removeById('bool1639016958');

		return app.save(collection);
	}
);
