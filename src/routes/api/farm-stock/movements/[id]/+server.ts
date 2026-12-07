import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { FarmStockService } from '#lib/server/services/farm-stock.services.ts';

export const DELETE: RequestHandler = async ({ params }) => {
	try {
		await FarmStockService.deleteMovement(params.id);
		return json({ ok: true });
	} catch (err: any) {
		return json({ error: err.message ?? 'Failed to delete movement.' }, { status: 400 });
	}
};
