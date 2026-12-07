<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { fmt } from './format.ts';
	import { getPlanner } from './planner.svelte.ts';

	const planner = getPlanner();
	const rowsById = $derived(
		Object.fromEntries(planner.groups.flatMap((g) => g.netRows.map((r) => [r.id, r])))
	);
</script>

{#if planner.priorityRows.length > 0}
	<section class="flex flex-col gap-3" aria-label="Prioritized lines">
		<div class="flex items-center justify-between">
			<div>
				<h2 class="font-medium">Prioritized lines</h2>
				<p class="text-xs text-muted-foreground">
					These lines get sacks first, in this order, ahead of the due-date order.
				</p>
			</div>
			<Button
				type="button"
				size="sm"
				variant="ghost"
				class="text-red-600 hover:bg-red-50 hover:text-red-700"
				onclick={() => planner.clearPriority()}
			>
				Clear all
			</Button>
		</div>

		<ol class="flex flex-col gap-1.5">
			{#each planner.priorityRows as id, i (id)}
				{@const r = rowsById[id]}
				{#if r}
					<li class="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">
						<span class="w-5 font-semibold text-red-600 tabular-nums">{i + 1}</span>
						<span class="font-medium">{r.farmName}</span>
						<span class="text-xs text-muted-foreground">
							{r.feedType} · {r.batchNumber} · due {fmt(r.dueDate)}
						</span>
						<span class="ml-auto text-xs text-muted-foreground tabular-nums">
							{planner.allocation[id] ?? 0} / {r.net} sacks
						</span>
						<span class="flex gap-1">
							<button
								type="button"
								class="px-1.5 disabled:opacity-30"
								aria-label="Move up"
								disabled={i === 0}
								onclick={() => planner.movePriority(id, -1)}>↑</button
							>
							<button
								type="button"
								class="px-1.5 disabled:opacity-30"
								aria-label="Move down"
								disabled={i === planner.priorityRows.length - 1}
								onclick={() => planner.movePriority(id, 1)}>↓</button
							>
							<button
								type="button"
								class="px-1.5 text-red-600"
								aria-label="Remove priority"
								onclick={() => planner.togglePriority(id)}>×</button
							>
						</span>
					</li>
				{/if}
			{/each}
		</ol>
	</section>
{/if}
