/// <reference path="../pb_data/types.d.ts" />

// Un remboursement doit relier deux membres distincts du même groupe.
onRecordCreateRequest((e) => {
	const from = e.record.get('from');
	const to = e.record.get('to');
	if (from === to)
		throw new BadRequestError('Le payeur et le bénéficiaire doivent être différents.');

	const group = e.app.findRecordById('groups', e.record.get('group'));
	const members = group.get('members') || [];
	if (!members.includes(from) || !members.includes(to)) {
		throw new BadRequestError('Le payeur et le bénéficiaire doivent être membres du groupe.');
	}
	e.next();
}, 'settlements');
