// src/lib/server/compute.ts
/**
 * Pure computation helpers for resolved particulars-memories.
 *
 * Input  : the object returned by ParticularsMemoryService.resolveMemory()
 * Output : business summaries (currently the FEEDS summary + feed cost total)
 *
 *   FEED          SUPPLIER  TOTAL QTY   AMOUNT          BAGS ALLOCATION /1000
 *   Booster 1               196         421,400.00      4.0
 *   ...
 *   Total feeds cost        2296        4,898,660.00    47.9
 */

/* ------------------------------------------------------------------ */
/* Input types (structurally compatible with the service output)       */
/* ------------------------------------------------------------------ */

export interface ResolvedItemLike {
	id: string;
	particularId: string;
	particularName: string;
	particularCategory: string;
	label?: string | null;
	mode?: string | null;
	qty?: number | null;
	resolvedQty?: number | null;
	resolveError?: string | null;
	price?: number | null;
	adjustmentDays?: number | null;
	position?: number | null;
	formulaKey?: string | null;
	formulaParams?: unknown;
	/** Not persisted in the memory yet – can be injected via options.suppliers */
	supplier?: string | null;
}

export interface ResolvedMemoryLike {
	memory?: { id?: string; name?: string; type?: string } | null;
	items?: ResolvedItemLike[] | null;
	context?: { farmId?: string; farmCode?: string; volume?: string | number } | null;
	total?: number;
}

/* ------------------------------------------------------------------ */
/* Output types                                                        */
/* ------------------------------------------------------------------ */

export interface FeedLine {
	id: string;
	particularId: string;
	name: string; // "BOOSTER 1"
	displayName: string; // "Booster 1"
	supplier: string | null;
	qty: number; // resolved bags
	unitPrice: number;
	amount: number; // qty * unitPrice
	bagsPer1000: number; // bags allocation per 1,000 birds
	adjustmentDays: number | null;
	position: number;
	resolveError: string | null;
}

export interface FeedGroup {
	key: string; // "booster"
	label: string; // "Booster"
	items: FeedLine[];
	totalQty: number;
	totalAmount: number;
	totalBagsPer1000: number;
}

export interface FeedsSummary {
	volume: number; // birds (context.volume)
	groups: FeedGroup[];
	totals: {
		qty: number;
		amount: number;
		bagsPer1000: number;
	};
}

export interface FeedsTableRow {
	kind: 'group' | 'item' | 'groupTotal' | 'grandTotal';
	label: string;
	supplier?: string;
	qty?: number;
	amount?: number;
	bagsPer1000?: number;
}

/* ------------------------------------------------------------------ */
/* Small numeric helpers                                               */
/* ------------------------------------------------------------------ */

const FEEDS_CATEGORY = 'FEEDS';

/** Canonical display order of feed families; unknown families go last. */
const FEED_FAMILY_ORDER = ['BOOSTER', 'STARTER', 'GROWER', 'FINISHER'];

export function round(value: number, dp = 2): number {
	const f = 10 ** dp;
	return Math.round((value + Number.EPSILON) * f) / f;
}

function toNumber(value: unknown, fallback = 0): number {
	if (typeof value === 'number' && Number.isFinite(value)) return value;
	if (typeof value === 'string' && value.trim() !== '') {
		const n = Number(value.replace(/,/g, ''));
		if (Number.isFinite(n)) return n;
	}
	return fallback;
}

function resolveVolume(memory: ResolvedMemoryLike, override?: number | string): number {
	const raw = override ?? memory?.context?.volume ?? 0;
	const n = toNumber(raw, 0);
	return n > 0 ? n : 0;
}

function resolvedQuantity(item: ResolvedItemLike): number {
	// For static lines resolvedQty mirrors qty; for formula lines it is the
	// evaluated result. A failed formula yields 0 (and carries resolveError).
	const q = item.resolvedQty ?? (item.mode === 'static' ? item.qty : null);
	return toNumber(q, 0);
}

/* ------------------------------------------------------------------ */
/* "Bags allocation / 1000"                                            */
/* ------------------------------------------------------------------ */

/**
 * Extracts the rate from formula keys of the shape
 *   booster1-(volume*4/1000)          -> 4
 *   starter-(net-volume x 2)/1000)    -> 2
 *   grower-(net-volume x 3.8)/1000)   -> 3.8
 */
const PER_1000_MULTIPLIER = /[x*×]\s*(\d+(?:\.\d+)?)\s*\)?\s*\/\s*1000/i;

export function parsePer1000Multiplier(formulaKey?: string | null): number | null {
	if (!formulaKey) return null;
	const match = PER_1000_MULTIPLIER.exec(formulaKey);
	if (!match) return null;
	const n = Number(match[1]);
	return Number.isFinite(n) ? n : null;
}

/**
 * Bags of feed allocated per 1,000 birds.
 *
 * Primary source = the formula rate (that is the planned allocation, and it is
 * what the summary must show even when resolvedQty was computed off net volume).
 * Fallback = actual resolved bags scaled to 1,000 birds (static lines).
 */
export function computeBagsPer1000(item: ResolvedItemLike, volume: number): number {
	const fromFormula = parsePer1000Multiplier(item.formulaKey);
	if (fromFormula !== null) return round(fromFormula, 1);

	const qty = resolvedQuantity(item);
	if (volume > 0) return round(qty / (volume / 1000), 1);
	return 0;
}

/* ------------------------------------------------------------------ */
/* Labels / grouping                                                   */
/* ------------------------------------------------------------------ */

function titleCase(value: string): string {
	return value.toLowerCase().replace(/\b([a-z])/g, (_, c: string) => c.toUpperCase());
}

function feedFamilyOf(name: string): string {
	const match = String(name ?? '')
		.trim()
		.match(/^[A-Za-z]+/);
	return match ? match[0].toUpperCase() : 'OTHER';
}

function familyRank(key: string): number {
	const index = FEED_FAMILY_ORDER.indexOf(key.toUpperCase());
	return index === -1 ? FEED_FAMILY_ORDER.length : index;
}

/* ------------------------------------------------------------------ */
/* Main: feeds summary                                                 */
/* ------------------------------------------------------------------ */

export interface ComputeFeedsOptions {
	/** particularId -> supplier name (memory items don't store a supplier). */
	suppliers?: Record<string, string>;
	/** Override context.volume (e.g. when called outside the HTTP route). */
	volume?: number | string;
}

export function computeFeedsSummary(
	memory: ResolvedMemoryLike,
	options: ComputeFeedsOptions = {}
): FeedsSummary {
	const volume = resolveVolume(memory, options.volume);

	const feedItems = (memory.items ?? [])
		.filter((item) => String(item.particularCategory ?? '').toUpperCase() === FEEDS_CATEGORY)
		.sort((a, b) => toNumber(a.position, 0) - toNumber(b.position, 0));

	const groups = new Map<string, FeedGroup>();

	for (const item of feedItems) {
		const family = feedFamilyOf(item.particularName);
		const key = family.toLowerCase();

		let group = groups.get(key);
		if (!group) {
			group = {
				key,
				label: titleCase(family),
				items: [],
				totalQty: 0,
				totalAmount: 0,
				totalBagsPer1000: 0
			};
			groups.set(key, group);
		}

		const qty = round(resolvedQuantity(item), 3);
		const unitPrice = round(toNumber(item.price, 0), 2);
		const amount = round(qty * unitPrice, 2);
		const bagsPer1000 = computeBagsPer1000(item, volume);

		const line: FeedLine = {
			id: item.id,
			particularId: item.particularId,
			name: item.particularName,
			displayName: titleCase(item.particularName),
			supplier: options.suppliers?.[item.particularId] ?? item.supplier ?? null,
			qty,
			unitPrice,
			amount,
			bagsPer1000,
			adjustmentDays: item.adjustmentDays ?? null,
			position: toNumber(item.position, 0),
			resolveError: item.resolveError ?? null
		};

		group.items.push(line);
		group.totalQty = round(group.totalQty + qty, 3);
		group.totalAmount = round(group.totalAmount + amount, 2);
		group.totalBagsPer1000 = round(group.totalBagsPer1000 + bagsPer1000, 1);
	}

	const orderedGroups = [...groups.values()].sort((a, b) => familyRank(a.key) - familyRank(b.key));

	const totals = orderedGroups.reduce(
		(acc, group) => ({
			qty: round(acc.qty + group.totalQty, 3),
			amount: round(acc.amount + group.totalAmount, 2),
			bagsPer1000: round(acc.bagsPer1000 + group.totalBagsPer1000, 1)
		}),
		{ qty: 0, amount: 0, bagsPer1000: 0 }
	);

	return { volume, groups: orderedGroups, totals };
}

/* ------------------------------------------------------------------ */
/* Table rendering (same shape as the spreadsheet above)               */
/* ------------------------------------------------------------------ */

export function feedsSummaryToRows(summary: FeedsSummary): FeedsTableRow[] {
	const rows: FeedsTableRow[] = [];

	for (const group of summary.groups) {
		rows.push({ kind: 'group', label: group.label });

		for (const line of group.items) {
			rows.push({
				kind: 'item',
				label: line.displayName,
				supplier: line.supplier ?? '',
				qty: line.qty,
				amount: line.amount,
				bagsPer1000: line.bagsPer1000
			});
		}

		rows.push({
			kind: 'groupTotal',
			label: `Total ${group.label}`,
			qty: group.totalQty,
			amount: group.totalAmount,
			bagsPer1000: group.totalBagsPer1000
		});
	}

	rows.push({
		kind: 'grandTotal',
		label: 'Total feeds cost',
		qty: summary.totals.qty,
		amount: summary.totals.amount,
		bagsPer1000: summary.totals.bagsPer1000
	});

	return rows;
}

export function formatFeedsTable(summary: FeedsSummary): string {
	const money = (n: number) =>
		n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const qty = (n: number) =>
		Number.isInteger(n)
			? n.toLocaleString('en-US')
			: n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const bags = (n: number) => n.toFixed(1);

	const header = ['FEED', 'SUPPLIER', 'TOTAL QTY', 'AMOUNT', 'BAGS ALLOCATION /1000'];
	const body = feedsSummaryToRows(summary).map((row) => [
		row.label,
		row.supplier ?? '',
		row.qty === undefined ? '' : qty(row.qty),
		row.amount === undefined ? '' : money(row.amount),
		row.bagsPer1000 === undefined ? '' : bags(row.bagsPer1000)
	]);

	const widths = header.map((h, i) => Math.max(h.length, ...body.map((r) => r[i].length)));

	return [header, ...body]
		.map((cells) =>
			cells.map((cell, i) => (i < 2 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join('  ')
		)
		.join('\n');
}
