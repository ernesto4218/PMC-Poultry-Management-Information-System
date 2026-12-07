import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { BudgetReportService } from '#lib/server/services/budget-report.service.ts';

import {
	getDispatchedQuantities,
	getWarehouseStockByName
} from '#lib/server/services/dispatch.service.ts';
import { FeedSupplierService } from '#lib/server/services/feedSuppliers.services.ts';
import {
	PlanError,
	cancelPlan,
	getPendingOrdered,
	getPlanForEdit,
	listOpenPlans,
	listTrackedPlans,
	markReceived,
	savePlan,
	savePlanDetails,
	type OrderPayload
} from '#lib/server/services/order-plan.service.ts';
import { TruckService } from '#lib/server/services/trucks.services.ts';
import { buildPullouts } from '../order/build-pullouts';
import { buildOrderForecast } from '../order/build-order-forecast';

type FeedType = 'Booster' | 'Starter' | 'Grower' | 'Other';
const FEED_ORDER: FeedType[] = ['Booster', 'Starter', 'Grower', 'Other'];

function feedTypeOf(name: string): FeedType {
	const n = name.toUpperCase();
	if (n.includes('BOOSTER')) return 'Booster';
	if (n.includes('STARTER')) return 'Starter';
	if (n.includes('GROWER')) return 'Grower';
	return 'Other';
}

function toNumber(v: unknown): number {
	if (typeof v === 'number') return v;
	if (v && typeof v === 'object') {
		const o = v as Record<string, unknown>;
		return Number(o.qty ?? o.stock ?? o.quantity ?? o.onHand ?? 0) || 0;
	}
	return Number(v) || 0;
}

function warehouseByFeedType(stockByName: unknown): Record<string, number> {
	const out: Record<string, number> = {};
	const entries: [unknown, unknown][] =
		stockByName instanceof Map
			? [...stockByName.entries()]
			: Object.entries((stockByName ?? {}) as Record<string, unknown>);

	for (const [name, value] of entries) {
		const type = feedTypeOf(String(name));
		out[type] = (out[type] ?? 0) + toNumber(value);
	}
	return out;
}

// Shared by load and save so both see the same schedule rows.
async function getSchedules() {
	const reports = await BudgetReportService.list({ limit: 5000, includeVoid: false });
	const documents = await BudgetReportService.getManyByDocumentIds(
		reports.map((r) => r.documentId)
	);
	const dispatched = await getDispatchedQuantities();
	return buildPullouts(reports, documents, dispatched);
}

function getAvailableTrucks(
	allTrucks: Awaited<ReturnType<typeof TruckService.getAllTrucks>>,
	openPlans: Awaited<ReturnType<typeof listOpenPlans>>,
	editingPlanId?: string | null
) {
	const busyTrucks = new Set(
		openPlans
			.filter((p) => (p.status === 'draft' || p.status === 'approved') && p.id !== editingPlanId)
			.map((p) => p.truck)
	);

	return allTrucks
		.filter((t) => t.status === 'Active' && !busyTrucks.has(t.plateNumber) && !busyTrucks.has(t.id))
		.map((t) => ({
			id: t.plateNumber,
			truckId: t.id,
			trucker: t.trucker?.trim() || 'N/A',
			capacity: t.capacity
		}));
}

export const load: PageServerLoad = async ({ url }) => {
	// ?plan=<id> reopens a saved draft in the form
	const planId = url.searchParams.get('plan');

	const [schedules, stockByName, pending, draft, plans, allTrucks, tracked] = await Promise.all([
		getSchedules(),
		getWarehouseStockByName(),
		getPendingOrdered(undefined, planId ?? undefined),
		planId ? getPlanForEdit(planId) : Promise.resolve(null),
		listOpenPlans(),
		TruckService.getAllTrucks(),
		listTrackedPlans(),
		FeedSupplierService.getSuppliersWithProductStocks()
	]);

	const trucks = getAvailableTrucks(allTrucks, plans, draft?.id);

	const rows = schedules
		.filter((s) => s.status === 'active')
		.map((s) => {
			const ordered = pending.get(s.id) ?? 0;
			return {
				id: s.id,
				farmCode: s.farmCode,
				farmName: s.farmName,
				batchNumber: s.batchNumber,
				feedName: s.feedName,
				feedType: feedTypeOf(s.feedName),
				dueDate: s.dateKey,
				gross: s.remainingQty, // original, never modified
				ordered,
				remaining: Math.max(0, s.remainingQty - ordered) // what the UI and forecast use
			};
		})
		.filter((r) => r.remaining > 0);

	const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
	const warehouseByFeed = warehouseByFeedType(stockByName);
	const maxTruckCapacity = Math.max(1, ...trucks.map((t) => t.capacity));

	// rows already carry the net value, so no remapping is needed
	const forecast = buildOrderForecast(rows, {
		today,
		warehouseByFeed,
		supplierStockByFeed: {},
		maxTruckCapacity
	});

	return {
		today,
		trucks,
		feedOrder: FEED_ORDER,
		rows,
		warehouseByFeed,
		forecast,
		draft,
		plans,
		tracked
	};
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const fd = await request.formData();
		const intent = String(fd.get('intent')) === 'approve' ? 'approve' : 'draft';
		const planId = String(fd.get('planId') ?? '') || null; // set when editing a draft

		let payload: OrderPayload;
		try {
			payload = JSON.parse(String(fd.get('payload')));
		} catch {
			return fail(400, { message: 'Could not read the order. Reload the page and try again.' });
		}

		const [allTrucks, openPlans] = await Promise.all([
			TruckService.getAllTrucks(),
			listOpenPlans()
		]);
		const availableTrucks = getAvailableTrucks(allTrucks, openPlans, planId);
		const matchedTruck = availableTrucks.find(
			(t) => t.id === payload.truck || t.truckId === payload.truck
		);

		if (!matchedTruck) {
			return fail(400, {
				message: `Truck ${payload.truck} is not available for a new order.`
			});
		}

		try {
			const schedules = await getSchedules();
			const result = await savePlan({
				payload,
				schedules,
				intent,
				planId,
				truckCapacity: matchedTruck.capacity,
				userId: (locals as any).user?.id ?? null
			});

			return {
				planId: result.planId,
				message:
					intent === 'approve'
						? `Order approved: ${result.planNumber}, ${result.total} sacks.`
						: `Draft saved: ${result.planNumber}, ${result.total} sacks.`
			};
		} catch (e) {
			if (e instanceof PlanError) return fail(400, { message: e.message });
			console.error('save order failed', e);
			return fail(500, { message: 'Could not save the order.' });
		}
	},

	receive: async ({ request }) => {
		const planId = String((await request.formData()).get('planId') ?? '');
		if (!planId) return fail(400, { message: 'Missing order.' });
		try {
			await markReceived(planId);
			return { message: 'Order marked as received.' };
		} catch (e) {
			if (e instanceof PlanError) return fail(400, { message: e.message });
			throw e;
		}
	},

	cancel: async ({ request }) => {
		const planId = String((await request.formData()).get('planId') ?? '');
		if (!planId) return fail(400, { message: 'Missing order.' });
		try {
			await cancelPlan(planId);
			return { message: 'Order cancelled.' };
		} catch (e) {
			if (e instanceof PlanError) return fail(400, { message: e.message });
			throw e;
		}
	},

	saveDetails: async ({ request }) => {
		const fd = await request.formData();
		const planId = String(fd.get('planId') ?? '');
		if (!planId) return fail(400, { message: 'Missing order.' });

		try {
			await savePlanDetails(planId, {
				billingTrucker: fd.get('billingTrucker') === '1',
				feedsLabor: fd.get('feedsLabor') === '1',
				dateArrival: fd.get('dateArrival'),
				supplierDr: fd.get('supplierDr'),
				dateDrRecv: fd.get('dateDrRecv'),
				dateFrwrdAcctg: fd.get('dateFrwrdAcctg'),
				saleInv: fd.get('saleInv'),
				amount: fd.get('amount'),
				remarks: fd.get('remarks'),
				dueDate: fd.get('dueDate')
			});
			return { message: 'Details saved.' };
		} catch (e) {
			if (e instanceof PlanError) return fail(400, { message: e.message });
			console.error('save details failed', e);
			return fail(500, { message: 'Could not save the details.' });
		}
	}
};
