<script lang="ts">
	import { CheckIcon } from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/server/services/dispatch.service.ts';
	import { progress } from '../dispatch-utils.ts';

	let { trip }: { trip: TrackedDispatch } = $props();

	const prog = $derived(progress(trip));
</script>

<div class="w-36">
	<div class="flex gap-1" role="img" aria-label="{prog.doneCount} of 4 steps done">
		{#each prog.steps as step (step.label)}
			<span
				title={step.label}
				class="h-1.5 flex-1 rounded-full {step.done ? 'bg-emerald-500' : 'bg-stone-200'}"
			></span>
		{/each}
	</div>
	<p class="mt-1.5 text-xs">
		{#if prog.next}
			<span class="text-gray-500">Next:</span>
			<span class="font-medium text-gray-700">{prog.next}</span>
		{:else}
			<span class="inline-flex items-center gap-1 font-medium text-emerald-700">
				<CheckIcon class="h-3 w-3" /> Complete
			</span>
		{/if}
	</p>
</div>
