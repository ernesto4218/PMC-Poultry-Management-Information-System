<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedKpis.svelte -->
<script lang="ts">
	import {
		PackageCheckIcon,
		TruckIcon,
		ClipboardListIcon,
		TriangleAlertIcon,
		CircleCheckIcon
	} from '@lucide/svelte';
	import type { FarmFeedOverview, StatusFilter } from '#lib/types/farm-feeds.ts';
	import { farmStatus, fmt } from './farm-feeds-util.ts';

	let {
		farms,
		onselect
	}: {
		farms: FarmFeedOverview[];
		onselect: (status: StatusFilter) => void;
	} = $props();

	const t = $derived.by(() => {
		let received = 0;
		let transit = 0;
		let left = 0;
		let farmsExpecting = 0;
		let needsFeed = 0;
		for (const f of farms) {
			received += f.netAtFarm;
			transit += f.inTransitBags;
			left += f.toDeliverBags;
			if (f.inTransitBags > 0) farmsExpecting++;
			if (farmStatus(f) === 'needs-feed') needsFeed++;
		}
		return { received, transit, left, farmsExpecting, needsFeed };
	});
</script>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
	<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<div class="flex items-start justify-between">
			<div>
				<p class="text-sm font-medium text-gray-500">Received at farms</p>
				<p class="mt-2 text-3xl font-bold text-gray-900 tabular-nums">{fmt(t.received)}</p>
			</div>
			<div class="rounded-lg bg-emerald-50 p-2 text-emerald-700">
				<PackageCheckIcon class="h-5 w-5" />
			</div>
		</div>
		<p class="mt-2 text-xs text-gray-500">Bags delivered, minus sacks sent back</p>
	</div>

	<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<div class="flex items-start justify-between">
			<div>
				<p class="text-sm font-medium text-gray-500">On the way</p>
				<p class="mt-2 text-3xl font-bold text-gray-900 tabular-nums">{fmt(t.transit)}</p>
			</div>
			<div class="rounded-lg bg-amber-50 p-2 text-amber-700">
				<TruckIcon class="h-5 w-5" />
			</div>
		</div>
		<p class="mt-2 text-xs text-gray-500">
			{t.farmsExpecting === 0
				? 'No trucks on the road'
				: `${t.farmsExpecting} ${t.farmsExpecting === 1 ? 'farm is' : 'farms are'} expecting a delivery`}
		</p>
	</div>

	<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
		<div class="flex items-start justify-between">
			<div>
				<p class="text-sm font-medium text-gray-500">Left to send</p>
				<p class="mt-2 text-3xl font-bold text-gray-900 tabular-nums">{fmt(t.left)}</p>
			</div>
			<div class="rounded-lg bg-stone-100 p-2 text-stone-600">
				<ClipboardListIcon class="h-5 w-5" />
			</div>
		</div>
		<p class="mt-2 text-xs text-gray-500">In the budget, not loaded on a truck yet</p>
	</div>

	{#if t.needsFeed > 0}
		<div class="rounded-xl border border-red-200 bg-red-50/50 p-4 shadow-sm">
			<div class="flex items-start justify-between">
				<div>
					<p class="text-sm font-medium text-red-800">Farms needing feed</p>
					<p class="mt-2 text-3xl font-bold text-red-700 tabular-nums">{t.needsFeed}</p>
				</div>
				<div class="rounded-lg bg-red-100 p-2 text-red-700">
					<TriangleAlertIcon class="h-5 w-5" />
				</div>
			</div>
			<p class="mt-2 text-xs text-red-800/80">Feed left to send and no truck on the road</p>
			<button
				type="button"
				class="mt-2 rounded text-xs font-semibold text-red-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
				onclick={() => onselect('needs-feed')}
			>
				Show these farms
			</button>
		</div>
	{:else}
		<div class="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
			<div class="flex items-start justify-between">
				<div>
					<p class="text-sm font-medium text-emerald-800">Farms needing feed</p>
					<p class="mt-2 text-3xl font-bold text-emerald-700 tabular-nums">0</p>
				</div>
				<div class="rounded-lg bg-emerald-100 p-2 text-emerald-700">
					<CircleCheckIcon class="h-5 w-5" />
				</div>
			</div>
			<p class="mt-2 text-xs text-emerald-800/80">No farm is waiting without a truck on the way</p>
		</div>
	{/if}
</div>
