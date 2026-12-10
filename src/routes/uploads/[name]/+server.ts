// src/routes/uploads/[name]/+server.ts
import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db/index.ts';
import { photo } from '#lib/server/db/schema.ts';
import { and, eq } from 'drizzle-orm';
import { UPLOAD_DIR } from '$app/env/private';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const TYPES: Record<string, string> = {
	'.jpg': 'image/jpeg',
	'.png': 'image/png',
	'.webp': 'image/webp'
};

// uuid + extension only. "<uuid>.original.jpg" never matches, so originals are never served.
const SAFE_NAME = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export async function GET({ params, locals }) {
	if (!locals.user) throw error(401, 'Not signed in');

	const name = params.name;
	if (!SAFE_NAME.test(name)) throw error(404, 'Not found');

	const [row] = await db
		.select({ id: photo.id })
		.from(photo)
		.where(and(eq(photo.fileName, name), eq(photo.userId, locals.user.id)))
		.limit(1);
	if (!row) throw error(404, 'Not found');

	const buf = await readFile(path.join(path.resolve(UPLOAD_DIR), name)).catch(() => null);
	if (!buf) throw error(404, 'Not found');

	return new Response(new Uint8Array(buf), {
		headers: {
			'Content-Type': TYPES[path.extname(name)],
			'Cache-Control': 'private, max-age=31536000, immutable',
			'X-Content-Type-Options': 'nosniff'
		}
	});
}
