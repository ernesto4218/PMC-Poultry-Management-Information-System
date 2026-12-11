import { json } from '@sveltejs/kit';
import { auth } from '#lib/server/auth.ts';
import { ValidatorService } from '#lib/server/services/validators.services.ts';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ params, request }) => {
	const session = await auth.api.getSession({ headers: request.headers });
	if (!session || (session.user.role ?? '').toLowerCase() !== 'admin') {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	try {
		const body = (await request.json()) as { farmId?: unknown };
		const farmId = body.farmId;

		if (farmId !== null && typeof farmId !== 'string') {
			return json({ error: 'farmId must be a string or null.' }, { status: 400 });
		}

		await ValidatorService.setValidatorFarm(params.id, farmId);
		return json({ ok: true });
	} catch (err) {
		const message = err instanceof Error ? err.message : 'Failed to update assignment.';
		return json({ error: message }, { status: 400 });
	}
};
