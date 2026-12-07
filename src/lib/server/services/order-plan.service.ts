import { and, eq, inArray, ne, sum, desc } from 'drizzle-orm';
import { db } from '../db';
import { order_plan, order_plan_item, order_plan_line } from '#lib/server/db/schema.ts';

export class PlanError extends Error {}

export type OrderPayload = {
	supplierName: string;
	supplierId: string | null;
	truck: string;
	deliveryDate: string;
	priorityRows: string[];
	driverId: string | null;
	lines: {
		feedType: string;
		qty: number;
		extra: number;
		rows: { id: string; qty: number; priorityRank: number | null }[];
	}[];
};

// Minimal shape of what buildPullouts() returns that we rely on.
export type ScheduleLike = {
	id: string;
	documentId: string;
	rowIndex: number;
	farmId: string;
	farmName: string;
	batchNumber: string;
	feedName: string;
	dateKey: string;
	remainingQty: number;
};

type Executor = Pick<typeof db, 'select'>;
const COUNTED_STATUSES = ['approved', 'delivered'] as const;

/** Sacks already on approved plans, keyed by "documentId::rowIndex". */
export async function getPendingOrdered(
	executor: Executor = db,
	excludePlanId?: string
): Promise<Map<string, number>> {
	const where = excludePlanId
		? and(inArray(order_plan.status, COUNTED_STATUSES), ne(order_plan.id, excludePlanId))
		: inArray(order_plan.status, COUNTED_STATUSES);

	const res = await executor
		.select({
			documentId: order_plan_item.documentId,
			rowIndex: order_plan_item.rowIndex,
			ordered: sum(order_plan_item.qty)
		})
		.from(order_plan_item)
		.innerJoin(order_plan, eq(order_plan.id, order_plan_item.planId))
		.where(where)
		.groupBy(order_plan_item.documentId, order_plan_item.rowIndex);

	return new Map(res.map((r) => [`${r.documentId}::${r.rowIndex}`, Number(r.ordered)]));
}

/** P + YYMMDD (Manila) + 5 random digits = 12 chars. Unique index is the final guard. */
async function generatePlanNumber(executor: Executor): Promise<string> {
	const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' })
		.format(new Date())
		.replaceAll('-', '')
		.slice(2);

	for (let i = 0; i < 5; i++) {
		const candidate = `P${ymd}${String(Math.floor(Math.random() * 100000)).padStart(5, '0')}`;
		const [hit] = await executor
			.select({ id: order_plan.id })
			.from(order_plan)
			.where(eq(order_plan.planNumber, candidate))
			.limit(1);
		if (!hit) return candidate;
	}
	throw new PlanError('Could not generate an order number. Try again.');
}

/** Create a new plan, or overwrite an existing draft. */
export async function savePlan(opts: {
	payload: OrderPayload;
	schedules: ScheduleLike[];
	intent: 'draft' | 'approve';
	planId?: string | null;
	truckCapacity?: number;
	userId?: string | null;
}) {
	const { payload, schedules, intent, truckCapacity, userId } = opts;
	const byId = new Map(schedules.map((s) => [s.id, s]));
	const status = intent === 'approve' ? 'approved' : 'draft';

	return db.transaction(async (tx) => {
		let planId = opts.planId ?? null;
		let planNumber: string;

		if (planId) {
			const [existing] = await tx
				.select()
				.from(order_plan)
				.where(eq(order_plan.id, planId))
				.limit(1)
				.for('update');
			if (!existing) throw new PlanError('Order not found.');
			if (existing.status !== 'draft') throw new PlanError('Only drafts can be edited.');
			planNumber = existing.planNumber;
		} else {
			planId = crypto.randomUUID();
			planNumber = await generatePlanNumber(tx);
		}

		// When editing a draft, its own quantities must not count against itself.
		const pending = await getPendingOrdered(tx, opts.planId ?? undefined);

		const lines: (typeof order_plan_line.$inferInsert)[] = [];
		const items: (typeof order_plan_item.$inferInsert)[] = [];
		const usedInThisPlan = new Map<string, number>();
		let total = 0;

		for (const line of payload.lines) {
			if (
				!Number.isInteger(line.qty) ||
				line.qty < 0 ||
				!Number.isInteger(line.extra) ||
				line.extra < 0
			)
				throw new PlanError(`Invalid quantity for ${line.feedType}.`);
			if (line.qty === 0 && line.extra === 0) continue;

			const lineId = crypto.randomUUID();
			lines.push({ id: lineId, planId, feedType: line.feedType, qty: line.qty, extra: line.extra });

			let rowsTotal = 0;
			for (const r of line.rows) {
				if (!Number.isInteger(r.qty) || r.qty <= 0) continue;

				const s = byId.get(r.id);
				if (!s) throw new PlanError(`Schedule ${r.id} no longer exists. Reload the page.`);

				// guard against the same row appearing twice in one payload
				const already = usedInThisPlan.get(s.id) ?? 0;
				const available = s.remainingQty - (pending.get(s.id) ?? 0) - already;
				if (r.qty > available)
					throw new PlanError(
						`${s.farmName} ${s.feedName}: only ${Math.max(0, available)} left to order.`
					);
				usedInThisPlan.set(s.id, already + r.qty);

				rowsTotal += r.qty;
				items.push({
					id: crypto.randomUUID(),
					planId,
					lineId,
					documentId: s.documentId,
					rowIndex: s.rowIndex,
					farmId: s.farmId,
					farmName: s.farmName,
					batchNumber: s.batchNumber,
					feedName: s.feedName,
					dueDate: s.dateKey,
					need: available + 0, // available at save time (before this plan's qty)
					qty: r.qty,
					priorityRank: r.priorityRank ?? null
				});
			}

			if (rowsTotal > line.qty)
				throw new PlanError(
					`${line.feedType}: farm rows (${rowsTotal}) exceed the line total (${line.qty}).`
				);
			total += line.qty;
		}

		if (total <= 0) throw new PlanError('Nothing to order.');
		if (truckCapacity && total > truckCapacity)
			throw new PlanError(`${total} sacks exceeds the truck capacity of ${truckCapacity}.`);

		const header = {
			status,
			supplierId: payload.supplierId || null,
			truckPlate: payload.truck,
			driverid: payload.driverId || null,
			deliveryDate: payload.deliveryDate,
			totalQty: total,
			approvedAt: status === 'approved' ? new Date() : null
		} as const;

		if (opts.planId) {
			await tx.update(order_plan).set(header).where(eq(order_plan.id, planId));
			// cascade removes the old items too
			await tx.delete(order_plan_line).where(eq(order_plan_line.planId, planId));
		} else {
			await tx
				.insert(order_plan)
				.values({ id: planId, planNumber, createdBy: userId ?? null, ...header });
		}

		if (lines.length) await tx.insert(order_plan_line).values(lines);
		if (items.length) await tx.insert(order_plan_item).values(items);

		return { planId, planNumber, total, status };
	});
}

/** Load a plan back into the form shape. */
export async function getPlanForEdit(planId: string) {
	const [plan] = await db.select().from(order_plan).where(eq(order_plan.id, planId)).limit(1);
	if (!plan) return null;

	const lines = await db.select().from(order_plan_line).where(eq(order_plan_line.planId, planId));
	const items = await db.select().from(order_plan_item).where(eq(order_plan_item.planId, planId));

	return {
		id: plan.id,
		planNumber: plan.planNumber,
		supplierId: plan.supplierId,
		status: plan.status,
		truck: plan.truckPlate,
		driverId: plan.driverid,
		deliveryDate: plan.deliveryDate,
		lines: lines.map((l) => ({
			feedType: l.feedType,
			qty: l.qty,
			extra: l.extra,
			rows: items
				.filter((i) => i.lineId === l.id)
				.map((i) => ({
					id: `${i.documentId}::${i.rowIndex}`,
					farmName: i.farmName,
					batchNumber: i.batchNumber,
					dueDate: i.dueDate,
					need: i.need,
					qty: i.qty,
					priorityRank: i.priorityRank
				}))
		}))
	};
}

export async function listOpenPlans() {
	const plans = await db
		.select()
		.from(order_plan)
		.where(inArray(order_plan.status, ['draft', 'approved']))
		.orderBy(desc(order_plan.createdAt));
	if (!plans.length) return [];

	const items = await db
		.select()
		.from(order_plan_item)
		.where(
			inArray(
				order_plan_item.planId,
				plans.map((p) => p.id)
			)
		);

	return plans.map((p) => {
		const byFarm = new Map<string, number>();
		for (const i of items.filter((x) => x.planId === p.id))
			byFarm.set(i.farmName, (byFarm.get(i.farmName) ?? 0) + i.qty);

		return {
			id: p.id,
			planNumber: p.planNumber,
			status: p.status,
			truck: p.truckPlate,
			deliveryDate: p.deliveryDate,
			totalQty: p.totalQty,
			driverId: p.driverid,
			farms: [...byFarm].map(([farmName, qty]) => ({ farmName, qty }))
		};
	});
}

export async function markReceived(planId: string) {
	const res = await db
		.update(order_plan)
		.set({ status: 'delivered', receivedAt: new Date() })
		.where(and(eq(order_plan.id, planId), eq(order_plan.status, 'approved')));
	if (!res[0].affectedRows) throw new PlanError('Only approved orders can be received.');
}

export type PlanDetails = {
	billingTrucker: boolean;
	feedsLabor: boolean;
	dateArrival: string | null;
	supplierDr: string | null;
	dateDrRecv: string | null;
	dateFrwrdAcctg: string | null;
	saleInv: string | null;
	amount: number | null;
	remarks: string | null;
	dueDate: string | null;
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function cleanDate(v: unknown, label: string): string | null {
	const s = String(v ?? '').trim();
	if (!s) return null;
	if (!DATE_RE.test(s) || Number.isNaN(Date.parse(s)))
		throw new PlanError(`${label} is not a valid date.`);
	return s;
}

function cleanText(v: unknown, label: string, max = 80): string | null {
	const s = String(v ?? '').trim();
	if (!s) return null;
	if (s.length > max) throw new PlanError(`${label} is too long (max ${max} characters).`);
	return s;
}

function cleanAmount(v: unknown): number | null {
	const s = String(v ?? '').trim();
	if (!s) return null;
	const n = Number(s);
	if (!Number.isFinite(n) || n < 0 || n >= 1e12) throw new PlanError('Amount is not valid.');
	return Math.round(n * 100) / 100;
}

/** Billing/accounting details. Allowed on approved and delivered orders. */
export async function savePlanDetails(planId: string, input: Record<keyof PlanDetails, unknown>) {
	const [plan] = await db
		.select({ status: order_plan.status })
		.from(order_plan)
		.where(eq(order_plan.id, planId))
		.limit(1);
	if (!plan) throw new PlanError('Order not found.');
	if (plan.status !== 'approved' && plan.status !== 'delivered')
		throw new PlanError('Details can only be edited on approved or delivered orders.');

	const details: PlanDetails = {
		billingTrucker: input.billingTrucker === true,
		feedsLabor: input.feedsLabor === true,
		dateArrival: cleanDate(input.dateArrival, 'Date arrival'),
		supplierDr: cleanText(input.supplierDr, 'Supplier DR#'),
		dateDrRecv: cleanDate(input.dateDrRecv, 'Date DR recv.'),
		dateFrwrdAcctg: cleanDate(input.dateFrwrdAcctg, 'Date forwarded to accounting'),
		saleInv: cleanText(input.saleInv, 'Sale Inv. #'),
		remarks: cleanText(input.remarks, 'Remarks'),
		amount: cleanAmount(input.amount),
		dueDate: cleanDate(input.dueDate, 'Due date')
	};

	await db.update(order_plan).set(details).where(eq(order_plan.id, planId));
}

/** Plans for the tracking table: approved, delivered and cancelled, with feeds and details. */
export async function listTrackedPlans() {
	const plans = await db
		.select()
		.from(order_plan)
		.where(inArray(order_plan.status, ['approved', 'delivered', 'cancelled']))
		.orderBy(desc(order_plan.createdAt));
	if (!plans.length) return [];

	const items = await db
		.select()
		.from(order_plan_item)
		.where(
			inArray(
				order_plan_item.planId,
				plans.map((p) => p.id)
			)
		);

	const itemsByPlan = new Map<string, typeof items>();
	for (const i of items) {
		const list = itemsByPlan.get(i.planId) ?? [];
		list.push(i);
		itemsByPlan.set(i.planId, list);
	}

	return plans.map((p) => {
		const planFeeds = new Map<string, number>();
		const farms = new Map<string, { qty: number; feeds: Map<string, number> }>();

		for (const i of itemsByPlan.get(p.id) ?? []) {
			planFeeds.set(i.feedName, (planFeeds.get(i.feedName) ?? 0) + i.qty);

			const farm = farms.get(i.farmName) ?? { qty: 0, feeds: new Map() };
			farm.qty += i.qty;
			farm.feeds.set(i.feedName, (farm.feeds.get(i.feedName) ?? 0) + i.qty);
			farms.set(i.farmName, farm);
		}

		return {
			id: p.id,
			planNumber: p.planNumber,
			status: p.status,
			truck: p.truckPlate,
			deliveryDate: p.deliveryDate,
			totalQty: p.totalQty,
			feeds: [...planFeeds].map(([name, qty]) => ({ name, qty })),
			farms: [...farms].map(([farmName, f]) => ({
				farmName,
				qty: f.qty,
				feeds: [...f.feeds].map(([name, qty]) => ({ name, qty }))
			})),
			details: {
				billingTrucker: p.billingTrucker,
				feedsLabor: p.feedsLabor,
				dateArrival: p.dateArrival,
				supplierDr: p.supplierDr,
				dateDrRecv: p.dateDrRecv,
				dateFrwrdAcctg: p.dateFrwrdAcctg,
				saleInv: p.saleInv,
				amount: p.amount,
				remarks: p.remarks,
				dueDate: p.dueDate
			} satisfies PlanDetails
		};
	});
}

export async function cancelPlan(planId: string) {
	const res = await db
		.update(order_plan)
		.set({ status: 'cancelled' })
		.where(and(eq(order_plan.id, planId), inArray(order_plan.status, ['draft', 'approved'])));
	if (!res[0].affectedRows) throw new PlanError('This order can no longer be cancelled.');
}
