<!-- Place at: your route folder, e.g. src/routes/(admin)/farm-feed/+page.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { LayoutGridIcon, ListIcon, DownloadIcon } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { FarmFeedOverview, SortDir, SortKey, StatusFilter } from '#lib/types/farm-feeds.ts';
	import FarmFeedKpis from '#lib/components/admin/farm/FarmFeedKpis.svelte';
	import FarmFeedFilters from '#lib/components/admin/farm/FarmFeedFilters.svelte';
	import FarmFeedLegend from '#lib/components/admin/farm/FarmFeedLegend.svelte';
	import FarmFeedTable from '#lib/components/admin/farm/FarmFeedTable.svelte';
	import FarmFeedCard from '#lib/components/admin/farm/FarmFeedCard.svelte';
	import FarmFeedEmpty from '#lib/components/admin/farm/FarmFeedEmpty.svelte';
	import FarmFeedPagination from '#lib/components/admin/farm/FarmFeedPagination.svelte';
	import {
		compareFarms,
		farmFeedToCsv,
		farmStatus,
		ymd
	} from '#lib/components/admin/farm/farm-feeds-util.ts';

	//@ts-ignore
	let { data } = $props<{
		data: {
			farms: FarmFeedOverview[];
			filter: { fromDate?: string; toDate?: string };
		};
	}>();

	// ---- State ------------------------------------------------------------
	let search = $state('');
	let typeFilter = $state('all');
	let statusFilter = $state<StatusFilter>('all');
	let viewMode = $state<'table' | 'grid'>('table');
	let sortValue = $state('status-asc');
	let loading = $state(false);

	let pageSizeRaw = $state('10');
	let page = $state(1);
	const pageSize = $derived(Number(pageSizeRaw));

	const sortKey = $derived(sortValue.split('-')[0] as SortKey);
	const sortDir = $derived(sortValue.split('-')[1] === 'asc' ? 'asc' : 'desc') as SortDir;

	const rows = $derived<FarmFeedOverview[]>(data.farms ?? []);

	// ---- Filter + sort + paginate ----------------------------------------
	// Search and type come first, so the status chips can show how many farms each one would give.
	const baseFiltered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return rows.filter((f) => {
			if (q && !f.farmName.toLowerCase().includes(q) && !f.farmCode.toLowerCase().includes(q)) {
				return false;
			}
			return typeFilter === 'all' || f.farmType === typeFilter;
		});
	});

	const counts = $derived.by(() => {
		const c: Record<StatusFilter, number> = {
			all: baseFiltered.length,
			'needs-feed': 0,
			'on-the-way': 0,
			supplied: 0,
			'no-activity': 0
		};
		for (const f of baseFiltered) c[farmStatus(f)]++;
		return c;
	});

	const filtered = $derived(
		baseFiltered
			.filter((f) => statusFilter === 'all' || farmStatus(f) === statusFilter)
			.sort((a, b) => compareFarms(a, b, sortKey, sortDir))
	);

	const totalPages = $derived(Math.max(1, Math.ceil(filtered.length / pageSize)));
	const currentPage = $derived(Math.min(page, totalPages));
	const paginated = $derived(filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize));

	$effect(() => {
		void search;
		void typeFilter;
		void statusFilter;
		void pageSizeRaw;
		void sortValue;
		page = 1;
	});

	const hasFilters = $derived(
		search.trim() !== '' || typeFilter !== 'all' || statusFilter !== 'all'
	);

	// ---- Actions ----------------------------------------------------------
	function toggleSort(key: SortKey) {
		if (sortKey === key) {
			sortValue = `${key}-${sortDir === 'asc' ? 'desc' : 'asc'}`;
		} else {
			const dir: SortDir = key === 'name' || key === 'status' ? 'asc' : 'desc';
			sortValue = `${key}-${dir}`;
		}
	}

	function clearFilters() {
		search = '';
		typeFilter = 'all';
		statusFilter = 'all';
	}

	function goToPage(p: number) {
		page = Math.max(1, Math.min(p, totalPages));
	}

	// The period is read by +page.server.ts, so changing it reloads the data.
	async function applyRange(range: { from: string; to: string }) {
		const url = new URL(window.location.href);
		if (range.from) url.searchParams.set('from', range.from);
		else url.searchParams.delete('from');
		if (range.to) url.searchParams.set('to', range.to);
		else url.searchParams.delete('to');

		loading = true;
		try {
			await goto(url, { keepFocus: true, noScroll: true });
		} finally {
			loading = false;
		}
	}

	/** Downloads every farm that matches the current filters (not just this page). */
	function exportCsv() {
		const blob = new Blob([farmFeedToCsv(filtered)], { type: 'text/csv;charset=utf-8' });
		const a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = `farm-feed-${ymd(new Date())}.csv`;
		a.click();
		URL.revokeObjectURL(a.href);
	}
</script>

<svelte:head>
	<title>Farm Feed | Puting Manok Corporation</title>
</svelte:head>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- HEADER -->
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Dispatch</p>
				<h1 class="mt-1 text-3xl font-bold tracking-tight text-gray-900">Farm Feed</h1>
				<p class="mt-1 text-sm text-gray-500">
					See which farms have their feed, what is on the way, and what still needs to be sent.
				</p>
			</div>

			<div class="flex items-center gap-2">
				<div class="flex rounded-lg border border-gray-200 bg-white p-1">
					<button
						type="button"
						onclick={() => (viewMode = 'table')}
						aria-pressed={viewMode === 'table'}
						class="flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none {viewMode ===
						'table'
							? 'bg-stone-100 text-gray-900'
							: 'text-gray-500 hover:text-gray-700'}"
					>
						<ListIcon class="h-3.5 w-3.5" />
						Table
					</button>
					<button
						type="button"
						onclick={() => (viewMode = 'grid')}
						aria-pressed={viewMode === 'grid'}
						class="flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none {viewMode ===
						'grid'
							? 'bg-stone-100 text-gray-900'
							: 'text-gray-500 hover:text-gray-700'}"
					>
						<LayoutGridIcon class="h-3.5 w-3.5" />
						Cards
					</button>
				</div>

				<Button
					variant="outline"
					class="h-10 rounded-lg border-gray-300 bg-white font-semibold"
					disabled={filtered.length === 0}
					onclick={exportCsv}
				>
					<DownloadIcon class="mr-2 h-4 w-4" />
					Export CSV
				</Button>
			</div>
		</div>

		<FarmFeedKpis farms={rows} onselect={(s) => (statusFilter = s)} />

		<!-- CONTENT CARD (no overflow-hidden, so the filter bar can stick to the top) -->
		<div class="rounded-xl border border-gray-200 bg-white shadow-sm" aria-busy={loading}>
			{#if loading}
				<div class="h-0.5 w-full animate-pulse rounded-t-xl bg-red-600"></div>
			{/if}

			<FarmFeedFilters
				bind:search
				bind:typeFilter
				bind:statusFilter
				bind:sortValue
				{counts}
				from={data.filter?.fromDate ?? null}
				to={data.filter?.toDate ?? null}
				{hasFilters}
				onclear={clearFilters}
				onrange={applyRange}
			/>

			<FarmFeedLegend />

			<div class="transition-opacity {loading ? 'opacity-50' : ''}">
				{#if viewMode === 'table'}
					<FarmFeedTable
						rows={paginated}
						{sortKey}
						{sortDir}
						{hasFilters}
						{statusFilter}
						ontoggleSort={toggleSort}
						onclear={clearFilters}
					/>
				{:else}
					<div class="p-4">
						{#if paginated.length === 0}
							<div class="py-16">
								<FarmFeedEmpty {hasFilters} {statusFilter} onclear={clearFilters} />
							</div>
						{:else}
							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
								{#each paginated as farm (farm.farmId)}
									<FarmFeedCard {farm} />
								{/each}
							</div>
						{/if}
					</div>
				{/if}
			</div>

			{#if rows.length > 0}
				<FarmFeedPagination
					bind:pageSizeRaw
					{currentPage}
					{totalPages}
					{pageSize}
					filteredCount={filtered.length}
					totalCount={rows.length}
					onpage={goToPage}
				/>
			{/if}
		</div>
	</div>
</div>
