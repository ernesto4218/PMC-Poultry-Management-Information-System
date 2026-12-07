/**
 * Pure planning logic. No Svelte, no state: easy to read and unit test.
 * Add new business rules here, then expose them through FeedPlanner.
 */
import { fmt } from './format.ts';
import type {
	Bypassed,
	DemandRow,
	FarmOption,
	FarmSummary,
	FeedGroup,
	FeedSummary,
	FitTruck,
	StatusTag,
	SupplierStock,
	Truck,
	Warning
} from './types.ts';

const NO_CUTOFF = '9999-12-31';

/** A line is eligible if due by the cutoff, or if a person prioritized it. */
export const isEligible = (
	r: { id: string; dueDate: string },
	cutoff: string,
	priorityRows: string[]
) => r.dueDate <= cutoff || priorityRows.includes(r.id);

export function eligibleNet(g: FeedGroup, cutoff: string, priorityRows: string[]): number {
	return g.netRows
		.filter((r) => isEligible(r, cutoff, priorityRows))
		.reduce((a, r) => a + r.net, 0);
}

/** Group demand by feed type; warehouse stock is used by the earliest due rows first. */
export function groupDemand(
	rows: DemandRow[],
	feedOrder: string[],
	warehouseByFeed: Record<string, number>
): FeedGroup[] {
	return feedOrder
		.filter((type) => rows.some((r) => r.feedType === type))
		.map((type) => {
			const warehouse = warehouseByFeed[type] ?? 0;
			let stockLeft = warehouse;
			const netRows = rows
				.filter((r) => r.feedType === type)
				.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
				.map((r) => {
					const used = Math.min(stockLeft, r.remaining);
					stockLeft -= used;
					return { ...r, net: r.remaining - used };
				});
			return {
				type,
				warehouse,
				netRows,
				remaining: netRows.reduce((a, r) => a + r.remaining, 0),
				totalNet: netRows.reduce((a, r) => a + r.net, 0)
			};
		});
}

/** Earliest due first, limited by supplier stock and truck space. */
export function suggestOrder(
	groups: FeedGroup[],
	capacity: number,
	supplierStock: SupplierStock,
	priorityRows: string[] = [],
	cutoff: string = NO_CUTOFF
): Record<string, number> {
	const q: Record<string, number> = Object.fromEntries(groups.map((g) => [g.type, 0]));
	let left = capacity;
	const flat = groups
		.flatMap((g) => g.netRows.filter((r) => r.net > 0).map((r) => ({ type: g.type, ...r })))
		.filter((r) => isEligible(r, cutoff, priorityRows)) // <- new
		.sort(byPriority(priorityRows));

	for (const item of flat) {
		if (left <= 0) break;
		const room = Math.max(0, (supplierStock[item.type] ?? Infinity) - q[item.type]);
		const add = Math.min(item.net, room, left);
		q[item.type] += add;
		left -= add;
	}
	return q;
}

/** Spread each feed's order over its rows, earliest first. Returns rowId -> sacks. */
export function allocate(
	groups: FeedGroup[],
	quantities: Record<string, number>,
	priorityRows: string[] = []
): Record<string, number> {
	const out: Record<string, number> = {};
	for (const g of groups) {
		let left = quantities[g.type] ?? 0;
		const rows = g.netRows.filter((r) => r.net > 0).sort(byPriority(priorityRows));
		for (const r of rows) {
			out[r.id] = Math.min(r.net, left);
			left -= out[r.id];
		}
	}

	return out;
}

export function summarize(
	groups: FeedGroup[],
	quantities: Record<string, number>,
	deliveryDate: string // was (deliveryDate, today)
): FeedSummary[] {
	return groups.map((g) => {
		const qty = quantities[g.type] ?? 0;
		const dueNow = g.netRows
			.filter((r) => r.dueDate <= deliveryDate)
			.reduce((a, r) => a + r.net, 0);
		const overdue = g.netRows.filter((r) => r.dueDate < deliveryDate && r.net > 0);
		return {
			type: g.type,
			qty,
			short: Math.max(0, dueNow - qty),
			early: Math.max(0, Math.min(qty, g.totalNet) - dueNow),
			extra: Math.max(0, qty - g.totalNet),
			overdueSacks: overdue.reduce((a, r) => a + r.net, 0),
			oldestOverdue: overdue[0]?.dueDate ?? null,
			covered: qty === 0 && g.totalNet === 0
		};
	});
}

/** Per-farm view: what each farm needs vs. what this delivery covers. */
export function summarizeByFarm(
	groups: FeedGroup[],
	allocation: Record<string, number>,
	priorityRows: string[],
	asOf: string
): FarmSummary[] {
	const map = new Map<string, FarmSummary>();

	for (const g of groups)
		for (const r of g.netRows) {
			if (r.net <= 0) continue;

			console.log('allocation ', allocation);
			const ordered = allocation[r.id] ?? 0;
			const rank = priorityRows.indexOf(r.id);

			const farm = map.get(r.farmName) ?? {
				farmName: r.farmName,
				need: 0,
				ordered: 0,
				short: 0,
				oldestDue: r.dueDate,
				byFeed: {},
				lines: []
			};

			farm.need += r.net;
			farm.ordered += ordered;
			if (r.dueDate < farm.oldestDue) farm.oldestDue = r.dueDate;

			const feed = (farm.byFeed[r.feedType] ??= { need: 0, ordered: 0 });
			feed.need += r.net;
			feed.ordered += ordered;

			farm.lines.push({
				rowId: r.id,
				feedType: r.feedType,
				feedName: r.feedName,
				batchNumber: r.batchNumber,
				dueDate: r.dueDate,
				need: r.net,
				ordered,
				overdue: r.dueDate < asOf,
				priorityRank: rank === -1 ? null : rank + 1
			});

			map.set(r.farmName, farm);
		}

	return [...map.values()]
		.map((f) => ({
			...f,
			short: f.need - f.ordered,
			lines: f.lines.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
		}))
		.sort((a, b) => a.oldestDue.localeCompare(b.oldestDue));
}

/** Total sacks the supplier could actually give us for what we still need. */
export function supplyable(
	groups: FeedGroup[],
	supplierStock: SupplierStock,
	cutoff: string = NO_CUTOFF,
	priorityRows: string[] = []
): number {
	return groups.reduce(
		(a, g) => a + Math.min(eligibleNet(g, cutoff, priorityRows), supplierStock[g.type] ?? Infinity),
		0
	);
}

/** Best-fitting truck when the selected one can't be filled. */
export function findFitTruck(args: {
	trucks: Truck[];
	selectedTruck: string;
	remaining: number;
	capacity: number;
	supplyable: number;
}): FitTruck | null {
	const { trucks, selectedTruck, remaining, capacity, supplyable } = args;
	if (remaining <= 0 || supplyable >= capacity) return null;
	const bySize = [...trucks].sort((a, b) => b.capacity - a.capacity);
	const target = bySize.find((t) => t.capacity <= supplyable) ?? bySize.at(-1);
	if (!target || target.id === selectedTruck) return null;
	return { truck: target, fills: target.capacity <= supplyable };
}

export function buildWarnings(args: {
	selectedTruck: string;
	supplierId: string | null;
	summary: FeedSummary[];
	supplierStock: SupplierStock;
	deliveryDate: string;
	total: number;
	totalNetAll: number;
	remaining: number;
	bypassed: Bypassed;
}): Warning[] {
	const {
		selectedTruck,
		supplierId,
		summary,
		supplierStock,
		deliveryDate,
		total,
		totalNetAll,
		remaining,
		bypassed
	} = args;
	const out: Warning[] = [];
	const add = (bad: boolean, text: string) => out.push({ bad, text });

	if (!selectedTruck) add(true, 'Select a truck.');
	if (!supplierId) add(true, 'Select a supplier.');

	for (const s of summary) {
		if (s.overdueSacks > 0 && s.oldestOverdue)
			add(true, `${s.type}: ${s.overdueSacks} sacks overdue, oldest due ${fmt(s.oldestOverdue)}.`);
		if (s.short > 0)
			add(
				true,
				`${s.type} is short by ${s.short} sacks for deliveries due by ${fmt(deliveryDate)}.`
			);
		const has = supplierStock[s.type];
		if (has != null && s.qty > has)
			add(true, `${s.type}: ordered ${s.qty}, but the supplier only has ${has}.`);
		if (has == null && !s.covered)
			add(false, `${s.type}: supplier stock not entered, so the order isn't limited by it.`);
	}

	if (remaining > 0)
		add(
			false,
			total >= totalNetAll
				? `Every scheduled sack is in this order. The truck is still ${remaining} sacks short.`
				: `The truck is ${remaining} sacks short. Supplier stock is limiting the order.`
		);
	if (remaining < 0) add(true, `The order is ${-remaining} sacks over truck capacity.`);

	if (bypassed.sacks > 0)
		add(
			false,
			`Prioritized lines are ahead of ${bypassed.sacks} overdue sacks from ${bypassed.farms.join(', ')}.`
		);
	return out;
}

export function feedStatus(s: FeedSummary | undefined): StatusTag[] {
	if (!s) return [];
	return [
		s.overdueSacks > 0 && { text: `Overdue ${s.overdueSacks}`, bad: true },
		s.short > 0 && { text: `Short ${s.short}`, bad: true },
		s.early > 0 && { text: `Early ${s.early}`, bad: false },
		s.extra > 0 && { text: `Extra ${s.extra}`, bad: false },
		s.covered && { text: 'Covered', bad: false }
	].filter(Boolean) as StatusTag[];
}

export function buildPayload(args: {
	supplierName: string;
	supplierId: string | null;
	truck: string;
	driverId: string | null;
	deliveryDate: string;
	priorityRows: string[];
	groups: FeedGroup[];
	quantities: Record<string, number>;
	allocation: Record<string, number>;
}): string {
	const {
		supplierName,
		supplierId,
		truck,
		driverId,
		deliveryDate,
		priorityRows,
		groups,
		quantities,
		allocation
	} = args;
	const farmTotals = new Map<string, number>();

	const lines = groups.map((g) => {
		const rows = g.netRows
			.filter((r) => (allocation[r.id] ?? 0) > 0)
			.map((r) => {
				const qty = allocation[r.id];
				farmTotals.set(r.farmName, (farmTotals.get(r.farmName) ?? 0) + qty);
				const rank = priorityRows.indexOf(r.id);
				return {
					id: r.id,
					farmName: r.farmName,
					batchNumber: r.batchNumber,
					dueDate: r.dueDate,
					need: r.net,
					qty,
					priorityRank: rank === -1 ? null : rank + 1
				};
			});

		const qty = quantities[g.type] ?? 0;
		const allocated = rows.reduce((a, r) => a + r.qty, 0);
		return {
			feedType: g.type,
			qty,
			extra: qty - allocated, // sacks ordered beyond any scheduled need (not tied to a farm)
			rows
		};
	});

	return JSON.stringify({
		supplierName,
		supplierId,
		truck,
		driverId,
		deliveryDate,
		priorityRows,
		lines,
		farms: [...farmTotals].map(([farmName, qty]) => ({ farmName, qty }))
	});
}
/** Priority farms first (in the order the user ranked them), then earliest due. */
export function byPriority(priorityRows: string[]) {
	const rank = (id: string) => {
		const i = priorityRows.indexOf(id);
		return i === -1 ? priorityRows.length : i;
	};
	return (a: { id: string; dueDate: string }, b: { id: string; dueDate: string }) =>
		rank(a.id) - rank(b.id) || a.dueDate.localeCompare(b.dueDate);
}

/** Overdue sacks from non-priority farms that this order leaves uncovered. */
export function bypassedOverdue(
	groups: FeedGroup[],
	allocation: Record<string, number>,
	priorityRows: string[],
	asOf: string // was today
): Bypassed {
	const farms = new Set<string>();
	let sacks = 0;
	if (priorityRows.length === 0) return { sacks, farms: [] };
	for (const g of groups)
		for (const r of g.netRows) {
			if (priorityRows.includes(r.id) || r.dueDate >= asOf) continue;
			const missing = r.net - (allocation[r.id] ?? 0);
			if (missing > 0) {
				sacks += missing;
				farms.add(r.farmName);
			}
		}
	return { sacks, farms: [...farms] };
}

/** YYYY-MM-DD + n days, in local time (toISOString would shift the date in PH). */
export function addDays(date: string, days: number): string {
	const d = new Date(`${date}T00:00:00`);
	d.setDate(d.getDate() + days);
	return d.toLocaleDateString('en-CA');
}
