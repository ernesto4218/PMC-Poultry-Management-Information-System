import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	BudgetPlacementService,
	BudgetPlacementError
} from '#lib/server/services/budget-placement.services.ts';

export const load: PageServerLoad = async ({ params }) => {
	const placement = await BudgetPlacementService.getByDocumentId(params.documentId);
	if (!placement) throw error(404, 'Budget placement not found');

	return {
		placement: {
			id: placement.id,
			documentId: placement.documentId,
			farmId: placement.farmId,
			chickBatchId: placement.chickBatchId,
			farmCode: placement.farmCode,
			farmName: placement.farmName,
			batchNumber: placement.batchNumber,
			dateSet:
				placement.dateSet instanceof Date
					? placement.dateSet.toISOString().slice(0, 10)
					: String(placement.dateSet),
			volume: placement.volume,
			grandTotal: Number(placement.grandTotal ?? 0),
			perBird: Number(placement.perBird ?? 0),
			contentHash: placement.contentHash,
			status: placement.status as 'pending' | 'approved' | 'void',
			approvedAt: placement.approvedAt?.toISOString() ?? null,
			approvedBy: placement.approvedBy,
			voidedAt: placement.voidedAt?.toISOString() ?? null,
			voidReason: placement.voidReason,
			createdAt: placement.createdAt.toISOString(),
			snapshot: placement.snapshot
		}
	};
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
			return fail(500, { message: 'Failed to void placement' });
		}
	}
};
