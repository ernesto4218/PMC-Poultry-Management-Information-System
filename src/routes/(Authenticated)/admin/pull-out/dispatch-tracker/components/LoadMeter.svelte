<script lang="ts">
	import { AlertTriangleIcon } from '@lucide/svelte';
	import { meter } from '../dispatch-utils.ts';

	let { total, capacity }: { total: number; capacity: number } = $props();

	// The bar scales to whichever is larger (load or capacity), so an overloaded
	// truck visibly runs past its capacity mark.
	const m = $derived(meter(total, capacity));
	const over = $derived(m.over > 0);
</script>

<div class="w-40">
	<div class="mb-1 flex items-baseline justify-between gap-2">
		<span class="font-mono text-sm font-bold {over ? 'text-red-700' : 'text-gray-900'}">
			{total.toLocaleString()}
			<span class="text-xs font-normal text-gray-500">/ {capacity.toLocaleString()}</span>
		</span>
		<span
			class="inline-flex items-center gap-1 font-mono text-[11px] font-semibold {over
				? 'text-red-700'
				: 'text-gray-500'}"
		>
			{#if over}
				<AlertTriangleIcon class="h-3 w-3" />
				+{m.over.toLocaleString()}
			{:else}
				{m.pct}%
			{/if}
		</span>
	</div>
	<div
		class="relative h-1.5 w-full overflow-hidden rounded-full bg-stone-100"
		role="img"
		aria-label="{m.pct}% of truck capacity"
	>
		<div
			class="absolute inset-y-0 left-0 rounded-full {over
				? 'bg-red-600'
				: m.pct > 90
					? 'bg-amber-500'
					: 'bg-emerald-500'}"
			style="width: {m.within}%"
		></div>
		{#if over}
			<div
				class="absolute inset-y-0 bg-[repeating-linear-gradient(45deg,#dc2626_0_3px,#fca5a5_3px_6px)]"
				style="left: {m.within}%; width: {m.overWidth}%"
			></div>
			<div class="absolute inset-y-0 w-0.5 bg-white" style="left: calc({m.capMark}% - 1px)"></div>
		{/if}
	</div>
</div>
