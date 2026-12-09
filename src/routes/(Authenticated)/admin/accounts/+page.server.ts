// src/routes/(admin)/accounts/+page.server.ts
import { AccountService } from '#lib/server/services/accounts.services.ts';
import { auth } from '#lib/server/auth.ts';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types'; // ← required
import type { Account } from '#lib/types/accounts.ts';

export const load: PageServerLoad = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session || (session.user.role ?? '').toLowerCase() !== 'admin') {
		throw redirect(303, '/');
	}

	try {
		const accounts = await AccountService.getAllAccounts();
		return { accounts, currentUserId: session.user.id }; // ← these merge into `data`
	} catch (err) {
		console.error('Failed to load accounts:', err);
		return { accounts: [] as Account[], currentUserId: session.user.id };
	}
};
