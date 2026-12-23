/// <reference path="../pb_data/types.d.ts" />
migrate(
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_1897649662');

		// update collection data
		unmarshal(
			{
				createRule:
					'@request.auth.id != "" && (expense.created_by = @request.auth.id || expense.group.owner = @request.auth.id) && expense.group.members.id ?= @request.body.user'
			},
			collection
		);

		return app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('pbc_1897649662');

		// update collection data
		unmarshal(
			{
				createRule: '@request.auth.id != "" && expense.group.members.id ?= @request.auth.id'
			},
			collection
		);

		return app.save(collection);
	}
);
