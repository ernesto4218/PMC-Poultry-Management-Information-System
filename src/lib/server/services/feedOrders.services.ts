// src/lib/services/feedOrders.services.ts
import { db } from '#lib/server/db/index.ts';
import {
	feed_order,
	feedSupplier,
	feedProduct,
	type OrderChange,
	feedOrderLog
} from '#lib/server/db/schema.ts';
import { eq, desc, like } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';

export type OrderBillingInput = {
	dateArrival?: string | null;
	supplierDr?: string | null;
	dateDrRecv?: string | null;
	dateFrwrdAcctg?: string | null;
	saleInv?: string | null;
	amount?: number | string | null;
	dueDate?: string | null;
};

export type OrderBillingSummary = {
	dateArrival: string | null;
	supplierDr: string | null;
	dateDrRecv: string | null;
	dateFrwrdAcctg: string | null;
	saleInv: string | null;
	amount: number | null;
	dueDate: string | null;
};

export type OrderInputRow = OrderBillingInput & {
	supplierId?: string | null;
	productId?: string | null;
	supplier: string;
	product: string;
	qty: number;
	pullOut?: string | null;
	fSched?: string | null;
	remarks?: string | null;
	trucker?: string | null;
	billingTrucker?: boolean;
	feedsLabor?: boolean;
	truck?: string | null;
	driver?: string | null;
	billing?: OrderBillingInput | null;
};

export type CreatedOrder = {
	id: string;
	orderNumber: string;
};

export type OrderSummary = OrderBillingSummary & {
	id: string;
	orderNumber: string;
	supplierId: string;
	supplierName: string;
	feedProductId: string;
	productLabel: string;
	qty: number;
	pullOutDate: string | null;
	fSchedDate: string | null;
	trucker: string;
	truckPlate: string;
	driver: string;
	billingTrucker: boolean;
	feedsLabor: boolean;
	remarks: string;
	createdAt: Date;
	billing: OrderBillingSummary;
};

export class FeedOrderError extends Error {
	constructor(
		message: string,
		public readonly field?: 'supplier' | 'product' | 'qty'
	) {
		super(message);
		this.name = 'FeedOrderError';
	}
}

const FIELD_LABELS: Record<string, string> = {
	supplier: 'Supplier',
	product: 'Product',
	qty: 'Quantity',
	pullOut: 'Pull out date',
	fSched: 'F. Sched date',
	trucker: 'Trucker',
	truck: 'Truck',
	driver: 'Driver',
	billingTrucker: 'Billing trucker',
	feedsLabor: 'Feeds labor',
	remarks: 'Remarks',
	dateArrival: 'Date Arrival',
	supplierDr: 'Supplier DR#',
	dateDrRecv: 'DATE DR recv.',
	dateFrwrdAcctg: 'DATE FRWRD ACCTG',
	saleInv: 'Sale Inv. #',
	amount: 'AMOUNT',
	dueDate: 'DUE DATE'
};

type Snap = Record<keyof typeof FIELD_LABELS, string>;

function diffSnaps(before: Snap, after: Snap): OrderChange[] {
	return Object.keys(FIELD_LABELS)
		.filter((k) => before[k] !== after[k])
		.map((k) => ({ field: k, label: FIELD_LABELS[k], from: before[k], to: after[k] }));
}

function normalizeBillingInput(raw: OrderInputRow): OrderBillingSummary {
	const b = raw.billing ?? {};
	const rawAmount = b.amount ?? raw.amount;
	const parsedAmount =
		rawAmount != null && String(rawAmount).trim() !== '' && Number.isFinite(Number(rawAmount))
			? Number(rawAmount)
			: null;

	return {
		dateArrival: (b.dateArrival ?? raw.dateArrival ?? '').trim() || null,
		supplierDr: (b.supplierDr ?? raw.supplierDr ?? '').trim() || null,
		dateDrRecv: (b.dateDrRecv ?? raw.dateDrRecv ?? '').trim() || null,
		dateFrwrdAcctg: (b.dateFrwrdAcctg ?? raw.dateFrwrdAcctg ?? '').trim() || null,
		saleInv: (b.saleInv ?? raw.saleInv ?? '').trim() || null,
		amount: parsedAmount,
		dueDate: (b.dueDate ?? raw.dueDate ?? '').trim() || null
	};
}

function fmtAmountSnap(amt: number | string | null | undefined): string {
	if (amt == null || String(amt).trim() === '') return '';
	const n = Number(amt);
	return Number.isFinite(n) ? String(n) : String(amt);
}

function yymmdd(d = new Date()): string {
	const yy = String(d.getFullYear() % 100).padStart(2, '0');
	const mm = String(d.getMonth() + 1).padStart(2, '0');
	const dd = String(d.getDate()).padStart(2, '0');
	return yy + mm + dd;
}

function productLabelOf(p: { feedType: string; stage: string; name: string }): string {
	return p.name?.trim() || [p.feedType, p.stage].filter(Boolean).join(' · ');
}

export class FeedOrderService {
	/**
	 * Place one or more orders in a single transaction.
	 * Each row becomes its own feed_order record with its own order number.
	 * Nothing else is touched — no stock, no movements.
	 */
	static async createOrders(
		rows: OrderInputRow[],
		options: { createdBy?: string | null } = {}
	): Promise<CreatedOrder[]> {
		if (!rows || rows.length === 0) {
			throw new FeedOrderError('At least one order line is required.');
		}

		for (const [i, r] of rows.entries()) {
			if (!Number.isFinite(r.qty) || r.qty <= 0) {
				throw new FeedOrderError(`Order #${i + 1}: quantity must be above 0.`, 'qty');
			}
			if (!r.supplier?.trim() && !r.supplierId) {
				throw new FeedOrderError(`Order #${i + 1}: supplier is required.`, 'supplier');
			}
			if (!r.product?.trim() && !r.productId) {
				throw new FeedOrderError(`Order #${i + 1}: product is required.`, 'product');
			}
		}

		return await db.transaction(async (tx) => {
			const created: CreatedOrder[] = [];

			for (const raw of rows) {
				const supplierId = await this.resolveSupplierId(raw);
				const feedProductId = await this.resolveProductId(supplierId, raw);
				const billing = normalizeBillingInput(raw);
				//@ts-ignore
				const orderNumber = await this.generateOrderNumber(tx);

				const id = randomUUID();
				await tx.insert(feed_order).values({
					id,
					orderNumber,
					supplierId,
					feedProductId,
					qty: Math.round(raw.qty),
					pullOutDate: raw.pullOut || null,
					fSchedDate: raw.fSched || null,
					trucker: (raw.trucker ?? '').trim(),
					truckPlate: (raw.truck ?? '').trim(),
					driver: (raw.driver ?? '').trim(),
					billingTrucker: !!raw.billingTrucker,
					feedsLabor: !!raw.feedsLabor,
					remarks: (raw.remarks ?? '').trim(),
					dateArrival: billing.dateArrival,
					supplierDr: billing.supplierDr,
					dateDrRecv: billing.dateDrRecv,
					dateFrwrdAcctg: billing.dateFrwrdAcctg,
					saleInv: billing.saleInv,
					amount: billing.amount,
					dueDate: billing.dueDate,
					createdBy: options.createdBy ?? null
				});

				await tx.insert(feedOrderLog).values({
					id: randomUUID(),
					orderId: id,
					action: 'created',
					changes: [],
					changedBy: options.createdBy ?? null
				});

				created.push({ id, orderNumber });
			}

			return created;
		});
	}

	static async updateOrder(
		id: string,
		raw: OrderInputRow,
		options: { updatedBy?: string | null } = {}
	): Promise<{ changed: boolean }> {
		if (!Number.isFinite(raw.qty) || raw.qty <= 0) {
			throw new FeedOrderError('Quantity must be above 0.', 'qty');
		}
		if (!raw.supplier?.trim() && !raw.supplierId) {
			throw new FeedOrderError('Supplier is required.', 'supplier');
		}
		if (!raw.product?.trim() && !raw.productId) {
			throw new FeedOrderError('Product is required.', 'product');
		}

		const [existing] = await db.select().from(feed_order).where(eq(feed_order.id, id)).limit(1);
		if (!existing) throw new FeedOrderError('Order not found.');

		const supplierId = await this.resolveSupplierId(raw);
		const feedProductId = await this.resolveProductId(supplierId, raw);
		const billing = normalizeBillingInput(raw);

		const [b, a] = await Promise.all([
			this.labelsFor(existing.supplierId, existing.feedProductId),
			this.labelsFor(supplierId, feedProductId)
		]);

		const yn = (v: boolean) => (v ? 'Yes' : 'No');
		const before: Snap = {
			supplier: b.supplier,
			product: b.product,
			qty: String(existing.qty),
			pullOut: existing.pullOutDate ?? '',
			fSched: existing.fSchedDate ?? '',
			trucker: existing.trucker,
			truck: existing.truckPlate,
			driver: existing.driver,
			billingTrucker: yn(existing.billingTrucker),
			feedsLabor: yn(existing.feedsLabor),
			remarks: existing.remarks,
			dateArrival: existing.dateArrival ?? '',
			supplierDr: existing.supplierDr ?? '',
			dateDrRecv: existing.dateDrRecv ?? '',
			dateFrwrdAcctg: existing.dateFrwrdAcctg ?? '',
			saleInv: existing.saleInv ?? '',
			amount: fmtAmountSnap(existing.amount),
			dueDate: existing.dueDate ?? ''
		};
		const after: Snap = {
			supplier: a.supplier,
			product: a.product,
			qty: String(Math.round(raw.qty)),
			pullOut: raw.pullOut || '',
			fSched: raw.fSched || '',
			trucker: (raw.trucker ?? '').trim(),
			truck: (raw.truck ?? '').trim(),
			driver: (raw.driver ?? '').trim(),
			billingTrucker: yn(!!raw.billingTrucker),
			feedsLabor: yn(!!raw.feedsLabor),
			remarks: (raw.remarks ?? '').trim(),
			dateArrival: billing.dateArrival ?? '',
			supplierDr: billing.supplierDr ?? '',
			dateDrRecv: billing.dateDrRecv ?? '',
			dateFrwrdAcctg: billing.dateFrwrdAcctg ?? '',
			saleInv: billing.saleInv ?? '',
			amount: fmtAmountSnap(billing.amount),
			dueDate: billing.dueDate ?? ''
		};

		const changes = diffSnaps(before, after);
		if (changes.length === 0) return { changed: false };

		await db.transaction(async (tx) => {
			await tx
				.update(feed_order)
				.set({
					supplierId,
					feedProductId,
					qty: Math.round(raw.qty),
					pullOutDate: raw.pullOut || null,
					fSchedDate: raw.fSched || null,
					trucker: after.trucker,
					truckPlate: after.truck,
					driver: after.driver,
					billingTrucker: !!raw.billingTrucker,
					feedsLabor: !!raw.feedsLabor,
					remarks: after.remarks,
					dateArrival: billing.dateArrival,
					supplierDr: billing.supplierDr,
					dateDrRecv: billing.dateDrRecv,
					dateFrwrdAcctg: billing.dateFrwrdAcctg,
					saleInv: billing.saleInv,
					amount: billing.amount,
					dueDate: billing.dueDate
				})
				.where(eq(feed_order.id, id));

			await tx.insert(feedOrderLog).values({
				id: randomUUID(),
				orderId: id,
				action: 'updated',
				changes,
				changedBy: options.updatedBy ?? null
			});
		});

		return { changed: true };
	}

	static async listHistory(orderId: string) {
		return db
			.select()
			.from(feedOrderLog)
			.where(eq(feedOrderLog.orderId, orderId))
			.orderBy(desc(feedOrderLog.createdAt));
	}

	private static async labelsFor(supplierId: string, productId: string) {
		const [s] = await db
			.select({ name: feedSupplier.name })
			.from(feedSupplier)
			.where(eq(feedSupplier.id, supplierId))
			.limit(1);
		const [p] = await db.select().from(feedProduct).where(eq(feedProduct.id, productId)).limit(1);
		return { supplier: s?.name ?? '', product: p ? productLabelOf(p) : '' };
	}

	/** List orders with supplier/product labels joined in for the UI. */
	static async listOrders(): Promise<OrderSummary[]> {
		const rows = await db
			.select({
				order: feed_order,
				supplierName: feedSupplier.name,
				feedType: feedProduct.feedType,
				stage: feedProduct.stage,
				productName: feedProduct.name
			})
			.from(feed_order)
			.leftJoin(feedSupplier, eq(feedSupplier.id, feed_order.supplierId))
			.leftJoin(feedProduct, eq(feedProduct.id, feed_order.feedProductId))
			.orderBy(desc(feed_order.createdAt));

		return rows.map((r) => {
			const parsedAmount =
				r.order.amount != null && Number.isFinite(Number(r.order.amount))
					? Number(r.order.amount)
					: null;
			const billing: OrderBillingSummary = {
				dateArrival: r.order.dateArrival ?? null,
				supplierDr: r.order.supplierDr ?? null,
				dateDrRecv: r.order.dateDrRecv ?? null,
				dateFrwrdAcctg: r.order.dateFrwrdAcctg ?? null,
				saleInv: r.order.saleInv ?? null,
				amount: parsedAmount,
				dueDate: r.order.dueDate ?? null
			};

			return {
				id: r.order.id,
				orderNumber: r.order.orderNumber,
				supplierId: r.order.supplierId,
				supplierName: r.supplierName ?? '',
				feedProductId: r.order.feedProductId,
				productLabel: productLabelOf({
					feedType: r.feedType ?? '',
					stage: r.stage ?? '',
					name: r.productName ?? ''
				}),
				qty: r.order.qty,
				pullOutDate: r.order.pullOutDate,
				fSchedDate: r.order.fSchedDate,
				trucker: r.order.trucker,
				truckPlate: r.order.truckPlate,
				driver: r.order.driver,
				billingTrucker: r.order.billingTrucker,
				feedsLabor: r.order.feedsLabor,
				remarks: r.order.remarks,
				createdAt: r.order.createdAt,
				...billing,
				billing
			};
		});
	}

	// ---------------------------------------------------------------------
	// Internals
	// ---------------------------------------------------------------------

	private static async resolveSupplierId(raw: OrderInputRow): Promise<string> {
		if (raw.supplierId) return raw.supplierId;

		const name = raw.supplier.trim();
		const [sup] = await db
			.select({ id: feedSupplier.id })
			.from(feedSupplier)
			.where(eq(feedSupplier.name, name))
			.limit(1);

		if (!sup) throw new FeedOrderError(`Unknown supplier: ${name}`, 'supplier');
		return sup.id;
	}

	private static async resolveProductId(supplierId: string, raw: OrderInputRow): Promise<string> {
		if (raw.productId) return raw.productId;

		const label = raw.product.trim();
		const products = await db
			.select()
			.from(feedProduct)
			.where(eq(feedProduct.supplierId, supplierId));

		const match = products.find((p) => productLabelOf(p) === label);
		if (!match) {
			throw new FeedOrderError(`Unknown product for this supplier: ${label}`, 'product');
		}
		return match.id;
	}

	/**
	 * Sequential per-day order number: O + YYMMDD + 5 digits.
	 * The unique index is the real guarantee.
	 */
	private static async generateOrderNumber(tx: typeof db): Promise<string> {
		const prefix = `O${yymmdd()}`;

		const [last] = await tx
			.select({ n: feed_order.orderNumber })
			.from(feed_order)
			.where(like(feed_order.orderNumber, `${prefix}%`))
			.orderBy(desc(feed_order.orderNumber))
			.limit(1);

		const seq = last ? Number(last.n.slice(prefix.length)) + 1 : 1;

		if (seq > 99999) {
			throw new FeedOrderError('Daily order limit reached. Please try again tomorrow.');
		}
		return `${prefix}${String(seq).padStart(5, '0')}`;
	}
}
