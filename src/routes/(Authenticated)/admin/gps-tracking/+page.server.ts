import { listActiveTrips } from '#lib/server/services/trackingmap.services.ts';

export const load = async () => {
	const trips = await listActiveTrips();
	return { trips };
};
