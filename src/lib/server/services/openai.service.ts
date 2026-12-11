import { GROW_OUT_CHECKLIST_PROMPT } from '#lib/types/growoutchecklistmap.ts';
import { error } from '@sveltejs/kit';
import { OPENAI_API_KEY } from '$app/env/private';
import type { ChecklistExtractionResult } from '#lib/types/checklist.ts';
import { FarmService } from './farm.services';

export async function extractGrowOutChecklist(
	imageBuffer: Buffer,
	mimeType: string = 'image/jpeg'
): Promise<ChecklistExtractionResult> {
	const apiKey = OPENAI_API_KEY;
	if (!apiKey) throw error(500, 'OPENAI_API_KEY is not configured');

	const dataUrl = `data:${mimeType};base64,${imageBuffer.toString('base64')}`;
	const farmnames = await FarmService.getAllFarmNames();

	const response = await fetch('https://api.openai.com/v1/chat/completions', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${apiKey}`
		},
		body: JSON.stringify({
			model: 'gpt-4o',
			temperature: 0,
			response_format: { type: 'json_object' },
			max_tokens: 4096,
			messages: [
				{
					role: 'system',
					content:
						GROW_OUT_CHECKLIST_PROMPT + ' Use this as farm reference for farm names: ' + farmnames
				},
				{
					role: 'user',
					content: [
						{
							type: 'text',
							text: 'Extract the handwritten data from this GROW OUT CHECKLIST image and return JSON.'
						},
						{
							type: 'image_url',
							image_url: { url: dataUrl, detail: 'high' }
						}
					]
				}
			]
		})
	});

	if (!response.ok) {
		const errBody = await response.text();
		console.error('OpenAI API error:', errBody);
		throw error(502, 'ChatGPT processing failed');
	}

	const payload = await response.json();
	const choice = payload.choices?.[0];

	// Guard against truncation — a cut-off JSON response breaks parsing
	if (choice?.finish_reason === 'length') {
		console.error('OpenAI response truncated — increase max_tokens', {
			usage: payload.usage
		});
		throw error(502, 'ChatGPT response was truncated');
	}

	const raw = choice?.message?.content;
	if (typeof raw !== 'string') throw error(502, 'Unexpected response from OpenAI');

	let parsed: ChecklistExtractionResult;
	try {
		parsed = JSON.parse(raw);
	} catch (e) {
		console.error('Failed to parse OpenAI JSON:', raw);
		throw error(502, 'ChatGPT returned malformed JSON');
	}

	return {
		status: parsed.status ?? 'error',
		data: parsed.data ?? null,
		errors: Array.isArray(parsed.errors) ? parsed.errors : []
	};
}
