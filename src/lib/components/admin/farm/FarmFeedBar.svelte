<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedBar.svelte -->
<script lang="ts">
	import type { FarmFeedOverview } from '#lib/types/farm-feeds.ts';
	import { fmt, receivedPct } from './farm-feeds-util.ts';

	let {
		farm,
		size = 'md',
		showText = true
	}: {
		farm: FarmFeedOverview;
		size?: 'sm' | 'md';
		showText?: boolean;
	} = $props();

	const total = $derived(farm.deliveredBags + farm.inTransitBags + farm.toDeliverBags);
	const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);
	const label = $derived(
		total === 0
			? 'No feed budgeted or sent yet'
			: `Received ${fmt(farm.deliveredBags)}, on the way ${fmt(farm.inTransitBags)}, left to send ${fmt(farm.toDeliverBags)}`
	);
</script>

<div class="w-full">
	<div
		role="img"
		aria-label={label}
		title={label}
		class="flex w-full overflow-hidden rounded-full bg-stone-100 {size === 'sm'
			? 'h-1.5'
			: 'h-2.5'}"
	>
		{#if total > 0}
			<div
				class="bg-emerald-500 transition-all duration-300"
				style="width: {pct(farm.deliveredBags)}%"
			></div>
			<div
				class="bg-amber-400 transition-all duration-300"
				style="width: {pct(farm.inTransitBags)}%"
			></div>
			<div
				class="bg-stone-300 transition-all duration-300"
				style="width: {pct(farm.toDeliverBags)}%"
			></div>
		{/if}
	</div>
	{#if showText}
		<p class="mt-1 text-[11px] text-gray-500">
			{#if total === 0}
				Nothing budgeted yet
			{:else}
				{receivedPct(farm)}% received
			{/if}
		</p>
	{/if}
</div>
