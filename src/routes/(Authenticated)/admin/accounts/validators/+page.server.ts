import { ValidatorService } from '#lib/server/services/validators.services.ts';
import { auth } from '#lib/server/auth.ts';
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { Farm, ValidatorAccount } from '#lib/types/farms.ts';

export const load: PageServerLoad = async ({ request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session || (session.user.role ?? '').toLowerCase() !== 'admin') {
		throw redirect(303, '/');
	}

	try {
		const [validators, farms] = await Promise.all([
			ValidatorService.getValidators(),
			ValidatorService.getAllFarms()
		]);
		return { validators, farms, currentUserId: session.user.id };
	} catch (err) {
		console.error('Failed to load validators:', err);
		return {
			validators: [] as ValidatorAccount[],
			farms: [] as Farm[],
			currentUserId: session.user.id
		};
	}
};
