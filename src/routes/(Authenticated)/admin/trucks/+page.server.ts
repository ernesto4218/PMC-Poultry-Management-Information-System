// src/routes/warehouse/trucks/+page.server.ts (or wherever your page lives)
import { DriverService } from '#lib/server/services/drivers.services.ts';
import { TruckService } from '#lib/server/services/trucks.services.ts';
import { TruckerService } from '#lib/server/services/truckers.services.ts';
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const [trucks, drivers, truckers] = await Promise.all([
			TruckService.getTruckAssignments(),
			DriverService.getAllDrivers(),
			TruckerService.listWithUsage()
		]);
		return { trucks, drivers, truckers };
	} catch (err) {
		console.error('Failed to load trucks:', err);
		return { trucks: [], drivers: [], truckers: [] };
	}
};

export const actions: Actions = {
	createTrucker: async ({ request }) => {
		const form = await request.formData();
		try {
			await TruckerService.create({
				name: String(form.get('name') ?? ''),
				contactPerson: String(form.get('contactPerson') ?? ''),
				phone: String(form.get('phone') ?? ''),
				address: String(form.get('address') ?? ''),
				notes: String(form.get('notes') ?? '')
			});
			return { success: true };
		} catch (err) {
			return fail(400, { message: err instanceof Error ? err.message : 'Could not save trucker.' });
		}
	},

	updateTrucker: async ({ request }) => {
		const form = await request.formData();
		const id = String(form.get('id') ?? '');
		try {
			await TruckerService.update(id, {
				name: String(form.get('name') ?? ''),
				contactPerson: String(form.get('contactPerson') ?? ''),
				phone: String(form.get('phone') ?? ''),
				address: String(form.get('address') ?? ''),
				notes: String(form.get('notes') ?? '')
			});
			return { success: true };
		} catch (err) {
			return fail(400, { message: err instanceof Error ? err.message : 'Could not save trucker.' });
		}
	},

	deleteTrucker: async ({ request }) => {
		const form = await request.formData();
		const id = String(form.get('id') ?? '');
		try {
			await TruckerService.delete(id);
			return { success: true };
		} catch (err) {
			return fail(400, {
				message: err instanceof Error ? err.message : 'Could not delete trucker.'
			});
		}
	}
};
