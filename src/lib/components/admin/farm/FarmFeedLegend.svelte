<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedLegend.svelte -->
<script lang="ts">
	import { InfoIcon } from '@lucide/svelte';

	let helpOpen = $state(false);
</script>

<div class="hidden border-b border-gray-100 bg-stone-50/60 px-4 py-2.5">
	<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-gray-600">
		<div class="flex flex-wrap items-center gap-x-4 gap-y-1">
			<span class="text-gray-500">Each bar is one farm's feed:</span>
			<span class="inline-flex items-center gap-1.5">
				<span class="h-2 w-2 rounded-full bg-emerald-500"></span>Received
			</span>
			<span class="inline-flex items-center gap-1.5">
				<span class="h-2 w-2 rounded-full bg-amber-400"></span>On the way
			</span>
			<span class="inline-flex items-center gap-1.5">
				<span class="h-2 w-2 rounded-full bg-stone-300"></span>Left to send
			</span>
		</div>

		<button
			type="button"
			class="inline-flex items-center gap-1 rounded-md font-medium text-gray-500 transition-colors hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
			aria-expanded={helpOpen}
			aria-controls="farm-feed-help"
			onclick={() => (helpOpen = !helpOpen)}
		>
			<InfoIcon class="h-3.5 w-3.5" />
			How is this counted?
		</button>
	</div>

	{#if helpOpen}
		<dl id="farm-feed-help" class="mt-3 grid gap-x-8 gap-y-2 text-xs text-gray-600 sm:grid-cols-2">
			<div>
				<dt class="font-semibold text-gray-800">Received</dt>
				<dd>Bags on trips with an arrival date, minus sacks sent back to the warehouse.</dd>
			</div>
			<div>
				<dt class="font-semibold text-gray-800">On the way</dt>
				<dd>Bags on trips that have been dispatched but have no arrival date yet.</dd>
			</div>
			<div>
				<dt class="font-semibold text-gray-800">Left to send</dt>
				<dd>Bags in the feed budget that are not loaded on a truck yet.</dd>
			</div>
			<div>
				<dt class="font-semibold text-gray-800">Not counted</dt>
				<dd>Draft and cancelled trips. The bar uses bags delivered before returns.</dd>
			</div>
		</dl>
	{/if}
</div>
