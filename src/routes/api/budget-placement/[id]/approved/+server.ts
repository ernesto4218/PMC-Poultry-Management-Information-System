import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	BudgetPlacementService,
	BudgetPlacementError
} from '#lib/server/services/budget-placement.services.ts';
import { assertBudgetPlacementSnapshot } from '#lib/types/budget-placement.ts';

const STATUS_BY_CODE = {
	not_found: 404,
	conflict: 409,
	validation: 400
} as const;

export const POST: RequestHandler = async ({ params, request, locals }) => {
	const user = locals.user;
	if (!user) throw error(401, 'Unauthorized');

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	try {
		assertBudgetPlacementSnapshot(body);
	} catch (e: any) {
		throw error(400, e.message);
	}

	if (body.batchId !== params.id) {
		throw error(400, 'batchId does not match URL');
	}

	try {
		const result = await BudgetPlacementService.approve(params.id, body, user.id);
		return json({ ok: true, ...result });
	} catch (e) {
		if (e instanceof BudgetPlacementError) {
			throw error(STATUS_BY_CODE[e.code], e.message);
		}
		throw e;
	}
};
