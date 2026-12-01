<script lang="ts">
	import { TruckIcon, PackageIcon, PackageCheckIcon, BanknoteIcon } from '@lucide/svelte';
	import StatCard from './StatCard.svelte';
	import { formatPeso, type TripStats } from '../dispatch-utils.ts';

	let { stats }: { stats: TripStats } = $props();
</script>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
	<StatCard label="Trips" value={stats.totalTrips} icon={TruckIcon} tint="bg-red-50 text-red-700">
		{#if stats.over > 0}
			<span class="font-medium text-red-700">{stats.over} over capacity</span>
		{:else}
			All within truck capacity
		{/if}
	</StatCard>

	<StatCard
		label="Bags loaded"
		value={stats.totalBags.toLocaleString()}
		icon={PackageIcon}
		tint="bg-blue-50 text-blue-700"
	>
		Across all active trips
	</StatCard>

	<StatCard
		label="Awaiting arrival"
		value={stats.awaiting}
		icon={PackageCheckIcon}
		tint="bg-sky-50 text-sky-700"
	>
		Dispatched, no arrival date yet
	</StatCard>

	<StatCard
		label="Billed"
		value={formatPeso(stats.billed)}
		icon={BanknoteIcon}
		tint="bg-emerald-50 text-emerald-700"
	>
		{#if stats.pastDue > 0}
			<span class="font-medium text-red-700">{stats.pastDue} past due date</span>
		{:else}
			Nothing past its due date
		{/if}
	</StatCard>
</div>
