<script lang="ts">
	import type { PageData } from './$types';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { ChevronsDownUpIcon, ChevronsUpDownIcon } from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/server/services/dispatch.service.ts';
	import DeliveryDialog from './DeliveryDialog.svelte';
	import StatCards from './components/StatCards.svelte';
	import TripFilters from './components/TripFilters.svelte';
	import TripsTable from './components/TripsTable.svelte';
	import TripPagination from './components/TripPagination.svelte';
	import {
		filterTrips,
		sortTrips,
		tripStats,
		type Focus,
		type SortDir,
		type SortKey
	} from './dispatch-utils.ts';
	import FeedstoFarm from './components/FeedstoFarm.svelte';

	let { data }: { data: PageData } = $props();

	const trips = $derived(data.trips ?? []);

	// ---- State -----------------------------------------------------------
	let search = $state('');
	let statusFilter = $state('all');
	let focus = $state<Focus>('all');
	let dateFilter = $state('');
	let sortValue = $state('date-desc');
	let pageSizeRaw = $state('10');
	let page = $state(1);
	let expandedIds = $state<Set<string>>(new Set());
	let dialogOpen = $state(false);
	let dialogReleaseOpen = $state(false);
	let editingTripId = $state<string | null>(null);

	const pageSize = $derived(Number(pageSizeRaw));
	const sortKey = $derived(sortValue.split('-')[0] as SortKey);
	const sortDir = $derived<SortDir>(sortValue.endsWith('-asc') ? 'asc' : 'desc');

	// Look the trip up from live data so the dialog never shows stale values.
	const editingTrip = $derived<TrackedDispatch | null>(
		trips.find((t) => t.id === editingTripId) ?? null
	);

	// ---- Derived data ------------------------------------------------------
	const stats = $derived(tripStats(trips));

	const filteredTrips = $derived(
		sortTrips(
			filterTrips(trips, { search, status: statusFilter, focus, date: dateFilter }),
			sortKey,
			sortDir
		)
	);

	const totalPages = $derived(Math.max(1, Math.ceil(filteredTrips.length / pageSize)));
	const currentPage = $derived(Math.min(page, totalPages));
	const paginatedTrips = $derived(
		filteredTrips.slice((currentPage - 1) * pageSize, currentPage * pageSize)
	);

	const hasFilters = $derived(
		search.trim() !== '' || statusFilter !== 'all' || focus !== 'all' || dateFilter !== ''
	);

	// Every visible (filtered) trip is expanded — drives the "Expand/Collapse all" toggle.
	const allOpen = $derived(
		filteredTrips.length > 0 && filteredTrips.every((t) => expandedIds.has(t.id))
	);

	$effect(() => {
		void search;
		void statusFilter;
		void focus;
		void dateFilter;
		void sortValue;
		void pageSizeRaw;
		page = 1;
	});

	// ---- Actions -------------------------------------------------------------
	function toggleSort(key: SortKey) {
		if (sortKey === key) sortValue = `${key}-${sortDir === 'asc' ? 'desc' : 'asc'}`;
		else sortValue = `${key}-${key === 'date' || key === 'load' ? 'desc' : 'asc'}`;
	}

	function toggleExpand(id: string) {
		const next = new Set(expandedIds);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		expandedIds = next;
	}

	function setAllExpanded(expand: boolean) {
		const next = new Set(expandedIds);
		for (const t of filteredTrips) {
			if (expand) next.add(t.id);
			else next.delete(t.id);
		}
		expandedIds = next;
	}

	function toggleAllExpanded() {
		setAllExpanded(!allOpen);
	}

	function clearFilters() {
		search = '';
		statusFilter = 'all';
		focus = 'all';
		dateFilter = '';
	}

	function openDelivery(trip: TrackedDispatch) {
		editingTripId = trip.id;
		dialogOpen = true;
	}

	function openRelease(trip: TrackedDispatch) {
		editingTripId = trip.id;
		dialogReleaseOpen = true;
	}

	const goToPage = (p: number) => (page = Math.max(1, Math.min(p, totalPages)));
</script>

<svelte:head>
	<title>Dispatch Tracker | Puting Manok Corporation</title>
</svelte:head>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-[1400px] space-y-6">
		<!-- HEADER -->
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Logistics</p>
				<h1 class="mt-1 text-3xl font-bold tracking-tight text-gray-900">Dispatch Tracker</h1>
				<p class="mt-1 max-w-xl text-sm text-gray-500">
					Follow each truck from dispatch to delivery receipt and billing, all in one place.
				</p>
			</div>
			<Button
				variant="outline"
				onclick={toggleAllExpanded}
				disabled={filteredTrips.length === 0}
				class="h-10 rounded-lg border-gray-300 bg-white font-semibold text-gray-700 shadow-sm"
			>
				{#if allOpen}
					<ChevronsDownUpIcon class="mr-2 h-4 w-4" />
					Collapse all
				{:else}
					<ChevronsUpDownIcon class="mr-2 h-4 w-4" />
					Expand all
				{/if}
			</Button>
		</div>

		<StatCards {stats} />

		<div class="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
			<TripFilters
				{trips}
				{stats}
				bind:search
				bind:statusFilter
				bind:focus
				bind:dateFilter
				bind:sortValue
				{hasFilters}
				onclear={clearFilters}
				shortcutEnabled={!dialogOpen}
			/>

			<TripsTable
				trips={paginatedTrips}
				{expandedIds}
				{sortKey}
				{sortDir}
				{hasFilters}
				{allOpen}
				onsort={toggleSort}
				ontoggle={toggleExpand}
				onedit={openDelivery}
				onrelease={openRelease}
				onclear={clearFilters}
				onexpand={toggleAllExpanded}
			/>

			{#if filteredTrips.length > 0}
				<TripPagination
					total={filteredTrips.length}
					{currentPage}
					{totalPages}
					{pageSize}
					bind:pageSizeRaw
					ongoto={goToPage}
				/>
			{/if}
		</div>
	</div>
</div>

<DeliveryDialog bind:open={dialogOpen} trip={editingTrip} />
<FeedstoFarm bind:open={dialogReleaseOpen} trip={editingTrip} />
