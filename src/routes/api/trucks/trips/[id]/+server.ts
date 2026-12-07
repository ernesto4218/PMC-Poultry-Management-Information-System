import { json } from '@sveltejs/kit';
import { TruckService } from '#lib/server/services/trucks.services.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	try {
		const trips = await TruckService.getTruckTrips(params.id);
		return json({ trips });
	} catch (err: any) {
		return json({ error: err?.message ?? 'Failed to load trips' }, { status: 500 });
	}
};
