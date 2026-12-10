import type { ChecklistData, ChecklistExtractionResult } from '#lib/types/checklist.ts';
import { and, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { checklistDraft } from '../db/schema';
import { db } from '#lib/server/db/index.ts';

export const ChecklistDraftService = {
	async createFromExtraction(
		photoId: string,
		userId: string,
		extraction: ChecklistExtractionResult
	) {
		const id = randomUUID();
		await db.insert(checklistDraft).values({
			id,
			photoId,
			userId,
			status: 'draft',
			extractionStatus: extraction.status,
			data: extraction.data,
			errors: extraction.errors
		});
		return { id };
	},

	async findByPhotoId(photoId: string) {
		const [row] = await db
			.select()
			.from(checklistDraft)
			.where(eq(checklistDraft.photoId, photoId))
			.limit(1);
		return row ?? null;
	},

	async updateData(id: string, userId: string, data: ChecklistData) {
		await db
			.update(checklistDraft)
			.set({ data, updatedAt: new Date() })
			.where(and(eq(checklistDraft.id, id), eq(checklistDraft.userId, userId)));
	}
};
