<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import {
		ArrowDownIcon,
		ArrowUpIcon,
		ArrowUpDownIcon,
		ChevronRightIcon,
		InboxIcon,
		PencilLineIcon
	} from '@lucide/svelte';
	import type { OrderSummary } from '#lib/server/services/feedOrders.services.ts';
	import Pagination from './TripPagination.svelte';
	import EditOrder, {
		type Supplier,
		type TruckerOption,
		type TruckOption
	} from './EditOrder.svelte';
	import OrdersFilters, { type Focus } from './OrdersFilters.svelte';
	import OrderDetails from './OrderDetails.svelte';

	type SortKey =
		'created' | 'order' | 'supplier' | 'product' | 'qty' | 'pullOut' | 'fSched' | 'trucker';
	type SortDir = 'asc' | 'desc';

	let {
		orders = [],
		suppliers = [],
		truckers = [],
		trucks = []
	}: {
		orders?: OrderSummary[];
		suppliers?: Supplier[];
		truckers?: TruckerOption[];
		trucks?: TruckOption[];
	} = $props();

	const COLS = 10;
	const thCls = 'text-[11px] font-semibold tracking-wide text-gray-500 uppercase';

	let search = $state('');
	let supplierFilter = $state('all');
	let productFilter = $state('all');
	let truckerFilter = $state('all');
	let dateFilter = $state('');
	let focus = $state<Focus>('all');
	let sortValue = $state('created-desc');

	let page = $state(1);
	let pageSizeRaw = $state('10');
	let expandedIds = $state<Set<string>>(new Set());
	let editOpen = $state(false);
	let editing = $state<OrderSummary | null>(null);

	// bulk edit
	let selectedIds = $state<Set<string>>(new Set());
	let bulkOpen = $state(false);

	const pageSize = $derived(Number(pageSizeRaw) || 10);
	const sortKey = $derived(sortValue.split('-')[0] as SortKey);
	const sortDir = $derived(sortValue.split('-')[1] as SortDir);

	$effect(() => {
		search;
		supplierFilter;
		productFilter;
		truckerFilter;
		dateFilter;
		focus;
		sortValue;
		pageSizeRaw;
		page = 1;
	});

	const supplierTabs = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const o of orders) {
			if (o.supplierName) counts.set(o.supplierName, (counts.get(o.supplierName) ?? 0) + 1);
		}
		return [
			{ value: 'all', label: 'All', count: orders.length },
			...[...counts].map(([value, count]) => ({ value, label: value, count }))
		];
	});

	const products = $derived([...new Set(orders.map((o) => o.productLabel).filter(Boolean))].sort());
	const filterTruckers = $derived(
		[...new Set(orders.map((o) => o.trucker).filter(Boolean))].sort()
	);

	const counts = $derived({
		billing: orders.filter((o) => o.billingTrucker).length,
		labor: orders.filter((o) => o.feedsLabor).length,
		noTruck: orders.filter((o) => !o.truckPlate).length,
		unscheduled: orders.filter((o) => !o.pullOutDate).length
	});

	const hasFilters = $derived(
		!!search.trim() ||
			supplierFilter !== 'all' ||
			productFilter !== 'all' ||
			truckerFilter !== 'all' ||
			!!dateFilter ||
			focus !== 'all'
	);

	function clearFilters() {
		search = '';
		supplierFilter = 'all';
		productFilter = 'all';
		truckerFilter = 'all';
		dateFilter = '';
		focus = 'all';
	}

	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return orders.filter((o) => {
			if (supplierFilter !== 'all' && o.supplierName !== supplierFilter) return false;
			if (productFilter !== 'all' && o.productLabel !== productFilter) return false;
			if (truckerFilter !== 'all' && o.trucker !== truckerFilter) return false;
			if (dateFilter && o.pullOutDate !== dateFilter) return false;
			if (focus === 'billing' && !o.billingTrucker) return false;
			if (focus === 'labor' && !o.feedsLabor) return false;
			if (focus === 'noTruck' && o.truckPlate) return false;
			if (focus === 'unscheduled' && o.pullOutDate) return false;
			if (!q) return true;
			return (
				o.orderNumber.toLowerCase().includes(q) ||
				o.supplierName.toLowerCase().includes(q) ||
				o.productLabel.toLowerCase().includes(q) ||
				o.trucker.toLowerCase().includes(q) ||
				o.truckPlate.toLowerCase().includes(q) ||
				o.driver.toLowerCase().includes(q) ||
				o.remarks.toLowerCase().includes(q)
			);
		});
	});

	const sorted = $derived.by(() => {
		const dir = sortDir === 'asc' ? 1 : -1;
		const val = (o: OrderSummary): string | number | null => {
			switch (sortKey) {
				case 'created':
					return new Date(o.createdAt).getTime();
				case 'order':
					return o.orderNumber;
				case 'supplier':
					return o.supplierName.toLowerCase();
				case 'product':
					return o.productLabel.toLowerCase();
				case 'qty':
					return o.qty;
				case 'pullOut':
					return o.pullOutDate;
				case 'fSched':
					return o.fSchedDate;
				case 'trucker':
					return o.trucker.toLowerCase() || null;
			}
		};
		return [...filtered].sort((a, b) => {
			const av = val(a);
			const bv = val(b);
			if (av == null && bv == null) return 0;
			if (av == null) return 1;
			if (bv == null) return -1;
			return av < bv ? -dir : av > bv ? dir : 0;
		});
	});

	const totalPages = $derived(Math.max(1, Math.ceil(sorted.length / pageSize)));
	const currentPage = $derived(Math.min(page, totalPages));
	const paged = $derived(sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize));
	const totalQty = $derived(filtered.reduce((s, o) => s + o.qty, 0));
	const allOpen = $derived(paged.length > 0 && paged.every((o) => expandedIds.has(o.id)));

	// Only count ids that still exist (drops stale ids after a refresh).
	const selectedOrders = $derived(orders.filter((o) => selectedIds.has(o.id)));
	const allPageSelected = $derived(paged.length > 0 && paged.every((o) => selectedIds.has(o.id)));
	const somePageSelected = $derived(!allPageSelected && paged.some((o) => selectedIds.has(o.id)));

	function onsort(key: SortKey) {
		if (sortKey === key) {
			sortValue = `${key}-${sortDir === 'asc' ? 'desc' : 'asc'}`;
		} else {
			const startsDesc = key === 'qty' || key === 'order' || key === 'created';
			sortValue = `${key}-${startsDesc ? 'desc' : 'asc'}`;
		}
	}

	function toggle(id: string) {
		const next = new Set(expandedIds);
		next.has(id) ? next.delete(id) : next.add(id);
		expandedIds = next;
	}

	function toggleAll() {
		const next = new Set(expandedIds);
		if (allOpen) paged.forEach((o) => next.delete(o.id));
		else paged.forEach((o) => next.add(o.id));
		expandedIds = next;
	}

	function toggleSelect(id: string) {
		const next = new Set(selectedIds);
		next.has(id) ? next.delete(id) : next.add(id);
		selectedIds = next;
	}

	function togglePageSelect() {
		const next = new Set(selectedIds);
		if (allPageSelected) paged.forEach((o) => next.delete(o.id));
		else paged.forEach((o) => next.add(o.id));
		selectedIds = next;
	}

	function selectAllFiltered() {
		selectedIds = new Set(filtered.map((o) => o.id));
	}

	function clearSelection() {
		selectedIds = new Set();
	}

	function startEdit(o: OrderSummary) {
		editing = o;
		editOpen = true;
	}

	function fmtDate(d: string | null): string {
		if (!d) return '—';
		const [y, m, day] = d.split('-');
		return `${m}/${day}/${y.slice(2)}`;
	}
</script>

{#snippet sortHead(label: string, by: SortKey, cls = '', right = false)}
	<Table.Head class="{thCls} {cls} {right ? 'text-right' : ''}">
		<button
			type="button"
			class="inline-flex items-center gap-1 uppercase hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none {sortKey ===
			by
				? 'text-gray-900'
				: ''}"
			onclick={() => onsort(by)}
		>
			{label}
			{#if sortKey === by}
				{#if sortDir === 'asc'}
					<ArrowUpIcon class="h-3 w-3 text-red-700" />
				{:else}
					<ArrowDownIcon class="h-3 w-3 text-red-700" />
				{/if}
			{:else}
				<ArrowUpDownIcon class="h-3 w-3 opacity-40" />
			{/if}
		</button>
	</Table.Head>
{/snippet}

<div class="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
	<OrdersFilters
		{supplierTabs}
		{products}
		truckers={filterTruckers}
		{counts}
		total={orders.length}
		bind:search
		bind:supplierFilter
		bind:productFilter
		bind:truckerFilter
		bind:dateFilter
		bind:focus
		bind:sortValue
		{hasFilters}
		onclear={clearFilters}
		shortcutEnabled={!editOpen && !bulkOpen}
	/>

	{#if selectedOrders.length > 0}
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-b border-red-100 bg-red-50/60 px-4 py-2 text-xs"
		>
			<span class="text-gray-700">
				<span class="font-semibold text-gray-900">{selectedOrders.length}</span> selected
				{#if selectedOrders.length < filtered.length}
					·
					<button
						type="button"
						class="font-medium text-red-700 hover:underline"
						onclick={selectAllFiltered}
					>
						Select all {filtered.length}
					</button>
				{/if}
			</span>
			<div class="flex gap-2">
				<Button variant="ghost" size="sm" class="h-8 text-xs" onclick={clearSelection}>
					Clear
				</Button>
				<Button
					size="sm"
					class="h-8 bg-red-700 text-xs font-semibold text-white hover:bg-red-600"
					onclick={() => (bulkOpen = true)}
				>
					<PencilLineIcon class="mr-1.5 h-3.5 w-3.5" />
					Edit {selectedOrders.length} orders
				</Button>
			</div>
		</div>
	{/if}

	<Table.Root>
		<Table.Header class="bg-stone-50/80">
			<Table.Row class="hover:bg-transparent">
				<Table.Head class="w-8 pr-0">
					<input
						type="checkbox"
						aria-label="Select all orders on this page"
						class="h-4 w-4 cursor-pointer accent-red-700"
						checked={allPageSelected}
						indeterminate={somePageSelected}
						disabled={paged.length === 0}
						onchange={togglePageSelect}
					/>
				</Table.Head>
				<Table.Head class="w-10">
					<span class="sr-only">Expand</span>
					<button
						type="button"
						class="rounded text-[11px] font-medium whitespace-nowrap text-red-700 hover:underline focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:text-gray-400 disabled:no-underline"
						onclick={toggleAll}
						disabled={paged.length === 0}
					>
						{allOpen ? 'Collapse all' : 'Expand all'}
					</button>
				</Table.Head>
				{@render sortHead('Pull out', 'pullOut', 'hidden sm:table-cell')}
				{@render sortHead('F. Sched', 'fSched', 'hidden md:table-cell')}
				{@render sortHead('Supplier / Order', 'supplier')}
				{@render sortHead('Product', 'product')}
				{@render sortHead('Trucker / Driver', 'trucker', 'hidden lg:table-cell')}
				{@render sortHead('Qty', 'qty', '', true)}
				<Table.Head class="{thCls} hidden xl:table-cell">Remarks</Table.Head>
				<Table.Head class="{thCls} text-right"><span class="sr-only">Actions</span></Table.Head>
			</Table.Row>
		</Table.Header>

		<Table.Body>
			{#each paged as o (o.id)}
				{@const open = expandedIds.has(o.id)}
				{@const selected = selectedIds.has(o.id)}
				<Table.Row
					class="group cursor-pointer transition-colors hover:bg-stone-50 {open || selected
						? 'bg-stone-50'
						: ''}"
					onclick={() => toggle(o.id)}
				>
					<Table.Cell class="w-8 pr-0" onclick={(e: MouseEvent) => e.stopPropagation()}>
						<input
							type="checkbox"
							aria-label="Select order {o.orderNumber}"
							class="h-4 w-4 cursor-pointer accent-red-700"
							checked={selected}
							onchange={() => toggleSelect(o.id)}
						/>
					</Table.Cell>

					<Table.Cell class="w-10 pr-0">
						<button
							type="button"
							class="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
							aria-expanded={open}
							aria-controls="order-{o.id}"
							aria-label="{open ? 'Hide' : 'Show'} details for {o.orderNumber}"
							onclick={(e) => {
								e.stopPropagation();
								toggle(o.id);
							}}
						>
							<ChevronRightIcon
								class="h-4 w-4 transition-transform {open ? 'rotate-90 text-red-700' : ''}"
							/>
						</button>
					</Table.Cell>

					<Table.Cell class="hidden text-sm text-gray-600 sm:table-cell">
						{fmtDate(o.pullOutDate)}
					</Table.Cell>

					<Table.Cell class="hidden text-sm text-gray-600 md:table-cell">
						{fmtDate(o.fSchedDate)}
					</Table.Cell>

					<Table.Cell>
						<div class="font-semibold text-gray-900">{o.supplierName || '—'}</div>
						<div class="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
							<Badge variant="secondary" class="font-mono">{o.orderNumber}</Badge>
						</div>
					</Table.Cell>

					<Table.Cell class="text-sm text-gray-800">{o.productLabel || '—'}</Table.Cell>

					<Table.Cell class="hidden lg:table-cell">
						<div class="text-sm text-gray-800">{o.trucker || '—'}</div>
						<div class="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
							<span>{o.driver || 'No driver'}</span>
							{#if o.truckPlate}<span class="font-mono">{o.truckPlate}</span>{/if}
						</div>
					</Table.Cell>

					<Table.Cell class="text-right font-mono text-sm font-bold text-gray-900 tabular-nums">
						{o.qty.toLocaleString()}
					</Table.Cell>

					<Table.Cell class="hidden xl:table-cell">
						<div class="flex w-[220px] flex-col gap-1.5">
							{#if o.billingTrucker || o.feedsLabor}
								<div class="flex flex-wrap gap-1">
									{#if o.billingTrucker}
										<span
											class="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700"
										>
											Billing trucker
										</span>
									{/if}
									{#if o.feedsLabor}
										<span
											class="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700"
										>
											Feeds labor
										</span>
									{/if}
								</div>
							{/if}
							{#if o.remarks}
								<p class="line-clamp-2 text-xs text-gray-600" title={o.remarks}>{o.remarks}</p>
							{:else}
								<span class="text-xs text-gray-400">No remarks</span>
							{/if}
						</div>
					</Table.Cell>

					<Table.Cell class="text-right">
						<div class="flex justify-end gap-1">
							<Button
								variant="outline"
								size="sm"
								class="h-8 rounded-lg bg-white px-2.5 text-xs font-semibold text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
								aria-label="Edit order {o.orderNumber}"
								onclick={(e: MouseEvent) => {
									e.stopPropagation();
									startEdit(o);
								}}
							>
								<PencilLineIcon class="h-3.5 w-3.5" />
							</Button>
						</div>
					</Table.Cell>
				</Table.Row>

				{#if open}
					<Table.Row id="order-{o.id}" class="bg-stone-50 hover:bg-stone-50">
						<Table.Cell colspan={COLS} class="p-0">
							<OrderDetails order={o} onedit={startEdit} />
						</Table.Cell>
					</Table.Row>
				{/if}
			{:else}
				<Table.Row class="hover:bg-transparent">
					<Table.Cell colspan={COLS} class="py-16">
						<div class="mx-auto flex max-w-sm flex-col items-center text-center">
							<div
								class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600"
							>
								<InboxIcon class="h-6 w-6" />
							</div>
							{#if hasFilters}
								<p class="font-semibold text-gray-900">No matching orders</p>
								<p class="mt-1 text-sm text-gray-500">
									Nothing fits the current search or filters. Try loosening them.
								</p>
								<Button variant="outline" class="mt-4" onclick={clearFilters}>Reset filters</Button>
							{:else}
								<p class="font-semibold text-gray-900">No orders yet</p>
								<p class="mt-1 text-sm text-gray-500">Click “New order” to place your first one.</p>
							{/if}
						</div>
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>

	{#if sorted.length > 0}
		<Pagination
			total={sorted.length}
			{currentPage}
			{totalPages}
			{pageSize}
			bind:pageSizeRaw
			noun="orders"
			ongoto={(p) => (page = p)}
		/>
	{/if}
</div>

<!-- single edit -->
<EditOrder bind:open={editOpen} order={editing} {suppliers} {truckers} {trucks} />

<!-- bulk edit -->
<EditOrder
	bind:open={bulkOpen}
	orders={selectedOrders}
	{suppliers}
	{truckers}
	{trucks}
	ondone={clearSelection}
/>
