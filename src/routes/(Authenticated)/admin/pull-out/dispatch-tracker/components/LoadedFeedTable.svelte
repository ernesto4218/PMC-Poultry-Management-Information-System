<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { PencilLineIcon } from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/server/services/dispatch.service.ts';
	import { pillCls, thCls } from '../dispatch-utils.ts';

	let {
		trip,
		onedit
	}: {
		trip: TrackedDispatch;
		/** Optional — hide the "Edit details" button when used inside a dialog. */
		onedit?: (trip: TrackedDispatch) => void;
	} = $props();
</script>

<div class="overflow-hidden rounded-xl border border-gray-200 bg-white">
	<div class="flex items-center justify-between border-b border-gray-100 px-4 py-2.5">
		<h4 class="text-sm font-semibold text-gray-900">
			Loaded feed
			<span class="ml-1 font-mono text-xs font-normal text-gray-400">{trip.items.length}</span>
		</h4>
		{#if onedit}
			<Button
				variant="ghost"
				size="sm"
				class="h-7 text-xs font-semibold text-red-700 hover:bg-red-50 hover:text-red-800"
				onclick={() => onedit(trip)}
			>
				<PencilLineIcon class="mr-1.5 h-3.5 w-3.5" />
				Edit details
			</Button>
		{/if}
	</div>

	{#if trip.items.length === 0}
		<p class="px-4 py-6 text-center text-sm text-gray-500">No load lines recorded for this trip.</p>
	{:else}
		<Table.Root>
			<Table.Header>
				<Table.Row class="hover:bg-transparent">
					<Table.Head class="{thCls} h-9">Farm</Table.Head>
					<Table.Head class="{thCls} h-9">Batch</Table.Head>
					<Table.Head class="{thCls} h-9">Feed</Table.Head>
					<Table.Head class="{thCls} hidden h-9 md:table-cell">Stock source</Table.Head>
					<Table.Head class="{thCls} h-9 text-right">Bags loaded</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each trip.items as item (item.id)}
					{@const diff = item.loadedQty - item.scheduledQty}
					<Table.Row>
						<Table.Cell class="py-2">
							<span class="font-semibold text-gray-900">
								{item.farmName || '—'}
								{#if item.farmCode}
									<Badge variant="secondary" class="ml-2">{item.farmCode}</Badge>
								{/if}
							</span>
						</Table.Cell>
						<Table.Cell class="py-2 font-mono text-xs text-gray-700">
							{item.batchNumber || '—'}
						</Table.Cell>
						<Table.Cell class="py-2 text-sm font-medium text-gray-900">
							{item.feedName}
						</Table.Cell>
						<Table.Cell class="hidden py-2 text-xs text-gray-600 md:table-cell">
							{#if item.supplierName || item.productName}
								{[item.supplierName, item.productName].filter(Boolean).join(' · ')}
							{:else}
								<span class="text-gray-400">—</span>
							{/if}
						</Table.Cell>
						<Table.Cell class="py-2 text-right whitespace-nowrap">
							<span class="font-mono text-sm font-bold text-gray-900">
								{item.loadedQty.toLocaleString()}
							</span>
							<span class="font-mono text-xs text-gray-400">
								/ {item.scheduledQty.toLocaleString()}
							</span>
							{#if diff < 0}
								<span class="{pillCls} ml-2 bg-amber-50 text-amber-700 ring-amber-200">
									{Math.abs(diff).toLocaleString()} short
								</span>
							{:else if diff > 0}
								<span class="{pillCls} ml-2 bg-red-50 text-red-700 ring-red-200">
									{diff.toLocaleString()} extra
								</span>
							{/if}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	{/if}
</div>
