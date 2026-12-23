/// <reference path="../pb_data/types.d.ts" />

// POST /api/ardoise/join { code }
// Adds the authenticated user to the group matching the invite code.
routerAdd(
	'POST',
	'/api/ardoise/join',
	(e) => {
		const auth = e.auth;
		const body = e.requestInfo().body;
		const code = String(body.code || '')
			.trim()
			.toUpperCase();
		if (!code) throw new BadRequestError("Code d'invitation manquant");

		const group = e.app.findFirstRecordByFilter('groups', 'invite_code = {:code}', { code });
		if (!group) throw new NotFoundError("Code d'invitation invalide");

		const members = group.get('members') || [];
		if (!members.includes(auth.id)) {
			group.set('members', [...members, auth.id]);
			e.app.save(group);
		}

		return e.json(200, { id: group.id, name: group.getString('name') });
	},
	$apis.requireAuth('users')
);
