import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	BudgetPlacementService,
	BudgetPlacementError
} from '#lib/server/services/budget-placement.services.ts';

export const load: PageServerLoad = async () => {
	try {
		const placements = await BudgetPlacementService.list({ limit: 500 });
		return { placements };
	} catch (err) {
		console.error('Failed to load placements:', err);
		return { placements: [] };
	}
};

export const actions: Actions = {
	void: async ({ request, locals }) => {
		const user = locals.user;
		if (!user) throw error(401, 'Unauthorized');

		const form = await request.formData();
		const id = String(form.get('id') ?? '');
		const reason = String(form.get('reason') ?? '').trim();

		if (!id) return fail(400, { message: 'Missing placement id' });

		try {
			await BudgetPlacementService.void(id, user.id, reason || null);
			return { success: true, id };
		} catch (err) {
			if (err instanceof BudgetPlacementError) {
				return fail(err.code === 'not_found' ? 404 : 400, { message: err.message });
			}
			console.error('Void failed:', err);
			return fail(500, { message: 'Failed to void placement' });
		}
	}
};
