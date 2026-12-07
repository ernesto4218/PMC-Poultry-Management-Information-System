// src/routes/api/truckers/ensure/+server.ts
import { TruckerService } from '#lib/server/services/truckers.services.ts';
import { json } from '@sveltejs/kit';

export async function POST({ request }) {
	try {
		const body = await request.json();
		const name = String(body?.name ?? '').trim();
		if (!name) return json({ ok: true });
		await TruckerService.ensure(name);
		return json({ ok: true });
	} catch (err) {
		return json(
			{ ok: false, error: err instanceof Error ? err.message : 'error' },
			{ status: 500 }
		);
	}
}
