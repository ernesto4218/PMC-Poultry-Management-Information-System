// src/routes/admin/planner/order/build-order-forecast.ts

type Row = {
	id: string;
	farmCode: string;
	farmName: string;
	batchNumber: string;
	feedName: string;
	feedType: string;
	dueDate: string;
	remaining: number;
};

export type ForecastWindow = {
	key: 'tomorrow' | '3d' | '7d' | '30d';
	label: string;
	target: string; // YYYY-MM-DD
	/** Cumulative demand net of warehouse stock, through `target`. */
	demandPerFeed: Record<string, number>;
	demandTotal: number;
	/** Portion of that demand covered by the *suggested* order. */
	coveredPerFeed: Record<string, number>;
	coveredTotal: number;
	/** Incremental sacks to order by this window (on top of previous windows). */
	newOrderPerFeed: Record<string, number>;
	newOrderTotal: number;
	trucksNeeded: number;
};

export type Forecast = {
	windows: ForecastWindow[];
	coveredThrough: { latest: string | null; partial: string | null };
	/** Notes any reason the numbers should be treated as a baseline, not a commit. */
	baseline: boolean;
};

type Options = {
	today: string; // YYYY-MM-DD (Asia/Manila)
	warehouseByFeed: Record<string, number>;
	/** null = unknown/unlimited. Missing key = unlimited. */
	supplierStockByFeed?: Record<string, number | null>;
	/** Used to cap the suggested order and to count truckloads. */
	maxTruckCapacity: number;
};

const DAY_MS = 86_400_000;

function addDays(base: string, n: number): string {
	return new Date(new Date(`${base}T00:00:00Z`).getTime() + n * DAY_MS).toISOString().slice(0, 10);
}

export function buildOrderForecast(rows: Row[], opts: Options): Forecast {
	const empty: Forecast = {
		windows: [
			{ key: 'tomorrow', label: 'Tomorrow', target: addDays(opts.today, 1) },
			{ key: '3d', label: 'Next 3 days', target: addDays(opts.today, 3) },
			{ key: '7d', label: 'This week (7 days)', target: addDays(opts.today, 7) },
			{ key: '30d', label: 'Next 30 days', target: addDays(opts.today, 30) }
		].map((w) => ({
			...w,
			demandPerFeed: {},
			demandTotal: 0,
			coveredPerFeed: {},
			coveredTotal: 0,
			newOrderPerFeed: {},
			newOrderTotal: 0,
			trucksNeeded: 0
		})),
		coveredThrough: { latest: null, partial: null },
		baseline: true
	};
	if (rows.length === 0) return empty;

	// ---- 1. Group rows by feed type, sorted by due date --------------------
	const byType = new Map<string, Row[]>();
	for (const r of rows) {
		const arr = byType.get(r.feedType) ?? [];
		arr.push(r);
		byType.set(r.feedType, arr);
	}
	for (const arr of byType.values()) arr.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

	// ---- 2. Net each row against warehouse stock (earliest due first) -------
	const netByRow = new Map<string, number>();
	for (const [type, rs] of byType) {
		let stock = opts.warehouseByFeed[type] ?? 0;
		for (const r of rs) {
			const used = Math.min(stock, r.remaining);
			stock -= used;
			netByRow.set(r.id, r.remaining - used);
		}
	}

	// ---- 3. Suggested order (earliest first, capped by supplier + truck) ---
	const suggested = new Map<string, number>();
	for (const type of byType.keys()) suggested.set(type, 0);
	let capacityLeft = opts.maxTruckCapacity;

	const flat = rows
		.filter((r) => (netByRow.get(r.id) ?? 0) > 0)
		.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

	for (const r of flat) {
		if (capacityLeft <= 0) break;
		const type = r.feedType;
		const have = suggested.get(type) ?? 0;
		const cap = opts.supplierStockByFeed?.[type] ?? Infinity;
		const room = Math.max(0, cap - have);
		const add = Math.min(netByRow.get(r.id)!, room, capacityLeft);
		if (add > 0) {
			suggested.set(type, have + add);
			capacityLeft -= add;
		}
	}

	// ---- 4. Allocate that suggested order back to rows (earliest first) ----
	const allocation = new Map<string, number>();
	for (const [type, rs] of byType) {
		let left = suggested.get(type) ?? 0;
		for (const r of rs) {
			const net = netByRow.get(r.id)!;
			if (net <= 0) continue;
			const a = Math.min(net, left);
			allocation.set(r.id, a);
			left -= a;
		}
	}

	// ---- 5. Build cumulative windows ---------------------------------------
	const windows = empty.windows.map((w) => {
		const demandPerFeed: Record<string, number> = {};
		const coveredPerFeed: Record<string, number> = {};
		let demandTotal = 0;
		let coveredTotal = 0;

		for (const r of rows) {
			const net = netByRow.get(r.id) ?? 0;
			if (net <= 0 || r.dueDate > w.target) continue;
			const got = allocation.get(r.id) ?? 0;

			demandPerFeed[r.feedType] = (demandPerFeed[r.feedType] ?? 0) + net;
			coveredPerFeed[r.feedType] = (coveredPerFeed[r.feedType] ?? 0) + got;
			demandTotal += net;
			coveredTotal += got;
		}

		return { ...w, demandPerFeed, coveredPerFeed, demandTotal, coveredTotal };
	});

	// ---- 6. Convert to incremental "new order" per window -----------------
	let prevGapByFeed: Record<string, number> = {};
	const finalWindows: ForecastWindow[] = windows.map((w) => {
		const newOrderPerFeed: Record<string, number> = {};
		let newOrderTotal = 0;

		for (const type of byType.keys()) {
			const gap = Math.max(0, (w.demandPerFeed[type] ?? 0) - (w.coveredPerFeed[type] ?? 0));
			const prev = prevGapByFeed[type] ?? 0;
			const inc = Math.max(0, gap - prev);
			newOrderPerFeed[type] = inc;
			newOrderTotal += inc;
			prevGapByFeed[type] = gap;
		}

		return {
			key: w.key,
			label: w.label,
			target: w.target,
			demandPerFeed: w.demandPerFeed,
			demandTotal: w.demandTotal,
			coveredPerFeed: w.coveredPerFeed,
			coveredTotal: w.coveredTotal,
			newOrderPerFeed,
			newOrderTotal,
			trucksNeeded: newOrderTotal > 0 ? Math.ceil(newOrderTotal / opts.maxTruckCapacity) : 0
		};
	});

	// ---- 7. Covered through (grouped by due date) --------------------------
	const pending = rows
		.filter((r) => (netByRow.get(r.id) ?? 0) > 0)
		.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

	let latest: string | null = null;
	let partial: string | null = null;
	let i = 0;
	while (i < pending.length) {
		const date = pending[i].dueDate;
		const batch: Row[] = [];
		while (i < pending.length && pending[i].dueDate === date) batch.push(pending[i++]);

		const fully = batch.every((r) => {
			const net = netByRow.get(r.id)!;
			return (allocation.get(r.id) ?? 0) >= net;
		});
		if (fully) {
			latest = date;
		} else {
			if (batch.some((r) => (allocation.get(r.id) ?? 0) > 0)) partial = date;
			break;
		}
	}

	return { windows: finalWindows, coveredThrough: { latest, partial }, baseline: true };
}
