import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { BudgetPlacementService } from '#lib/server/services/budget-placement.services.ts';

export const GET: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const placement = await BudgetPlacementService.getByBatchId(params.id);
	if (!placement) throw error(404, 'Budget placement not found');
	if (placement.status !== 'approved') throw error(409, 'Not approved yet');

	return json({
		id: placement.id,
		documentId: placement.documentId,
		approvedAt: placement.approvedAt?.toISOString() ?? null,
		approvedBy: placement.approvedBy,
		snapshot: placement.snapshot
	});
};
