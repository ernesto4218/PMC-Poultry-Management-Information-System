import { getContext, setContext } from 'svelte';
import {
	addDays, // NEW
	allocate,
	buildPayload,
	buildWarnings,
	bypassedOverdue,
	byPriority,
	eligibleNet, // NEW
	findFitTruck,
	groupDemand,
	suggestOrder,
	summarize,
	summarizeByFarm,
	supplyable
} from './logic.ts';
import type { PlannerData, SupplierStock } from './types.ts';

/**
 * Single source of truth for the feed ordering screen.
 * - User inputs  -> $state fields
 * - Everything computed -> $derived fields (calls pure functions in logic.ts)
 * - User actions -> methods
 *
 * `data` is a getter so the planner stays in sync when load() data is invalidated.
 */
export class FeedPlanner {
	#data: () => PlannerData;

	// ---- inputs
	selectedSupplier = $state<string | null>(null);
	selectedTruck = $state('');
	deliveryDate = $state('');
	supplierStock = $state<SupplierStock>({});
	overrides = $state<Record<string, number>>({}); // hand-typed order quantities
	#overridesKey = $state('');
	priorityRows = $state<string[]>([]); // row ids, order = rank
	earlyDays = $state<number | null>(3); // NEW: how many days past the delivery date to include. null = no limit
	selectedDriver = $state<string | null>(null);

	constructor(data: () => PlannerData) {
		this.#data = data;
		const d = data();
		this.selectedTruck = (d.trucks.find((t) => t.capacity === 560) ?? d.trucks[0])?.id ?? '';
		this.deliveryDate = d.today;

		if (d.draft) {
			const draft = d.draft;
			this.selectedTruck = draft.truck;
			this.selectedDriver = draft.driverId ?? null;
			this.deliveryDate = draft.deliveryDate;
			this.selectedSupplier = d.draft.supplierId ?? null;

			// priority order: rows that had a rank, sorted by it
			this.priorityRows = draft.lines
				.flatMap((l: any) => l.rows)
				.filter((r: any) => r.priorityRank !== null)
				.sort((a: any, b: any) => a.priorityRank! - b.priorityRank!)
				.map((r: any) => r.id);

			// saved quantities become hand edits, tied to the current plan key
			this.overrides = Object.fromEntries(draft.lines.map((l: any) => [l.feedType, l.qty]));
			this.#overridesKey = this.planKey;
		}
	}

	get data() {
		return this.#data();
	}

	// ---- derived
	groups = $derived.by(() =>
		groupDemand(this.data.rows, this.data.feedOrder, this.data.warehouseByFeed)
	);

	capacity = $derived(this.data.trucks.find((t) => t.id === this.selectedTruck)?.capacity ?? 0);
	supplier = $derived(this.data.suppliers.find((s) => s.id === this.selectedSupplier) ?? null);
	supplierId = $derived(this.supplier?.id ?? null);
	supplierName = $derived(this.supplier?.name ?? '');

	// NEW: lines due after this date are left out of the suggestion (unless prioritized)
	cutoff = $derived(
		this.earlyDays === null ? '9999-12-31' : addDays(this.deliveryDate, this.earlyDays)
	);

	// NEW: net need that is eligible for this delivery
	eligibleTotal = $derived(
		this.groups.reduce((a, g) => a + eligibleNet(g, this.cutoff, this.priorityRows), 0)
	);

	// CHANGED: passes cutoff
	suggested = $derived.by(() =>
		suggestOrder(this.groups, this.capacity, this.supplierStock, this.priorityRows, this.cutoff)
	);

	planKey = $derived(
		JSON.stringify([this.selectedTruck, this.deliveryDate, this.earlyDays, this.priorityRows])
	);

	activeOverrides = $derived(this.#overridesKey === this.planKey ? this.overrides : {});

	quantities = $derived<Record<string, number>>(
		Object.fromEntries(
			this.groups.map((g) => [g.type, this.activeOverrides[g.type] ?? this.suggested[g.type] ?? 0])
		)
	);

	forecastStale = $derived(Object.keys(this.activeOverrides).length > 0);

	allocation = $derived.by(() => allocate(this.groups, this.quantities, this.priorityRows));

	compareRows = $derived(byPriority(this.priorityRows));

	/** Overdue sacks from non-prioritized lines left uncovered by this order. */
	bypassed = $derived(
		bypassedOverdue(this.groups, this.allocation, this.priorityRows, this.deliveryDate)
	);

	farmSummary = $derived(
		summarizeByFarm(this.groups, this.allocation, this.priorityRows, this.deliveryDate)
	);

	farmsInDelivery = $derived(this.farmSummary.filter((f) => f.ordered > 0));

	farmByName = $derived(Object.fromEntries(this.farmSummary.map((f) => [f.farmName, f])));

	summary = $derived.by(() => summarize(this.groups, this.quantities, this.deliveryDate));

	summaryByType = $derived(Object.fromEntries(this.summary.map((s) => [s.type, s])));

	total = $derived(Object.values(this.quantities).reduce((a, b) => a + b, 0));
	totalNetAll = $derived(this.groups.reduce((a, g) => a + g.totalNet, 0));
	remaining = $derived(this.capacity - this.total);
	fillPct = $derived(Math.min(100, this.capacity ? (this.total / this.capacity) * 100 : 0));

	// CHANGED: respects cutoff and priority
	supplyable = $derived(
		supplyable(this.groups, this.supplierStock, this.cutoff, this.priorityRows)
	);

	fitTruck = $derived.by(() =>
		findFitTruck({
			trucks: this.data.trucks,
			selectedTruck: this.selectedTruck,
			remaining: this.remaining,
			capacity: this.capacity,
			supplyable: this.supplyable
		})
	);

	warnings = $derived.by(() =>
		buildWarnings({
			selectedTruck: this.selectedTruck,
			supplierId: this.supplierId,
			summary: this.summary,
			supplierStock: this.supplierStock,
			deliveryDate: this.deliveryDate,
			total: this.total,
			totalNetAll: this.eligibleTotal,
			remaining: this.remaining,
			bypassed: this.bypassed
		})
	);

	payload = $derived.by(() =>
		buildPayload({
			supplierName: this.supplierName,
			supplierId: this.supplierId,
			truck: this.selectedTruck,
			driverId: this.driverId,
			deliveryDate: this.deliveryDate,
			priorityRows: this.priorityRows,
			groups: this.groups,
			quantities: this.quantities,
			allocation: this.allocation
		})
	);

	driverId = $derived(
		this.data.drivers.some((d) => d.id === this.selectedDriver) ? this.selectedDriver : null
	);

	canApprove = $derived(
		this.total > 0 && this.remaining >= 0 && !!this.driverId && !!this.supplierId
	);

	// ---- actions
	selectDriver(id: string | null) {
		this.selectedDriver = id;
	}

	selectSupplier(id: string | null) {
		this.selectedSupplier = id;
	}

	setQty(type: string, value: string) {
		if (this.#overridesKey !== this.planKey) {
			this.overrides = {};
			this.#overridesKey = this.planKey;
		}
		this.overrides[type] = Math.max(0, Math.floor(Number(value) || 0));
	}

	setSupplierStock(type: string, value: string) {
		this.supplierStock[type] =
			value.trim() === '' ? null : Math.max(0, Math.floor(Number(value) || 0));
		delete this.overrides[type];
	}

	selectTruck(id: string) {
		this.selectedTruck = id;
		this.overrides = {};
	}

	// NEW: the suggestion depends on the date, so hand-typed quantities are cleared
	setDeliveryDate(value: string) {
		if (!value) return; // ignore a cleared date input
		this.deliveryDate = value;
		this.overrides = {};
	}

	// NEW
	setEarlyDays(value: string) {
		this.earlyDays = value === 'any' ? null : Number(value);
		this.overrides = {};
	}

	resetOverrides() {
		this.overrides = {};
	}

	// Priority actions. Each one resets hand edits because the suggestion changed.
	togglePriority(rowId: string) {
		this.priorityRows = this.priorityRows.includes(rowId)
			? this.priorityRows.filter((id) => id !== rowId)
			: [...this.priorityRows, rowId];
		this.overrides = {};
	}

	movePriority(rowId: string, dir: -1 | 1) {
		const list = [...this.priorityRows];
		const i = list.indexOf(rowId);
		const j = i + dir;
		if (i === -1 || j < 0 || j >= list.length) return;
		[list[i], list[j]] = [list[j], list[i]];
		this.priorityRows = list;
		this.overrides = {};
	}

	clearPriority() {
		this.priorityRows = [];
		this.overrides = {};
	}
}

// ---- context helpers (so child components don't need prop drilling)
const KEY = Symbol('feed-planner');
export const setPlanner = (p: FeedPlanner) => setContext(KEY, p);
export const getPlanner = () => getContext<FeedPlanner>(KEY);
