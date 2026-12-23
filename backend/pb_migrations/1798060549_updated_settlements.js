/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_4149088774');

		// add field
		collection.fields.addAt(
			7,
			new Field({
				cascadeDelete: false,
				collectionId: 'pbc_1691921218',
				help: '',
				hidden: false,
				id: 'relation758812070',
				maxSelect: 1,
				minSelect: 0,
				name: 'expense',
				presentable: false,
				required: false,
				system: false,
				type: 'relation'
			})
		);

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_4149088774');

		// remove field
		collection.fields.removeById('relation758812070');

		return app.save(collection);
	}
);
