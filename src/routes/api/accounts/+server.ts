import { AccountService } from '#lib/server/services/accounts.services.ts';
import { auth } from '#lib/server/auth.ts';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

async function requireAdmin(event: Parameters<RequestHandler>[0]) {
	const session = await auth.api.getSession({ headers: event.request.headers });
	if (!session || (session.user.role ?? '').toLowerCase() !== 'admin') {
		throw new Response('Forbidden', { status: 403 });
	}
	return session;
}

export const POST: RequestHandler = async (event) => {
	await requireAdmin(event);
	try {
		const body = await event.request.json();
		const account = await AccountService.createAccount({
			first: body.first ?? '',
			middle: body.middle ?? '',
			last: body.last ?? '',
			email: body.email ?? '',
			password: body.password ?? '',
			role: body.role ?? 'User'
		});
		return json({ account });
	} catch (err: any) {
		return json({ error: err?.message ?? 'Failed to create account.' }, { status: 400 });
	}
};

export const PUT: RequestHandler = async (event) => {
	await requireAdmin(event);
	try {
		const body = await event.request.json();
		if (!body.id) return json({ error: 'Missing account id.' }, { status: 400 });

		const account = await AccountService.updateAccount(body.id, {
			first: body.first,
			middle: body.middle,
			last: body.last,
			email: body.email,
			role: body.role
		});
		return json({ account });
	} catch (err: any) {
		return json({ error: err?.message ?? 'Failed to update account.' }, { status: 400 });
	}
};
