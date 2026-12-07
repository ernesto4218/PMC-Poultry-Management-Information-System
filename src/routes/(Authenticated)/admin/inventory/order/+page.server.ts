import { DriverService } from '#lib/server/services/drivers.services.ts';
import { FeedOrderService, FeedOrderError } from '#lib/server/services/feedOrders.services.ts';
import { FeedSupplierService } from '#lib/server/services/feedSuppliers.services.ts';
import { TruckerService } from '#lib/server/services/truckers.services.ts';
import { TruckService } from '#lib/server/services/trucks.services.ts';
import { fail } from '@sveltejs/kit';

export const load = async () => {
	const [suppliers, orders, truckers, trucksRaw, drivers] = await Promise.all([
		FeedSupplierService.getSuppliersWithProducts(),
		FeedOrderService.listOrders(),
		TruckerService.list(),
		TruckService.getAllTrucks(),
		DriverService.getAllDrivers()
	]);

	const driverNameById = new Map(drivers.map((d) => [d.id, d.name]));

	// Trim to just what the order form needs.
	const trucks = trucksRaw.map((t) => ({
		id: t.id,
		plateNumber: t.plateNumber,
		trucker: t.trucker ?? '',
		status: t.status as 'Active' | 'Maintenance' | 'Inactive',
		driverName: t.driverId ? (driverNameById.get(t.driverId) ?? null) : null
	}));

	return {
		suppliers,
		orders,
		truckers: truckers.map((t) => ({ id: t.id, name: t.name })),
		trucks
	};
};

export const actions = {
	createOrders: async ({ request, locals }) => {
		const form = await request.formData();
		const raw = form.get('rows');
		if (typeof raw !== 'string') {
			return fail(400, { message: 'Missing order payload.' });
		}

		let rows: any[];
		try {
			rows = JSON.parse(raw);
		} catch {
			return fail(400, { message: 'Invalid order payload.' });
		}

		try {
			const created = await FeedOrderService.createOrders(rows, {
				createdBy: locals.user?.name ?? null
			});
			return { success: true, count: created.length, orders: created };
		} catch (err) {
			if (err instanceof FeedOrderError) {
				return fail(400, { message: err.message, field: err.field });
			}
			console.error('[createOrders]', err);
			return fail(500, { message: 'Could not save orders. Please try again.' });
		}
	},

	updateOrder: async ({ request, locals }) => {
		const form = await request.formData();
		const id = form.get('id');
		const raw = form.get('row');
		if (typeof id !== 'string' || typeof raw !== 'string') {
			return fail(400, { message: 'Missing order payload.' });
		}

		let row: any;
		try {
			row = JSON.parse(raw);
		} catch {
			return fail(400, { message: 'Invalid order payload.' });
		}

		try {
			await FeedOrderService.updateOrder(id, row, { updatedBy: locals.user?.name ?? null });
			return { success: true };
		} catch (err) {
			if (err instanceof FeedOrderError) {
				return fail(400, { message: err.message, field: err.field });
			}
			console.error('[updateOrder]', err);
			return fail(500, { message: 'Could not update the order. Please try again.' });
		}
	},

	// Bulk edit: the client sends [{ id, row }] where each row is the order's current
	// values merged with only the fields the user ticked "Change" on. Each row goes
	// through the same updateOrder() as a single edit, so validation + history logging apply.
	bulkUpdateOrders: async ({ request, locals }) => {
		const form = await request.formData();
		const raw = form.get('rows');
		if (typeof raw !== 'string') {
			return fail(400, { message: 'Missing order payload.' });
		}

		let rows: { id: string; row: any }[];
		try {
			rows = JSON.parse(raw);
		} catch {
			return fail(400, { message: 'Invalid order payload.' });
		}
		if (!Array.isArray(rows) || rows.length === 0 || rows.length > 200) {
			return fail(400, { message: 'Select between 1 and 200 orders.' });
		}

		const updatedBy = locals.user?.name ?? null;
		const failed: { id: string; message: string }[] = [];
		let updated = 0;

		for (const { id, row } of rows) {
			if (typeof id !== 'string' || !row) {
				failed.push({ id: String(id), message: 'Invalid order payload.' });
				continue;
			}
			try {
				await FeedOrderService.updateOrder(id, row, { updatedBy });
				updated++;
			} catch (err) {
				if (err instanceof FeedOrderError) {
					failed.push({ id, message: err.message });
				} else {
					console.error('[bulkUpdateOrders]', id, err);
					failed.push({ id, message: 'Unexpected error.' });
				}
			}
		}

		if (updated === 0) {
			return fail(400, { message: failed[0]?.message ?? 'No orders were updated.', failed });
		}
		return { success: true, updated, failed };
	}
};
