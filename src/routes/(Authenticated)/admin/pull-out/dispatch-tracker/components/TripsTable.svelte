<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { InboxIcon } from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/services/dispatch.service.ts';
	import SortHead from './SortHead.svelte';
	import TripRow from './TripRow.svelte';
	import { thCls, type SortDir, type SortKey } from '../dispatch-utils.ts';

	let {
		trips,
		expandedIds,
		sortKey,
		sortDir,
		hasFilters,
		onsort,
		ontoggle,
		onedit,
		onclear
	}: {
		trips: TrackedDispatch[];
		expandedIds: Set<string>;
		sortKey: SortKey;
		sortDir: SortDir;
		hasFilters: boolean;
		onsort: (key: SortKey) => void;
		ontoggle: (id: string) => void;
		onedit: (trip: TrackedDispatch) => void;
		onclear: () => void;
	} = $props();

	// Keep in sync with the number of <Table.Head> cells below.
	const COLS = 10;
</script>

<Table.Root>
	<Table.Header class="bg-stone-50/80">
		<Table.Row class="hover:bg-transparent">
			<Table.Head class="w-10"><span class="sr-only">Expand</span></Table.Head>
			<SortHead label="Truck / Trip" by="plate" {sortKey} {sortDir} {onsort} />
			<SortHead
				label="Driver"
				by="driver"
				{sortKey}
				{sortDir}
				{onsort}
				class="hidden md:table-cell"
			/>
			<SortHead
				label="Dispatched"
				by="date"
				{sortKey}
				{sortDir}
				{onsort}
				class="hidden sm:table-cell"
			/>
			<SortHead label="Status" by="status" {sortKey} {sortDir} {onsort} />
			<SortHead label="Load" by="load" {sortKey} {sortDir} {onsort} />
			<Table.Head class="{thCls} hidden lg:table-cell">Delivery</Table.Head>
			<SortHead
				label="Billing"
				by="due"
				{sortKey}
				{sortDir}
				{onsort}
				class="hidden xl:table-cell"
			/>
			<Table.Head class="{thCls} hidden xl:table-cell">Remarks</Table.Head>
			<Table.Head class="{thCls} text-right"><span class="sr-only">Actions</span></Table.Head>
		</Table.Row>
	</Table.Header>

	<Table.Body>
		{#each trips as trip (trip.id)}
			<TripRow {trip} open={expandedIds.has(trip.id)} {ontoggle} {onedit} cols={COLS} />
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
							<p class="font-semibold text-gray-900">No matching dispatches</p>
							<p class="mt-1 text-sm text-gray-500">
								Nothing fits the current search or filters. Try loosening them.
							</p>
							<Button variant="outline" class="mt-4" onclick={onclear}>Reset filters</Button>
						{:else}
							<p class="font-semibold text-gray-900">No dispatches yet</p>
							<p class="mt-1 text-sm text-gray-500">
								Dispatched trucks and their loads will show up here.
							</p>
						{/if}
					</div>
				</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>
