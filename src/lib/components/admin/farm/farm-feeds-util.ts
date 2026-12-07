// Place at: src/lib/components/admin/farm-feed/farm-feed-utils.ts
import type {
	FarmFeedOverview,
	FarmStatus,
	PeriodId,
	SortDir,
	SortKey,
	StatusFilter
} from '#lib/types/farm-feeds.ts';

// ---- Farm type styling (same palette as the Farms page) -------------------
const farmTypeStyles: Record<string, string> = {
	CON: 'bg-red-50 text-red-700 ring-red-200',
	CCS: 'bg-blue-50 text-blue-700 ring-blue-200'
};
export const typeBadgeClass = (type: string) =>
	farmTypeStyles[type] ?? 'bg-gray-100 text-gray-600 ring-gray-200';

// ---- Formatting -----------------------------------------------------------
export const fmt = (n: number) => n.toLocaleString();

// ---- Status ---------------------------------------------------------------
export const statusMeta: Record<
	FarmStatus,
	{ label: string; badge: string; dot: string; rank: number }
> = {
	'needs-feed': {
		label: 'Needs feed',
		badge: 'bg-red-50 text-red-700 ring-red-200',
		dot: 'bg-red-500',
		rank: 0
	},
	'on-the-way': {
		label: 'On the way',
		badge: 'bg-amber-50 text-amber-800 ring-amber-200',
		dot: 'bg-amber-500',
		rank: 1
	},
	'no-activity': {
		label: 'No activity',
		badge: 'bg-gray-100 text-gray-600 ring-gray-200',
		dot: 'bg-gray-400',
		rank: 2
	},
	supplied: {
		label: 'Fully supplied',
		badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
		dot: 'bg-emerald-500',
		rank: 3
	}
};

/**
 * - On the way: a truck with feed for this farm has left and not arrived.
 * - Needs feed: feed is still left to send and no truck is on the road.
 * - Fully supplied: feed has arrived and nothing is left to send.
 * - No activity: nothing budgeted or sent yet.
 */
export function farmStatus(f: FarmFeedOverview): FarmStatus {
	if (f.inTransitBags > 0) return 'on-the-way';
	if (f.toDeliverBags > 0) return 'needs-feed';
	if (f.deliveredBags > 0) return 'supplied';
	return 'no-activity';
}

export function statusLabel(v: StatusFilter): string {
	return v === 'all' ? 'All farms' : statusMeta[v].label;
}

/** Share of this farm's feed (received + on the way + left) that has been received. */
export function receivedPct(f: FarmFeedOverview): number {
	const total = f.deliveredBags + f.inTransitBags + f.toDeliverBags;
	return total > 0 ? Math.round((f.deliveredBags / total) * 100) : 0;
}

/** One plain sentence describing a farm. */
export function farmSummary(f: FarmFeedOverview): string {
	const parts = [`${fmt(f.netAtFarm)} bags received`];
	if (f.inTransitBags > 0) parts.push(`${fmt(f.inTransitBags)} on the way`);
	if (f.toDeliverBags > 0) parts.push(`${fmt(f.toDeliverBags)} left to send`);
	if (f.returnedBags > 0) parts.push(`${fmt(f.returnedBags)} sent back`);
	return parts.join(' · ');
}

// ---- Sorting --------------------------------------------------------------
export function compareFarms(
	a: FarmFeedOverview,
	b: FarmFeedOverview,
	key: SortKey,
	dir: SortDir
): number {
	let cmp = 0;
	switch (key) {
		case 'name':
			cmp = a.farmName.localeCompare(b.farmName);
			break;
		case 'status':
			cmp =
				statusMeta[farmStatus(a)].rank - statusMeta[farmStatus(b)].rank ||
				b.toDeliverBags - a.toDeliverBags ||
				a.farmName.localeCompare(b.farmName);
			break;
		case 'net':
			cmp = a.netAtFarm - b.netAtFarm;
			break;
		case 'transit':
			cmp = a.inTransitBags - b.inTransitBags;
			break;
		case 'todeliver':
			cmp = a.toDeliverBags - b.toDeliverBags;
			break;
	}
	return dir === 'asc' ? cmp : -cmp;
}

export const sortOptions = [
	'status-asc',
	'name-asc',
	'name-desc',
	'net-desc',
	'net-asc',
	'transit-desc',
	'transit-asc',
	'todeliver-desc',
	'todeliver-asc'
];

export function sortLabel(v: string): string {
	switch (v) {
		case 'status-asc':
			return 'Needs feed first';
		case 'status-desc':
			return 'Fully supplied first';
		case 'name-asc':
			return 'Name (A–Z)';
		case 'name-desc':
			return 'Name (Z–A)';
		case 'net-desc':
			return 'Most received';
		case 'net-asc':
			return 'Least received';
		case 'transit-desc':
			return 'Most on the way';
		case 'transit-asc':
			return 'Least on the way';
		case 'todeliver-desc':
			return 'Most left to send';
		case 'todeliver-asc':
			return 'Least left to send';
		default:
			return v;
	}
}

// ---- Date periods (local time, not UTC) -----------------------------------
const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function presetRange(id: 'this-month' | 'last-30'): { from: string; to: string } {
	const now = new Date();
	if (id === 'this-month') {
		return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(now) };
	}
	const start = new Date(now);
	start.setDate(start.getDate() - 30);
	return { from: ymd(start), to: ymd(now) };
}

export function activePeriod(from?: string | null, to?: string | null): PeriodId {
	if (!from && !to) return 'all';
	for (const id of ['this-month', 'last-30'] as const) {
		const r = presetRange(id);
		if (r.from === from && r.to === to) return id;
	}
	return 'custom';
}

// ---- CSV export (one line per farm x product) -----------------------------
export function farmFeedToCsv(rows: FarmFeedOverview[]): string {
	const esc = (v: string | number) => {
		const s = String(v);
		return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	const header = [
		'Farm code',
		'Farm',
		'Type',
		'Status',
		'Product',
		'Delivered',
		'On the way',
		'Sent back',
		'Received'
	];
	const lines: (string | number)[][] = [header];

	for (const f of rows) {
		const status = statusMeta[farmStatus(f)].label;
		if (f.products.length === 0) {
			lines.push([f.farmCode, f.farmName, f.farmType, status, '', 0, 0, 0, 0]);
			continue;
		}
		for (const p of f.products) {
			lines.push([
				f.farmCode,
				f.farmName,
				f.farmType,
				status,
				p.productName,
				p.deliveredBags,
				p.inTransitBags,
				p.returnedBags,
				p.netAtFarm
			]);
		}
	}
	// BOM so Excel opens it as UTF-8
	return '\uFEFF' + lines.map((l) => l.map(esc).join(',')).join('\r\n');
}
