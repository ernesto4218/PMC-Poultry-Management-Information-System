<script lang="ts">
	import { getPlanner } from './planner.svelte.ts';

	const planner = getPlanner();
</script>

<div class="rounded-lg border bg-white px-3.5 py-2.5">
	<div class="mb-1.5 flex items-baseline justify-between gap-2">
		<div class="flex items-baseline gap-1.5">
			<span class="text-xl font-semibold tabular-nums">{planner.total}</span>
			<span class="text-xs text-muted-foreground tabular-nums">/ {planner.capacity} sacks</span>
		</div>
		<span
			class="text-xs font-medium {planner.remaining === 0 ? 'text-foreground' : 'text-red-600'}"
		>
			{planner.remaining === 0
				? 'Truck is full'
				: planner.remaining < 0
					? `Over by ${-planner.remaining}`
					: `Short by ${planner.remaining}`}
		</span>
	</div>
	<div
		class="h-1.5 overflow-hidden rounded-full bg-muted"
		role="progressbar"
		aria-valuemin={0}
		aria-valuemax={planner.capacity}
		aria-valuenow={planner.total}
	>
		<div
			class="h-full rounded-full bg-red-600 transition-[width] duration-300"
			style="width: {planner.fillPct}%"
		></div>
	</div>
</div>
