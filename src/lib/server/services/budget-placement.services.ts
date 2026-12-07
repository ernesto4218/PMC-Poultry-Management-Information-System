// src/lib/server/services/budget-placement.services.ts
import { db } from '#lib/server/db/index.ts';
import { budget_placement, chickBatch, farm } from '#lib/server/db/schema.ts';
import type {
	BudgetPlacementListRow,
	BudgetPlacementSnapshot,
	BudgetPlacementStatusInfo
} from '#lib/types/budget-placement.ts';
import { and, desc, eq, inArray, like, or, sql } from 'drizzle-orm';
import { createHash, randomUUID } from 'node:crypto';

export type BudgetPlacement = typeof budget_placement.$inferSelect;

export class BudgetPlacementError extends Error {
	constructor(
		message: string,
		public readonly code: 'not_found' | 'conflict' | 'validation'
	) {
		super(message);
		this.name = 'BudgetPlacementError';
	}
}

export type ApproveResult = {
	id: string;
	documentId: string;
	approvedAt: string;
	contentHash: string;
	status: 'approved';
	created: boolean;
};

export class BudgetPlacementService {
	/**
	 * Approve a batch's budget.
	 *   no record         → insert (status = 'approved')
	 *   status='pending'  → update in place (same documentId)
	 *   status='void'     → update in place (same documentId)
	 *   status='approved' → conflict
	 */
	static async list({
		status,
		farmId,
		search,
		limit = 500,
		offset = 0
	}: {
		status?: string;
		farmId?: string;
		search?: string;
		limit?: number;
		offset?: number;
	} = {}): Promise<BudgetPlacementListRow[]> {
		const conditions = [];

		if (status && status !== 'all') {
			conditions.push(eq(budget_placement.status, status));
		}
		if (farmId) {
			conditions.push(eq(budget_placement.farmId, farmId));
		}
		if (search) {
			const q = `%${search}%`;
			conditions.push(
				or(
					like(budget_placement.documentId, q),
					like(budget_placement.batchNumber, q),
					like(budget_placement.farmName, q),
					like(budget_placement.farmCode, q)
				)
			);
		}

		const rows = await db
			.select({
				id: budget_placement.id,
				documentId: budget_placement.documentId,
				farmId: budget_placement.farmId,
				chickBatchId: budget_placement.chickBatchId,
				farmCode: budget_placement.farmCode,
				farmName: budget_placement.farmName,
				batchNumber: budget_placement.batchNumber,
				dateSet: budget_placement.dateSet,
				volume: budget_placement.volume,
				grandTotal: budget_placement.grandTotal,
				perBird: budget_placement.perBird,
				status: budget_placement.status,
				approvedAt: budget_placement.approvedAt,
				approvedBy: budget_placement.approvedBy,
				voidedAt: budget_placement.voidedAt,
				voidReason: budget_placement.voidReason,
				createdAt: budget_placement.createdAt
			})
			.from(budget_placement)
			.where(conditions.length ? and(...conditions) : undefined)
			.orderBy(desc(budget_placement.createdAt))
			.limit(limit)
			.offset(offset);

		return rows.map((r) => ({
			...r,
			dateSet: r.dateSet instanceof Date ? r.dateSet.toISOString().slice(0, 10) : String(r.dateSet),
			status: r.status as BudgetPlacementListRow['status'],
			approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
			voidedAt: r.voidedAt ? r.voidedAt.toISOString() : null,
			createdAt: r.createdAt.toISOString()
		}));
	}

	static async getByDocumentId(documentId: string): Promise<BudgetPlacement | null> {
		const [row] = await db
			.select()
			.from(budget_placement)
			.where(eq(budget_placement.documentId, documentId))
			.limit(1);
		return row ?? null;
	}

	static async void(
		id: string,
		userId: string | null,
		reason: string | null = null
	): Promise<void> {
		const [row] = await db
			.select({ id: budget_placement.id, status: budget_placement.status })
			.from(budget_placement)
			.where(eq(budget_placement.id, id))
			.limit(1);

		if (!row) throw new BudgetPlacementError('Budget placement not found.', 'not_found');
		if (row.status === 'void') return;

		await db
			.update(budget_placement)
			.set({
				status: 'void',
				voidedAt: new Date(),
				voidReason: reason,
				updatedAt: new Date()
			})
			.where(eq(budget_placement.id, id));
	}

	static async approve(
		batchId: string,
		snapshot: BudgetPlacementSnapshot,
		userId: string | null
	): Promise<ApproveResult> {
		if (snapshot.batchId !== batchId) {
			throw new BudgetPlacementError('batchId does not match the snapshot.', 'validation');
		}

		// 1. Verify the batch + its farm in one round-trip
		const [row] = await db
			.select({
				batchId: chickBatch.id,
				batchNumber: chickBatch.batchNumber,
				dateSet: chickBatch.dateSet,
				volume: chickBatch.volume,
				farmId: farm.id,
				farmName: farm.name,
				farmCode: farm.code,
				farmType: farm.type
			})
			.from(chickBatch)
			.innerJoin(farm, eq(chickBatch.farmId, farm.id))
			.where(eq(chickBatch.id, batchId))
			.limit(1);

		if (!row) {
			throw new BudgetPlacementError('Chick batch not found.', 'not_found');
		}

		// 2. Integrity hash of exactly what the client submitted
		const contentHash = createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
		const approvedAt = new Date(snapshot.approvedAt);

		// 3. Existing record?
		const [existing] = await db
			.select({
				id: budget_placement.id,
				documentId: budget_placement.documentId,
				status: budget_placement.status
			})
			.from(budget_placement)
			.where(eq(budget_placement.chickBatchId, row.batchId))
			.limit(1);

		if (existing) {
			if (existing.status === 'approved') {
				throw new BudgetPlacementError('Budget placement already approved.', 'conflict');
			}

			await db
				.update(budget_placement)
				.set({
					status: 'approved',
					approvedAt,
					approvedBy: userId,
					grandTotal: snapshot.totals.grand,
					perBird: snapshot.totals.perBirdGrand,
					snapshot,
					contentHash,
					updatedAt: new Date()
				})
				.where(eq(budget_placement.id, existing.id));

			return {
				id: existing.id,
				documentId: existing.documentId,
				approvedAt: snapshot.approvedAt,
				contentHash,
				status: 'approved',
				created: false
			};
		}

		// 4. Fresh insert — retry on documentId collision
		for (let attempt = 0; attempt < 3; attempt++) {
			const id = randomUUID();
			const documentId = await this.generateDocumentId();

			try {
				await db.insert(budget_placement).values({
					id,
					documentId,
					farmId: row.farmId,
					chickBatchId: row.batchId,
					farmCode: row.farmCode,
					farmName: row.farmName,
					batchNumber: row.batchNumber,
					dateSet: row.dateSet,
					volume: row.volume,
					grandTotal: snapshot.totals.grand,
					perBird: snapshot.totals.perBirdGrand,
					contentHash,
					snapshot,
					status: 'approved',
					approvedAt,
					approvedBy: userId,
					createdBy: userId
				});

				return {
					id,
					documentId,
					approvedAt: snapshot.approvedAt,
					contentHash,
					status: 'approved',
					created: true
				};
			} catch (e: any) {
				if (e?.code !== 'ER_DUP_ENTRY') throw e;

				const msg = String(e.message ?? '');
				if (msg.includes('budget_placement_batch_unique')) {
					throw new BudgetPlacementError('Budget placement already approved.', 'conflict');
				}
				if (msg.includes('budget_placement_document_id_unique')) {
					continue; // retry with a fresh number
				}
				throw e;
			}
		}

		throw new BudgetPlacementError(
			'Could not allocate a unique document id. Try again.',
			'conflict'
		);
	}

	static async getById(id: string): Promise<BudgetPlacement | null> {
		const [row] = await db
			.select()
			.from(budget_placement)
			.where(eq(budget_placement.id, id))
			.limit(1);
		return row ?? null;
	}

	static async getByBatchId(batchId: string): Promise<BudgetPlacement | null> {
		const [row] = await db
			.select()
			.from(budget_placement)
			.where(eq(budget_placement.chickBatchId, batchId))
			.limit(1);
		return row ?? null;
	}

	/** Batch-id → status info. One query regardless of batch count. */
	static async getStatusesByBatchIds(
		batchIds: string[]
	): Promise<Map<string, BudgetPlacementStatusInfo>> {
		if (!batchIds.length) return new Map();

		const rows = await db
			.select({
				batchId: budget_placement.chickBatchId,
				status: budget_placement.status,
				documentId: budget_placement.documentId,
				approvedAt: budget_placement.approvedAt,
				approvedBy: budget_placement.approvedBy
			})
			.from(budget_placement)
			.where(inArray(budget_placement.chickBatchId, batchIds));

		return new Map(
			rows.map((r) => [
				r.batchId,
				{
					status: r.status as BudgetPlacementStatusInfo['status'],
					documentId: r.documentId,
					approvedAt: r.approvedAt ? r.approvedAt.toISOString() : null,
					approvedBy: r.approvedBy
				}
			])
		);
	}

	static async listByFarm(
		farmId: string,
		{ limit = 50, offset = 0 }: { limit?: number; offset?: number } = {}
	): Promise<BudgetPlacement[]> {
		return db
			.select()
			.from(budget_placement)
			.where(eq(budget_placement.farmId, farmId))
			.orderBy(desc(budget_placement.createdAt))
			.limit(limit)
			.offset(offset);
	}

	private static async generateDocumentId(): Promise<string> {
		const now = new Date();
		const ymd =
			String(now.getFullYear()).slice(-2) +
			String(now.getMonth() + 1).padStart(2, '0') +
			String(now.getDate()).padStart(2, '0');

		const [row] = await db
			.select({ n: sql<number>`count(*)` })
			.from(budget_placement)
			.where(sql`date(${budget_placement.createdAt}) = curdate()`);

		const seq = Number(row?.n ?? 0) + 1;
		return `P${ymd}${String(seq).padStart(5, '0')}`;
	}
}
