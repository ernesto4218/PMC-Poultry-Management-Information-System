import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { FarmStockService } from '#lib/server/services/farm-stock.services.ts';

export const PUT: RequestHandler = async ({ request }) => {
	try {
		const { farmId, feedProductId, minStock } = await request.json();
		if (!farmId || !feedProductId) {
			return json({ error: 'farmId and feedProductId are required.' }, { status: 400 });
		}
		await FarmStockService.updateThreshold(farmId, feedProductId, Number(minStock));
		return json({ ok: true });
	} catch (err: any) {
		return json({ error: err.message ?? 'Failed to update threshold.' }, { status: 400 });
	}
};
