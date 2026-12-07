import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { FarmStockService } from '#lib/server/services/farm-stock.services.ts';

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		await FarmStockService.recordMovement(body);
		return json({ ok: true });
	} catch (err: any) {
		return json({ error: err.message ?? 'Failed to record movement.' }, { status: 400 });
	}
};
