import { AccountService } from '#lib/server/services/accounts.services.ts';
import { auth } from '#lib/server/auth.ts';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const DELETE: RequestHandler = async (event) => {
	const session = await auth.api.getSession({ headers: event.request.headers });
	if (!session || (session.user.role ?? '').toLowerCase() !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const id = event.params.id;
	if (!id) return json({ error: 'Missing id.' }, { status: 400 });
	if (id === session.user.id)
		return json({ error: "You can't delete your own account." }, { status: 400 });

	try {
		await AccountService.deleteAccount(id);
		return json({ ok: true });
	} catch (err: any) {
		return json({ error: err?.message ?? 'Failed to delete account.' }, { status: 400 });
	}
};
