import { randomUUID } from 'node:crypto';
import { and, desc, eq, sql } from 'drizzle-orm';
import {
	farm_stock,
	farm_stock_movement,
	farm,
	feedProduct,
	feedSupplier,
	chickBatch
} from '#lib/server/db/schema.ts';
import type {
	FarmInventoryRow,
	FarmMovementRow,
	FarmMovementType,
	FarmStockStatus
} from '#lib/types/farm-stock.ts';
import { db } from '../db';

type RecordPayload = {
	farmId: string;
	feedProductId: string;
	movementType: FarmMovementType;
	direction: 'in' | 'out';
	qty: number;
	chickBatchId?: string | null;
	truckPlate?: string;
	status?: string;
	remarks?: string;
};

function statusOf(onHand: number, minStock: number): FarmStockStatus {
	if (onHand <= 0) return 'out';
	if (onHand <= minStock) return 'low';
	return 'ok';
}

export class FarmStockService {
	static async getInventory(farmId?: string): Promise<FarmInventoryRow[]> {
		const lastMove = db
			.select({
				farmId: farm_stock_movement.farmId,
				feedProductId: farm_stock_movement.feedProductId,
				last: sql<string>`MAX(${farm_stock_movement.createdAt})`.as('last')
			})
			.from(farm_stock_movement)
			.groupBy(farm_stock_movement.farmId, farm_stock_movement.feedProductId)
			.as('lm');

		const rows = await db
			.select({
				farmStockId: farm_stock.id,
				farmId: farm_stock.farmId,
				farmName: farm.name,
				farmCode: farm.code,
				feedProductId: farm_stock.feedProductId,
				productName: feedProduct.name,
				sku: feedProduct.sku,
				feedType: feedProduct.feedType,
				stage: feedProduct.stage,
				supplierId: feedProduct.supplierId,
				supplierName: feedSupplier.name,
				onHand: farm_stock.onHand,
				minStock: farm_stock.minStock,
				lastMovementAt: lastMove.last
			})
			.from(farm_stock)
			.innerJoin(farm, eq(farm.id, farm_stock.farmId))
			.innerJoin(feedProduct, eq(feedProduct.id, farm_stock.feedProductId))
			.innerJoin(feedSupplier, eq(feedSupplier.id, feedProduct.supplierId))
			.leftJoin(
				lastMove,
				and(
					eq(lastMove.farmId, farm_stock.farmId),
					eq(lastMove.feedProductId, farm_stock.feedProductId)
				)
			)
			.where(farmId ? eq(farm_stock.farmId, farmId) : undefined);

		return rows.map((r) => ({
			...r,
			status: statusOf(r.onHand, r.minStock)
		}));
	}

	static async getMovements(farmId?: string): Promise<FarmMovementRow[]> {
		const rows = await db
			.select({
				id: farm_stock_movement.id,
				farmId: farm_stock_movement.farmId,
				farmName: farm.name,
				farmCode: farm.code,
				movementType: farm_stock_movement.movementType,
				direction: farm_stock_movement.direction,
				feedProductId: farm_stock_movement.feedProductId,
				productName: feedProduct.name,
				sku: feedProduct.sku,
				chickBatchId: farm_stock_movement.chickBatchId,
				batchNumber: chickBatch.batchNumber,
				qty: farm_stock_movement.qty,
				truckPlate: farm_stock_movement.truckPlate,
				status: farm_stock_movement.status,
				remarks: farm_stock_movement.remarks,
				createdAt: farm_stock_movement.createdAt
			})
			.from(farm_stock_movement)
			.innerJoin(farm, eq(farm.id, farm_stock_movement.farmId))
			.innerJoin(feedProduct, eq(feedProduct.id, farm_stock_movement.feedProductId))
			.leftJoin(chickBatch, eq(chickBatch.id, farm_stock_movement.chickBatchId))
			.where(farmId ? eq(farm_stock_movement.farmId, farmId) : undefined)
			.orderBy(desc(farm_stock_movement.createdAt));

		return rows.map((r) => ({
			...r,
			createdAt: r.createdAt.toISOString(),
			movementType: r.movementType as FarmMovementType,
			direction: r.direction as 'in' | 'out'
		}));
	}

	static async recordMovement(payload: RecordPayload): Promise<void> {
		if (payload.qty <= 0) throw new Error('Quantity must be greater than zero.');

		await db.transaction(async (tx) => {
			const [stock] = await tx
				.select()
				.from(farm_stock)
				.where(
					and(
						eq(farm_stock.farmId, payload.farmId),
						eq(farm_stock.feedProductId, payload.feedProductId)
					)
				)
				.limit(1);

			const current = stock?.onHand ?? 0;
			const delta = payload.direction === 'in' ? payload.qty : -payload.qty;
			const next = current + delta;

			if (next < 0) {
				throw new Error(
					`Not enough stock on this farm (on hand: ${current}, requested: ${payload.qty}).`
				);
			}

			await tx.insert(farm_stock_movement).values({
				id: randomUUID(),
				farmId: payload.farmId,
				movementType: payload.movementType,
				direction: payload.direction,
				feedProductId: payload.feedProductId,
				chickBatchId: payload.chickBatchId ?? null,
				qty: payload.qty,
				truckPlate: payload.truckPlate ?? '',
				status: payload.status ?? 'Completed',
				remarks: payload.remarks ?? ''
			});

			if (stock) {
				await tx.update(farm_stock).set({ onHand: next }).where(eq(farm_stock.id, stock.id));
			} else {
				await tx.insert(farm_stock).values({
					id: randomUUID(),
					farmId: payload.farmId,
					feedProductId: payload.feedProductId,
					onHand: next,
					minStock: 0
				});
			}
		});
	}

	static async deleteMovement(id: string): Promise<void> {
		await db.transaction(async (tx) => {
			const [m] = await tx
				.select()
				.from(farm_stock_movement)
				.where(eq(farm_stock_movement.id, id))
				.limit(1);
			if (!m) throw new Error('Movement not found.');

			const [stock] = await tx
				.select()
				.from(farm_stock)
				.where(and(eq(farm_stock.farmId, m.farmId), eq(farm_stock.feedProductId, m.feedProductId)))
				.limit(1);
			if (!stock) throw new Error('Farm stock row missing.');

			const reverse = m.direction === 'in' ? -m.qty : m.qty;
			const next = stock.onHand + reverse;
			if (next < 0) {
				throw new Error('Cannot delete — reversing this movement would push stock negative.');
			}

			await tx.delete(farm_stock_movement).where(eq(farm_stock_movement.id, id));
			await tx.update(farm_stock).set({ onHand: next }).where(eq(farm_stock.id, stock.id));
		});
	}

	static async updateThreshold(
		farmId: string,
		feedProductId: string,
		minStock: number
	): Promise<void> {
		if (minStock < 0) throw new Error('Threshold cannot be negative.');

		await db
			.insert(farm_stock)
			.values({
				id: randomUUID(),
				farmId,
				feedProductId,
				onHand: 0,
				minStock
			})
			.onDuplicateKeyUpdate({ set: { minStock } });
	}
}
