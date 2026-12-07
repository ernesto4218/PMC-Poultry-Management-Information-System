<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedTable.svelte -->
<script lang="ts">
	import {
		ChevronDownIcon,
		ChevronRightIcon,
		ArrowUpIcon,
		ArrowDownIcon,
		ArrowUpDownIcon
	} from '@lucide/svelte';
	import { slide } from 'svelte/transition';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import type { FarmFeedOverview, SortDir, SortKey, StatusFilter } from '#lib/types/farm-feeds.ts';
	import FarmFeedProducts from './FarmFeedProducts.svelte';
	import FarmFeedEmpty from './FarmFeedEmpty.svelte';
	import FarmFeedBar from './FarmFeedBar.svelte';
	import FarmFeedStatusBadge from './FarmFeedStatusBadge.svelte';
	import { farmStatus, farmSummary, fmt, typeBadgeClass } from './farm-feeds-util.ts';

	let {
		rows,
		sortKey,
		sortDir,
		hasFilters,
		statusFilter,
		ontoggleSort,
		onclear
	}: {
		rows: FarmFeedOverview[];
		sortKey: SortKey;
		sortDir: SortDir;
		hasFilters: boolean;
		statusFilter: StatusFilter;
		ontoggleSort: (key: SortKey) => void;
		onclear: () => void;
	} = $props();

	let expanded = $state<Record<string, boolean>>({});

	const allOpen = $derived(rows.length > 0 && rows.every((r) => expanded[r.farmId]));
	const reduceMotion =
		typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function toggle(id: string) {
		expanded[id] = !expanded[id];
	}

	function toggleAll() {
		const next = !allOpen;
		for (const r of rows) expanded[r.farmId] = next;
	}

	function ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
		if (sortKey !== key) return 'none';
		return sortDir === 'asc' ? 'ascending' : 'descending';
	}

	const thCls = 'text-xs font-semibold text-gray-500';
	const sortBtn =
		'inline-flex items-center gap-1 rounded transition-colors hover:text-gray-800 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none';
</script>

{#snippet sortIcon(key: SortKey)}
	{#if sortKey === key}
		{#if sortDir === 'asc'}
			<ArrowUpIcon class="h-3 w-3" />
		{:else}
			<ArrowDownIcon class="h-3 w-3" />
		{/if}
	{:else}
		<ArrowUpDownIcon class="h-3 w-3 opacity-40" />
	{/if}
{/snippet}

<Table.Root>
	<Table.Header class="bg-stone-50">
		<Table.Row class="hover:bg-transparent">
			<Table.Head class={thCls}>
				<div class="flex items-center gap-3">
					<button
						type="button"
						class={sortBtn}
						onclick={() => ontoggleSort('name')}
						aria-sort={ariaSort('name')}
					>
						Farm
						{@render sortIcon('name')}
					</button>
					{#if rows.length > 0}
						<button
							type="button"
							class="rounded text-[11px] font-medium text-red-700 hover:underline focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
							onclick={toggleAll}
						>
							{allOpen ? 'Collapse all' : 'Expand all'}
						</button>
					{/if}
				</div>
			</Table.Head>
			<Table.Head class={thCls}>
				<button
					type="button"
					class={sortBtn}
					onclick={() => ontoggleSort('status')}
					aria-sort={ariaSort('status')}
				>
					Status
					{@render sortIcon('status')}
				</button>
			</Table.Head>
			<Table.Head class="{thCls} hidden w-[24%] md:table-cell">Feed progress</Table.Head>
			<Table.Head class="{thCls} hidden text-right lg:table-cell">
				<button
					type="button"
					class={sortBtn}
					onclick={() => ontoggleSort('net')}
					aria-sort={ariaSort('net')}
				>
					Received
					{@render sortIcon('net')}
				</button>
			</Table.Head>
			<Table.Head class="{thCls} hidden text-right lg:table-cell">
				<button
					type="button"
					class={sortBtn}
					onclick={() => ontoggleSort('transit')}
					aria-sort={ariaSort('transit')}
				>
					On the way
					{@render sortIcon('transit')}
				</button>
			</Table.Head>
			<Table.Head class="{thCls} hidden text-right lg:table-cell">
				<button
					type="button"
					class={sortBtn}
					onclick={() => ontoggleSort('todeliver')}
					aria-sort={ariaSort('todeliver')}
				>
					Left to send
					{@render sortIcon('todeliver')}
				</button>
			</Table.Head>
		</Table.Row>
	</Table.Header>

	<Table.Body>
		{#each rows as row (row.farmId)}
			{@const open = !!expanded[row.farmId]}
			<Table.Row
				class="cursor-pointer transition-colors hover:bg-amber-50/40 {open ? 'bg-amber-50/30' : ''}"
				onclick={() => toggle(row.farmId)}
			>
				<Table.Cell>
					<div class="flex items-start gap-2">
						<button
							type="button"
							class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-amber-100 hover:text-amber-800 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
							aria-expanded={open}
							aria-label="{open ? 'Hide' : 'Show'} products for {row.farmName}"
						>
							{#if open}
								<ChevronDownIcon class="h-4 w-4" />
							{:else}
								<ChevronRightIcon class="h-4 w-4" />
							{/if}
						</button>
						<div class="min-w-0">
							<div class="flex flex-wrap items-center gap-1.5">
								<span class="font-semibold text-gray-900">{row.farmName}</span>
								<Badge variant="secondary">{row.farmCode}</Badge>
								{#if row.farmType}
									<span
										class="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ring-1 ring-inset {typeBadgeClass(
											row.farmType
										)}"
									>
										{row.farmType}
									</span>
								{/if}
							</div>
							<p class="mt-1 text-xs text-gray-500">
								{row.products.length}
								{row.products.length === 1 ? 'product' : 'products'} delivered
							</p>
							<!-- Small screens: show progress under the name -->
							<div class="mt-2 md:hidden">
								<FarmFeedBar farm={row} size="sm" />
							</div>
						</div>
					</div>
				</Table.Cell>

				<Table.Cell><FarmFeedStatusBadge farm={row} /></Table.Cell>

				<Table.Cell class="hidden md:table-cell"><FarmFeedBar farm={row} /></Table.Cell>

				<Table.Cell
					class="hidden text-right text-sm font-semibold text-emerald-700 tabular-nums lg:table-cell"
				>
					{fmt(row.netAtFarm)}
				</Table.Cell>
				<Table.Cell class="hidden text-right text-sm tabular-nums lg:table-cell">
					{#if row.inTransitBags > 0}
						<span class="font-semibold text-amber-700">{fmt(row.inTransitBags)}</span>
					{:else}
						<span class="text-gray-300">—</span>
					{/if}
				</Table.Cell>
				<Table.Cell class="hidden text-right text-sm tabular-nums lg:table-cell">
					{#if row.toDeliverBags > 0}
						<span
							class="font-semibold {farmStatus(row) === 'needs-feed'
								? 'text-red-700'
								: 'text-gray-700'}"
						>
							{fmt(row.toDeliverBags)}
						</span>
					{:else}
						<span class="text-gray-300">—</span>
					{/if}
				</Table.Cell>
			</Table.Row>

			{#if open}
				<Table.Row class="bg-stone-50/70 hover:bg-stone-50/70">
					<Table.Cell colspan={6} class="py-0">
						<div class="py-4 pl-8" transition:slide={{ duration: reduceMotion ? 0 : 150 }}>
							<p class="mb-3 text-sm font-medium text-gray-700">{farmSummary(row)}</p>
							<FarmFeedProducts products={row.products} />
						</div>
					</Table.Cell>
				</Table.Row>
			{/if}
		{:else}
			<Table.Row class="hover:bg-transparent">
				<Table.Cell colspan={6} class="py-16">
					<FarmFeedEmpty {hasFilters} {statusFilter} {onclear} />
				</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>
