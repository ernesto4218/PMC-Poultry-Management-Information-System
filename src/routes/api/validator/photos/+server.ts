import { PhotoService } from '#lib/server/services/photo.services.ts';
import { scanDocument, type ScanMode } from '#lib/server/scanner/document-scanner.ts';
import { extractGrowOutChecklist } from '#lib/server/services/openai.service.ts';
import { json, error } from '@sveltejs/kit';
import { ChecklistDraftService } from '#lib/server/services/checklist-draft.service.ts';
import type { ChecklistExtractionResult } from '#lib/types/checklist.ts';

export async function POST({ request, locals, url }) {
	if (!locals.user) throw error(401, 'Not signed in');

	const form = await request.formData();
	const file = form.get('file');
	if (!(file instanceof File)) throw error(400, 'Missing file');

	const mode: ScanMode = form.get('mode') === 'bw' ? 'bw' : 'color';

	// Optional: client can opt out of AI analysis (?analyze=false) to save cost
	const shouldAnalyze = url.searchParams.get('analyze') !== 'false';

	// ── 1. Scan the uploaded photo ───────────────────────────────────────────
	let scannedFile: File;
	let scannedBuffer: Buffer;
	let detected = false;
	let draftId: string | null = null;

	try {
		const scan = await scanDocument(Buffer.from(await file.arrayBuffer()), { mode });
		detected = scan.detected;
		scannedBuffer = scan.buffer;
		scannedFile = new File([new Uint8Array(scan.buffer)], `scan_${Date.now()}.jpg`, {
			type: 'image/jpeg'
		});
	} catch (e) {
		console.error('Scan failed:', e);
		throw error(422, 'Could not process the document. Try retaking the photo.');
	}

	// ── 2. Forward the scanned image to ChatGPT ──────────────────────────────
	let extraction: ChecklistExtractionResult | null = null;

	if (shouldAnalyze) {
		try {
			extraction = await extractGrowOutChecklist(scannedBuffer, 'image/jpeg');
		} catch (e) {
			console.error('OpenAI extraction failed:', e);
			throw error(502, 'ChatGPT could not process the document.');
		}

		if (extraction.status === 'error') {
			console.error('Checklist extraction rejected:', JSON.stringify(extraction, null, 2));
			const code = extraction.errors?.[0]?.issue ?? 'EXTRACTION_FAILED';

			if (code === 'WRONG_FORM') {
				throw error(422, 'Uploaded image is not a GROW OUT CHECKLIST form.');
			}

			// Downgrade non-WRONG_FORM extraction errors so the user can still review/enter manually
			extraction = {
				status: 'partial_success',
				data: extraction.data ?? null,
				errors:
					extraction.errors.length > 0
						? extraction.errors
						: [
								{
									field: 'form',
									issue: 'Could not read handwriting automatically; review manually.'
								}
							]
			};
		}
	}

	// ── 3. Persist the scanned photo ─────────────────────────────────────────
	try {
		const result = await PhotoService.create({
			userId: locals.user.id,
			file: scannedFile,
			originalFile: file,
			latitude: Number(form.get('latitude')),
			longitude: Number(form.get('longitude')),
			accuracy: Number(form.get('accuracy')),
			address: (form.get('address') as string) || null,
			capturedAt: new Date(String(form.get('capturedAt')))
		});

		console.log('Result ', result);
		console.log('detected ', detected);
		console.log('extraction ', JSON.stringify(extraction, null, 1));

		if (extraction) {
			const draft = await ChecklistDraftService.createFromExtraction(
				result.id,
				locals.user.id,
				extraction
			);
			draftId = draft.id;
		}

		return json(
			{
				...result,
				detected,
				extraction,
				draftId
			},
			{ status: 201 }
		);
	} catch (e) {
		console.error('Step 3 failed:', e);
		console.error('Step 3 failed (PhotoService / ChecklistDraftService):', e);
		throw error(400, e instanceof Error ? e.message : 'Upload failed');
	}
}
