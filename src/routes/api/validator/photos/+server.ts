import { PhotoService } from '#lib/server/services/photo.services.ts';
import { scanDocument, type ScanMode } from '#lib/server/scanner/document-scanner.ts';
import { extractGrowOutChecklist } from '#lib/server/services/openai.service.ts';
import { json, error } from '@sveltejs/kit';
import { ChecklistDraftService } from '#lib/server/services/checklist-draft.service.ts';
import type { ChecklistExtractionResult } from '#lib/types/checklist.ts';
import { USE_LOCAL_TEST_PHOTO, LOCAL_TEST_PHOTO } from '$app/env/private';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

const USE_LOCAL = USE_LOCAL_TEST_PHOTO === 'true';
const LOCAL_PHOTO_PATH = LOCAL_TEST_PHOTO ? resolve(process.cwd(), LOCAL_TEST_PHOTO) : null;

async function getInputFile(form: FormData): Promise<File> {
	// ── Test mode: read a file off disk ────────────────────────────────────
	if (USE_LOCAL) {
		if (!LOCAL_PHOTO_PATH)
			throw error(500, 'USE_LOCAL_TEST_PHOTO is on but LOCAL_TEST_PHOTO is unset.');
		let buf: Buffer;
		try {
			buf = await readFile(LOCAL_PHOTO_PATH);
		} catch (e) {
			console.error('Local test photo read failed:', e);
			throw error(500, 'Local test photo not found.');
		}
		return new File([new Uint8Array(buf)], basename(LOCAL_PHOTO_PATH), { type: 'image/jpeg' });
	}

	// ── Normal mode: use the uploaded file ─────────────────────────────────
	const file = form.get('file');
	if (!(file instanceof File)) throw error(400, 'Missing file');
	return file;
}

export async function POST({ request, locals, url }) {
	if (!locals.user) throw error(401, 'Not signed in');

	const form = await request.formData();
	const file = await getInputFile(form);
	const fileBuffer = Buffer.from(await file.arrayBuffer());

	const mode: ScanMode = form.get('mode') === 'bw' ? 'bw' : 'color';
	const shouldAnalyze = url.searchParams.get('analyze') !== 'false';

	// ── 1. Scan ─────────────────────────────────────────────────────────────
	let scannedFile: File;
	let scannedBuffer: Buffer;
	let detected = false;
	let draftId: string | null = null;

	try {
		const scan = await scanDocument(fileBuffer, { mode });
		detected = scan.detected;
		scannedBuffer = scan.buffer;
		scannedFile = new File([new Uint8Array(scan.buffer)], `scan_${Date.now()}.jpg`, {
			type: 'image/jpeg'
		});
	} catch (e) {
		console.error('Scan failed:', e);
		throw error(422, 'Could not process the document. Try retaking the photo.');
	}

	// ── 2. AI extraction ────────────────────────────────────────────────────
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

	// ── 3. Persist ──────────────────────────────────────────────────────────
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

		if (extraction) {
			const draft = await ChecklistDraftService.createFromExtraction(
				result.id,
				locals.user.id,
				extraction
			);
			draftId = draft.id;
		}

		return json({ ...result, detected, extraction, draftId }, { status: 201 });
	} catch (e) {
		console.error('Step 3 failed (PhotoService / ChecklistDraftService):', e);
		throw error(400, e instanceof Error ? e.message : 'Upload failed');
	}
}
