/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_1691921218');

		// add field
		collection.fields.addAt(
			11,
			new Field({
				autogeneratePattern: '',
				help: '',
				hidden: false,
				id: 'text4035386027',
				max: 80,
				min: 0,
				name: 'gift_for',
				pattern: '',
				presentable: false,
				primaryKey: false,
				required: false,
				system: false,
				type: 'text'
			})
		);

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_1691921218');

		// remove field
		collection.fields.removeById('text4035386027');

		return app.save(collection);
	}
);
