import type { TrackedDispatch } from '#lib/services/dispatch.service.ts';

// ---- Types -----------------------------------------------------------------
export type SortKey = 'date' | 'plate' | 'driver' | 'status' | 'load' | 'due';
export type SortDir = 'asc' | 'desc';
export type Focus = 'all' | 'attention' | 'over' | 'awaiting' | 'pastdue';

export type TripFilterState = {
	search: string;
	status: string;
	focus: Focus;
	date: string;
};

// ---- Shared classes ----------------------------------------------------------
export const inputCls =
	'focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-0';
export const thCls = 'text-xs font-semibold tracking-wide text-gray-500 uppercase';
export const pillCls =
	'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset';

// ---- Status styling ----------------------------------------------------------
const statusStyles: Record<string, string> = {
	dispatched: 'bg-sky-50 text-sky-700 ring-sky-200',
	in_transit: 'bg-sky-50 text-sky-700 ring-sky-200',
	'in transit': 'bg-sky-50 text-sky-700 ring-sky-200',
	completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
	delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
	draft: 'bg-amber-50 text-amber-700 ring-amber-200'
};

export const statusBadge = (s: string) =>
	statusStyles[s.toLowerCase()] ?? 'bg-gray-100 text-gray-600 ring-gray-200';
export const statusLabel = (s: string) => s.replaceAll('_', ' ');

// ---- Date helpers --------------------------------------------------------------
// Parse 'YYYY-MM-DD' as a LOCAL date so it never shifts a day with timezones.
export function parseDay(d: unknown): Date | null {
	if (d === null || d === undefined || d === '') return null;
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d));
	if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
	const x = d instanceof Date ? d : new Date(d as string);
	return Number.isNaN(x.getTime()) ? null : x;
}

export function dayKey(d: unknown): string {
	const p = parseDay(d);
	if (!p) return '';
	const mm = String(p.getMonth() + 1).padStart(2, '0');
	const dd = String(p.getDate()).padStart(2, '0');
	return `${p.getFullYear()}-${mm}-${dd}`;
}

export function formatDay(d: unknown, withYear = true): string {
	const p = parseDay(d);
	if (!p) return '—';
	return p.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		...(withYear ? { year: 'numeric' } : {})
	});
}

export function daysUntil(d: unknown): number | null {
	const p = parseDay(d);
	if (!p) return null;
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	return Math.round((p.getTime() - today.getTime()) / 86_400_000);
}

const peso = new Intl.NumberFormat('en-PH', {
	style: 'currency',
	currency: 'PHP',
	maximumFractionDigits: 2
});
export const formatPeso = (n: number | null | undefined) =>
	n === null || n === undefined ? '—' : peso.format(n);

// ---- Trip helpers --------------------------------------------------------------
type Loadable = { totalBags: number; truckCapacity: number };

export const isOver = (t: Loadable) => t.totalBags > t.truckCapacity;
export const loadRatio = (t: Loadable) => t.totalBags / Math.max(1, t.truckCapacity);

export function meter(total: number, capacity: number) {
	const cap = Math.max(1, capacity);
	const scale = Math.max(total, cap);
	const over = Math.max(0, total - cap);
	return {
		pct: Math.round((total / cap) * 100),
		over,
		within: (Math.min(total, cap) / scale) * 100,
		overWidth: (over / scale) * 100,
		capMark: (cap / scale) * 100
	};
}

export function progress(t: TrackedDispatch) {
	const steps = [
		{ label: 'Dispatched', done: t.status !== 'draft' },
		{ label: 'Arrived', done: !!t.arrivalDate },
		{ label: 'DR received', done: !!t.drReceivedDate },
		{ label: 'Invoiced', done: !!t.saleInvoiceNumber }
	];
	const doneCount = steps.filter((s) => s.done).length;
	const next = steps.find((s) => !s.done)?.label ?? null;
	return { steps, doneCount, next };
}

export function dueInfo(t: TrackedDispatch) {
	const n = daysUntil(t.dueDate);
	if (n === null) return null;
	if (n < 0)
		return {
			tone: 'overdue',
			label: `Overdue ${Math.abs(n)}d`,
			cls: 'bg-red-50 text-red-700 ring-red-200'
		};
	if (n === 0)
		return { tone: 'soon', label: 'Due today', cls: 'bg-amber-50 text-amber-700 ring-amber-200' };
	if (n <= 7)
		return {
			tone: 'soon',
			label: `Due in ${n}d`,
			cls: 'bg-amber-50 text-amber-700 ring-amber-200'
		};
	return {
		tone: 'ok',
		label: `Due ${formatDay(t.dueDate, false)}`,
		cls: 'bg-stone-100 text-gray-600 ring-stone-200'
	};
}

export const isAwaiting = (t: TrackedDispatch) => t.status === 'dispatched' && !t.arrivalDate;
export const isPastDue = (t: TrackedDispatch) => dueInfo(t)?.tone === 'overdue';
export const needsAttention = (t: TrackedDispatch) => isOver(t) || isAwaiting(t) || isPastDue(t);

// ---- Stats (KPI cards + quick-filter chip counts) ------------------------------
export function tripStats(trips: TrackedDispatch[]) {
	let totalBags = 0;
	let awaiting = 0;
	let over = 0;
	let pastDue = 0;
	let attention = 0;
	let billed = 0;

	for (const t of trips) {
		totalBags += t.totalBags;
		billed += t.amount ?? 0;
		if (isAwaiting(t)) awaiting++;
		if (isOver(t)) over++;
		if (isPastDue(t)) pastDue++;
		if (needsAttention(t)) attention++;
	}

	return { totalTrips: trips.length, totalBags, awaiting, over, pastDue, attention, billed };
}
export type TripStats = ReturnType<typeof tripStats>;

// ---- Filtering & sorting -------------------------------------------------------
export function filterTrips(trips: TrackedDispatch[], f: TripFilterState): TrackedDispatch[] {
	const q = f.search.trim().toLowerCase();

	return trips.filter((trip) => {
		if (f.status !== 'all' && trip.status !== f.status) return false;
		if (f.focus === 'over' && !isOver(trip)) return false;
		if (f.focus === 'awaiting' && !isAwaiting(trip)) return false;
		if (f.focus === 'pastdue' && !isPastDue(trip)) return false;
		if (f.focus === 'attention' && !needsAttention(trip)) return false;
		if (f.date && dayKey(trip.dispatchDate) !== f.date) return false;
		if (!q) return true;

		const headerMatch = [
			trip.tripCode,
			trip.plateNumber,
			trip.driverName,
			trip.notes,
			trip.remarks,
			trip.supplierDrNumber,
			trip.saleInvoiceNumber,
			dayKey(trip.dispatchDate)
		]
			.filter(Boolean)
			.some((v) => String(v).toLowerCase().includes(q));
		if (headerMatch) return true;

		return trip.items.some((item) =>
			[
				item.farmName,
				item.farmCode,
				item.batchNumber,
				item.feedName,
				item.productName,
				item.supplierName
			]
				.filter(Boolean)
				.some((v) => String(v).toLowerCase().includes(q))
		);
	});
}

export function sortTrips(
	trips: TrackedDispatch[],
	sortKey: SortKey,
	sortDir: SortDir
): TrackedDispatch[] {
	return [...trips].sort((a, b) => {
		let cmp = 0;
		switch (sortKey) {
			case 'date':
				cmp = dayKey(a.dispatchDate).localeCompare(dayKey(b.dispatchDate));
				break;
			case 'plate':
				cmp = a.plateNumber.localeCompare(b.plateNumber);
				break;
			case 'driver':
				cmp = (a.driverName ?? '').localeCompare(b.driverName ?? '');
				break;
			case 'status':
				cmp = a.status.localeCompare(b.status);
				break;
			case 'load':
				cmp = loadRatio(a) - loadRatio(b);
				break;
			case 'due': {
				const av = dayKey(a.dueDate);
				const bv = dayKey(b.dueDate);
				if (!av && !bv) return 0;
				if (!av) return 1; // trips without a due date always sink to the bottom
				if (!bv) return -1;
				cmp = av.localeCompare(bv);
				break;
			}
		}
		return sortDir === 'asc' ? cmp : -cmp;
	});
}

export const sortLabels: Record<string, string> = {
	'date-desc': 'Newest first',
	'date-asc': 'Oldest first',
	'due-asc': 'Due soonest',
	'due-desc': 'Due latest',
	'plate-asc': 'Plate (A–Z)',
	'plate-desc': 'Plate (Z–A)',
	'driver-asc': 'Driver (A–Z)',
	'driver-desc': 'Driver (Z–A)',
	'status-asc': 'Status (A–Z)',
	'status-desc': 'Status (Z–A)',
	'load-desc': 'Fullest load',
	'load-asc': 'Lightest load'
};
