// src/routes/api/particulars-memory/[id]/+server.ts
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ParticularsMemoryService } from '#lib/server/services/particulars-memories.services.ts';
import { computeFeedsSummary } from '#lib/server/budget/feed_summary_compute.ts';
import { computeParticularsSummary } from '#lib/server/budget/particulars_summary_compute.ts';

export const GET: RequestHandler = async ({ params, url }) => {
	const farmCode = url.searchParams.get('code') ?? '';
	const farmId = url.searchParams.get('farmId') ?? farmCode;
	const volume = Number(url.searchParams.get('volume') ?? 0);
	const type = url.searchParams.get('type') ?? ''; // ← NEW

	const context = { farmId, farmCode, volume: String(volume) };

	const resolvedMemory = await ParticularsMemoryService.resolveMemory(params.id, context);
	if (!resolvedMemory) throw error(404, 'Particulars memory not found');

	const feeds = computeFeedsSummary(resolvedMemory);
	const particulars = computeParticularsSummary({
		memory: resolvedMemory,
		volume,
		type,
		feeds
	});

	console.log(
		'Per Bird:',
		particulars.blocks.map((block) => ({
			type: block.key,
			label: block.perBirdLabel,
			...block.perBird
		}))
	);
	return json({ ...resolvedMemory, particulars });
};
