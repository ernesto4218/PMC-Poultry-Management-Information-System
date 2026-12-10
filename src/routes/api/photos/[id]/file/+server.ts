import { PhotoService } from '#lib/server/services/photo.services.ts';
import { error } from '@sveltejs/kit';

export async function GET({ params, locals }) {
	if (!locals.user) throw error(401, 'Not signed in');

	const photo = await PhotoService.findById(params.id);
	if (!photo || photo.userId !== locals.user.id) throw error(404, 'Not found');

	const buffer = await PhotoService.readBuffer(photo);

	return new Response(new Uint8Array(buffer), {
		headers: {
			'Content-Type': photo.mimeType,
			'Cache-Control': 'private, max-age=3600',
			'Content-Disposition': `inline; filename="${photo.fileName}"`
		}
	});
}
