import { PhotoService } from '#lib/server/services/photo.services.ts';
import { json, error } from '@sveltejs/kit';

export async function POST({ request, locals }) {
	if (!locals.user) throw error(401, 'Not signed in');

	const form = await request.formData();
	const file = form.get('file');
	if (!(file instanceof File)) throw error(400, 'Missing file');

	try {
		const result = await PhotoService.create({
			userId: locals.user.id,
			file,
			latitude: Number(form.get('latitude')),
			longitude: Number(form.get('longitude')),
			accuracy: Number(form.get('accuracy')),
			address: (form.get('address') as string) || null,
			capturedAt: new Date(String(form.get('capturedAt')))
		});
		return json(result, { status: 201 });
	} catch (e) {
		throw error(400, e instanceof Error ? e.message : 'Upload failed');
	}
}
