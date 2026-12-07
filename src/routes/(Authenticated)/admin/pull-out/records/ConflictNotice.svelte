<script lang="ts">
	import { AlertTriangleIcon } from '@lucide/svelte';
	import type { DispatchConflicts } from '#lib/server/services/trucks.services.ts';

	let {
		conflicts,
		confirmed = $bindable(false)
	}: { conflicts: DispatchConflicts; confirmed?: boolean } = $props();
</script>

<div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
	<p class="flex items-center gap-2 font-semibold">
		<AlertTriangleIcon class="h-4 w-4" /> Unfinished trip found
	</p>

	<ul class="mt-2 space-y-1 text-xs">
		{#each conflicts.truckTrips as t (t.id)}
			<li>
				<span class="font-mono font-semibold">{t.plateNumber}</span> is still on trip
				<span class="font-mono">{t.tripCode}</span>
				{#if t.driverName}with {t.driverName}{/if}.
			</li>
		{/each}
		{#each conflicts.driverTrips as t (t.id)}
			<li>
				{t.driverName} is still on trip <span class="font-mono">{t.tripCode}</span>
				in {t.plateNumber}.
			</li>
		{/each}
	</ul>

	<label class="mt-3 flex cursor-pointer items-start gap-2 text-xs font-medium">
		<input type="checkbox" bind:checked={confirmed} class="mt-0.5 accent-red-700" />
		I've checked, dispatch anyway (the earlier trip was already completed or will be).
	</label>
</div>
