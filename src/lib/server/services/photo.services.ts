import { db } from '#lib/server/db/index.ts';
import { photo } from '#lib/server/db/schema.ts';
import { eq, and, desc } from 'drizzle-orm';
import { UPLOAD_DIR } from '$app/env/private';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';

const MAX_SIZE = 20 * 1024 * 1024;
const EXT: Record<string, string> = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/webp': '.webp'
};

export type PhotoInput = {
	userId: string;
	file: File;
	latitude: number;
	longitude: number;
	accuracy: number;
	address: string | null;
	capturedAt: Date;
};

export class PhotoService {
	static async create(input: PhotoInput) {
		const { file } = input;
		const ext = EXT[file.type];
		if (!ext) throw new Error('Only JPEG, PNG or WebP images are allowed.');
		if (file.size === 0 || file.size > MAX_SIZE) throw new Error('Photo must be under 20 MB.');
		if (!Number.isFinite(input.latitude) || Math.abs(input.latitude) > 90)
			throw new Error('Invalid latitude.');
		if (!Number.isFinite(input.longitude) || Math.abs(input.longitude) > 180)
			throw new Error('Invalid longitude.');

		const id = crypto.randomUUID();
		const fileName = id + ext;
		const dir = path.resolve(UPLOAD_DIR);
		await mkdir(dir, { recursive: true });
		await writeFile(path.join(dir, fileName), Buffer.from(await file.arrayBuffer()));

		try {
			await db.insert(photo).values({
				id,
				userId: input.userId,
				fileName,
				originalName: file.name.slice(0, 255),
				mimeType: file.type,
				size: file.size,
				latitude: input.latitude,
				longitude: input.longitude,
				accuracy: input.accuracy,
				address: input.address?.slice(0, 500) ?? null,
				capturedAt: input.capturedAt
			});
		} catch (err) {
			await unlink(path.join(dir, fileName)).catch(() => {}); // no orphan files
			throw err;
		}
		return { id, fileName, url: `/uploads/${fileName}` };
	}

	static async listForUser(userId: string) {
		return db.select().from(photo).where(eq(photo.userId, userId)).orderBy(desc(photo.capturedAt));
	}

	static async delete(id: string, userId: string) {
		const [row] = await db
			.select()
			.from(photo)
			.where(and(eq(photo.id, id), eq(photo.userId, userId)))
			.limit(1);
		if (!row) throw new Error('Photo not found.');
		await db.delete(photo).where(eq(photo.id, id));
		await unlink(path.join(path.resolve(UPLOAD_DIR), row.fileName)).catch(() => {});
	}
}
