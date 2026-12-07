<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedProducts.svelte -->
<script lang="ts">
	import type { FarmProductStock } from '#lib/types/farm-feeds.ts';
	import { fmt } from './farm-feeds-util.ts';

	let {
		products,
		compact = false,
		limit = 3
	}: {
		products: FarmProductStock[];
		/** Compact = short list for grid cards. Otherwise a full table. */
		compact?: boolean;
		limit?: number;
	} = $props();

	const shown = $derived(compact ? products.slice(0, limit) : products);
	const hidden = $derived(compact ? Math.max(products.length - limit, 0) : 0);
</script>

{#if products.length === 0}
	<p class="text-sm text-gray-500">No feed has been sent to this farm yet.</p>
{:else if compact}
	<ul class="space-y-1.5">
		{#each shown as p (p.feedProductId ?? p.productName)}
			<li class="flex items-center justify-between gap-2 text-xs">
				<span class="truncate text-gray-600">{p.productName}</span>
				<span class="shrink-0 font-semibold text-gray-900 tabular-nums">{fmt(p.netAtFarm)}</span>
			</li>
		{/each}
		{#if hidden > 0}
			<li class="text-[11px] text-gray-400">
				+{hidden} more {hidden === 1 ? 'product' : 'products'}
			</li>
		{/if}
	</ul>
{:else}
	<div class="overflow-x-auto rounded-lg border border-gray-200 bg-white">
		<table class="w-full min-w-[420px] text-sm">
			<thead class="bg-stone-50">
				<tr class="text-left text-xs font-semibold text-gray-500">
					<th class="px-3 py-2">Product</th>
					<th class="px-3 py-2 text-right">Delivered</th>
					<th class="hidden px-3 py-2 text-right">Sent back</th>
					<th class="px-3 py-2 text-right">Received</th>
					<th class="px-3 py-2 text-right">On the way</th>
				</tr>
			</thead>
			<tbody class="tabular-nums">
				{#each shown as p (p.feedProductId ?? p.productName)}
					<tr class="border-t border-gray-100">
						<td class="px-3 py-2 font-medium text-gray-900">{p.productName}</td>
						<td class="px-3 py-2 text-right text-gray-600">{fmt(p.deliveredBags)}</td>
						<td class="hidden px-3 py-2 text-right text-gray-500">
							{p.returnedBags > 0 ? fmt(p.returnedBags) : '—'}
						</td>
						<td class="px-3 py-2 text-right font-semibold text-emerald-700">{fmt(p.netAtFarm)}</td>
						<td class="px-3 py-2 text-right text-amber-700">
							{p.inTransitBags > 0 ? fmt(p.inTransitBags) : '—'}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
