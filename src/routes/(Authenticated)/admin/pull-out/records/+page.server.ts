import { BudgetReportService } from '#lib/server/services/budget-report.service.ts';
import {
	createDispatch,
	getDispatchedQuantities,
	getWarehouseStockByName,
	listActiveDrivers,
	listActiveTrucks
} from '#lib/server/services/dispatch.service.ts';
import { FeedStockService } from '#lib/server/services/feed-stock.services.ts';
import { fail } from '@sveltejs/kit';
import { buildPullouts } from './build-pullouts.ts';
import { FeedSupplierService } from '#lib/server/services/feedSuppliers.services.ts';
import {
	DispatchConflictError,
	listAvailableTrucks,
	listTruckerNames
} from '#lib/server/services/trucks.services.ts';

export type { PullOutRow } from './types.ts';

export const load = async () => {
	const [reports, dispatched, stockByName, drivers, suppliers, supplierStocks, truckerNames] =
		await Promise.all([
			BudgetReportService.list({ limit: 5000, includeVoid: false }),
			getDispatchedQuantities(),
			getWarehouseStockByName(),
			listActiveDrivers(),
			FeedStockService.getSuppliersLookup(),
			FeedSupplierService.getSuppliersWithProductStocks(),
			listTruckerNames()
		]);

	const documents = await BudgetReportService.getManyByDocumentIds(
		reports.map((r) => r.documentId)
	);

	return {
		pullouts: buildPullouts(reports, documents, dispatched, stockByName),
		trucks: await listAvailableTrucks(),
		drivers,
		suppliers,
		supplierStocks,
		truckerNames
	};
};

export const actions = {
	dispatch: async ({ request, locals }) => {
		const raw = (await request.formData()).get('payload');
		if (typeof raw !== 'string') return fail(400, { error: 'Missing payload' });

		let body: any;
		try {
			body = JSON.parse(raw);
		} catch {
			return fail(400, { error: 'Malformed payload' });
		}

		const items = Array.isArray(body.items) ? body.items : [];
		if (items.length === 0) return fail(400, { error: 'No items to dispatch' });

		const missingStock = items.filter((i: any) => Number(i.loadedQty) > 0 && !i.supplierProductId);
		if (missingStock.length > 0) {
			return fail(400, {
				error: `Select stock to deduct for: ${missingStock.map((i: any) => i.feedName).join(', ')}`
			});
		}

		try {
			const result = await createDispatch({
				truckId: String(body.truckId ?? ''),
				driverId: String(body.driverId ?? ''),
				dispatchDate: String(body.dispatchDate ?? ''),
				notes: String(body.notes ?? ''),
				// Only true when the dispatcher ticked the "dispatch anyway" confirmation.
				allowOverlap: body.allowOverlap === true,
				items
			});

			// @ts-ignore – optional session user
			return { success: true, ...result, createdBy: locals?.user?.id ?? null };
		} catch (err) {
			// The truck or driver is still on an unfinished trip: send the details back
			// so the form can ask the dispatcher to confirm.

			if (err instanceof DispatchConflictError) {
				//@ts-ignore
				return fail(409, { error: err.message, conflicts: err.conflicts });
			}
			return fail(400, { error: (err as Error).message });
		}
	}
};
