<script lang="ts">
	import { getPlanner } from './planner.svelte.ts';

	const planner = getPlanner();
</script>

{#if planner.remaining > 0 && planner.capacity > 0}
	{@const fit = planner.fitTruck}
	<section
		class="rounded-lg border border-red-200 bg-red-50/50 px-3.5 py-2.5"
		aria-label="If the truck is short"
	>
		<h2 class="text-xs font-semibold text-red-700">
			The truck is {planner.remaining} sacks short
		</h2>
		<ul class="mt-1.5 flex list-disc flex-col gap-1 pl-4 text-xs leading-snug text-stone-700">
			{#if fit}
				<li>
					{fit.fills
						? `Use ${fit.truck.id} (${fit.truck.capacity} sacks) to fill it.`
						: `Only ${planner.supplyable} sacks available. Use ${fit.truck.id} (${fit.truck.capacity} sacks).`}
					<button
						type="button"
						class="ml-1 font-medium text-red-600 underline underline-offset-2 hover:text-red-700"
						onclick={() => planner.selectTruck(fit.truck.id)}
					>
						Switch truck
					</button>
				</li>
			{/if}
			{#each planner.summary.filter((s) => s.short > 0) as s}
				<li>
					Order {s.short} missing {s.type} sacks elsewhere, or defer to next order.
				</li>
			{/each}
			<li>Adjust quantities manually in the Order column if warehouse capacity allows.</li>
			<li>Submit as is; remaining sacks stay scheduled for the next order.</li>
		</ul>
	</section>
{/if}
