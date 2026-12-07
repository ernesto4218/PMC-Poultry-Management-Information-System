// src/routes/.../budget-placement/+page.server.ts
import type { PageServerLoad } from './$types';
import { ChickBatchService } from '#lib/server/services/chick-batches.services.ts';
import { MedicationMemoryService } from '#lib/server/services/medication-memory.services.ts';
import { BudgetPlacementService } from '#lib/server/services/budget-placement.services.ts';

export const load: PageServerLoad = async () => {
	try {
		const [batches, memory] = await Promise.all([
			ChickBatchService.getAllBatchesByFarm(),
			MedicationMemoryService.getAll()
		]);

		const statuses = await BudgetPlacementService.getStatusesByBatchIds(batches.map((b) => b.id));

		return {
			memory,
			batches: batches.map((b) => ({
				...b,
				budgetPlacement: statuses.get(b.id) ?? null
			}))
		};
	} catch (err) {
		console.error('Failed to load budget placement data:', err);
		return { batches: [], memory: {} };
	}
};
