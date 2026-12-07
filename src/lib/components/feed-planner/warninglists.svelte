<script lang="ts">
	import { getPlanner } from './planner.svelte.ts';

	const planner = getPlanner();
</script>

{#if planner.warnings.length > 0}
	<section aria-label="Things to check">
		<h2 class="mb-2 font-medium">Things to check</h2>
		<ul class="flex flex-col gap-1.5 text-sm">
			{#each planner.warnings as w}
				<li class="flex gap-2 {w.bad ? 'text-red-700' : 'text-muted-foreground'}">
					<span
						class="mt-2 size-1.5 shrink-0 rounded-full {w.bad
							? 'bg-red-600'
							: 'bg-muted-foreground/50'}"
					></span>
					{w.text}
				</li>
			{/each}
		</ul>
	</section>
{/if}
