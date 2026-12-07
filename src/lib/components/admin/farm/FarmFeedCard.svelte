<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedCard.svelte -->
<script lang="ts">
	import type { FarmFeedOverview } from '#lib/types/farm-feeds.ts';
	import FarmFeedProducts from './FarmFeedProducts.svelte';
	import FarmFeedBar from './FarmFeedBar.svelte';
	import FarmFeedStatusBadge from './FarmFeedStatusBadge.svelte';
	import { farmStatus, fmt, typeBadgeClass } from './farm-feeds-util.ts';

	let { farm }: { farm: FarmFeedOverview } = $props();

	const needsFeed = $derived(farmStatus(farm) === 'needs-feed');
</script>

<div
	class="rounded-xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md {needsFeed
		? 'border-red-200'
		: 'border-gray-200'}"
>
	<div class="flex items-start justify-between gap-2">
		<div class="min-w-0">
			<div class="flex flex-wrap items-center gap-1.5">
				{#if farm.farmType}
					<span
						class="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ring-1 ring-inset {typeBadgeClass(
							farm.farmType
						)}"
					>
						{farm.farmType}
					</span>
				{/if}
				<span class="font-mono text-[11px] text-gray-500">{farm.farmCode}</span>
			</div>
			<h3 class="mt-2 truncate text-base font-bold text-gray-900">{farm.farmName}</h3>
		</div>
		<FarmFeedStatusBadge {farm} />
	</div>

	<div class="mt-4">
		<p class="text-xs text-gray-500">Received at farm</p>
		<p class="text-3xl font-bold text-gray-900 tabular-nums">{fmt(farm.netAtFarm)}</p>
		<div class="mt-2"><FarmFeedBar {farm} /></div>
	</div>

	<div class="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3">
		<div>
			<p class="text-xs text-gray-500">On the way</p>
			<p
				class="mt-0.5 text-sm font-bold tabular-nums {farm.inTransitBags > 0
					? 'text-amber-700'
					: 'text-gray-300'}"
			>
				{farm.inTransitBags > 0 ? fmt(farm.inTransitBags) : '—'}
			</p>
		</div>
		<div>
			<p class="text-xs text-gray-500">Left to send</p>
			<p
				class="mt-0.5 text-sm font-bold tabular-nums {needsFeed
					? 'text-red-700'
					: farm.toDeliverBags > 0
						? 'text-gray-700'
						: 'text-gray-300'}"
			>
				{farm.toDeliverBags > 0 ? fmt(farm.toDeliverBags) : '—'}
			</p>
		</div>
	</div>

	<div class="mt-3 border-t border-gray-100 pt-3">
		<p class="mb-2 text-xs text-gray-500">Received by product</p>
		<FarmFeedProducts products={farm.products} compact />
	</div>
</div>
