import { db } from '#lib/server/db/index.ts';
import { photo } from '#lib/server/db/schema.ts';
import { eq, and, desc } from 'drizzle-orm';
import { UPLOAD_DIR } from '$app/env/private';
import { mkdir, writeFile, unlink, readFile } from 'node:fs/promises';
import path from 'node:path';

const MAX_SIZE = 20 * 1024 * 1024;
const EXT: Record<string, string> = {
	'image/jpeg': '.jpg',
	'image/png': '.png',
	'image/webp': '.webp'
};

export type PhotoInput = {
	userId: string;
	file: File; // the scanned document (what users see)
	originalFile?: File; // raw camera photo, kept as proof
	latitude: number;
	longitude: number;
	accuracy: number;
	address: string | null;
	capturedAt: Date;
};

export class PhotoService {
	static async create(input: PhotoInput) {
		const { file, originalFile } = input;
		const ext = EXT[file.type];
		if (!ext) throw new Error('Only JPEG, PNG or WebP images are allowed.');
		if (file.size === 0 || file.size > MAX_SIZE) throw new Error('Photo must be under 20 MB.');

		const origExt = originalFile ? EXT[originalFile.type] : undefined;
		if (originalFile && !origExt) throw new Error('Only JPEG, PNG or WebP images are allowed.');
		if (originalFile && (originalFile.size === 0 || originalFile.size > MAX_SIZE))
			throw new Error('Photo must be under 20 MB.');

		if (!Number.isFinite(input.latitude) || Math.abs(input.latitude) > 90)
			throw new Error('Invalid latitude.');
		if (!Number.isFinite(input.longitude) || Math.abs(input.longitude) > 180)
			throw new Error('Invalid longitude.');

		const id = crypto.randomUUID();
		const fileName = id + ext;
		const originalFileName = originalFile ? `${id}.original${origExt}` : null;

		const dir = path.resolve(UPLOAD_DIR);
		await mkdir(dir, { recursive: true });
		await writeFile(path.join(dir, fileName), Buffer.from(await file.arrayBuffer()));
		if (originalFile && originalFileName) {
			await writeFile(
				path.join(dir, originalFileName),
				Buffer.from(await originalFile.arrayBuffer())
			);
		}

		try {
			await db.insert(photo).values({
				id,
				userId: input.userId,
				fileName,
				originalFileName,
				originalName: (originalFile ?? file).name.slice(0, 255),
				mimeType: file.type,
				size: file.size,
				latitude: input.latitude,
				longitude: input.longitude,
				accuracy: input.accuracy,
				address: input.address?.slice(0, 500) ?? null,
				capturedAt: input.capturedAt
			});
		} catch (err) {
			await unlink(path.join(dir, fileName)).catch(() => {});
			if (originalFileName) await unlink(path.join(dir, originalFileName)).catch(() => {});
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
		const dir = path.resolve(UPLOAD_DIR);
		await unlink(path.join(dir, row.fileName)).catch(() => {});
		if (row.originalFileName) await unlink(path.join(dir, row.originalFileName)).catch(() => {});
	}

	static async findById(id: string) {
		const [row] = await db.select().from(photo).where(eq(photo.id, id)).limit(1);
		return row ?? null;
	}

	/** Read the scan file bytes from disk for the given photo row. */
	static async readBuffer(row: typeof photo.$inferSelect): Promise<Buffer> {
		const dir = path.resolve(UPLOAD_DIR);
		return readFile(path.join(dir, row.fileName));
	}

	static async findByIdForUser(id: string, userId: string) {
		const [row] = await db
			.select()
			.from(photo)
			.where(and(eq(photo.id, id), eq(photo.userId, userId)))
			.limit(1);
		return row ?? null;
	}
}
