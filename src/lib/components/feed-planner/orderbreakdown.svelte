<script lang="ts">
	import { fmt } from './format.ts';
	import { getPlanner } from './planner.svelte.ts';
	import type { FeedGroup } from './types.ts';

	let { group }: { group: FeedGroup } = $props();

	const planner = getPlanner();
	const rows = $derived(group.netRows.filter((r) => r.net > 0).sort(planner.compareRows));

	$effect(() => {
		console.log(rows);
	});
</script>

<tr class="border-b bg-muted/30">
	<td colspan="7" class="px-4 py-3">
		<table class="w-full text-sm">
			<thead class="text-left text-xs text-muted-foreground">
				<tr>
					<th class="py-1 pr-3 font-normal">Due</th>
					<th class="py-1 pr-3 font-normal">Farm and batch</th>
					<th class="py-1 pr-3 text-right font-normal">Placement</th>
					<th class="py-1 pr-3 text-right font-normal">Net need</th>
					<th class="py-1 pr-3 text-right font-normal">In this order</th>
					<th class="py-1 pr-3 font-normal"></th>
					<th class="py-1 text-right font-normal">Priority</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as r (r.id)}
					{@const a = planner.allocation[r.id] ?? 0}
					{@const rank = planner.priorityRows.indexOf(r.id)}
					<tr class="border-t {rank !== -1 ? 'bg-red-50/60' : ''}">
						<td class="py-1.5 pr-3 tabular-nums">{fmt(r.dueDate)}</td>
						<td class="py-1.5 pr-3">
							{r.farmName}
							<span class="text-xs text-muted-foreground">{r.batchNumber} ({r.feedName})</span>
						</td>
						<td class="py-1.5 pr-3 text-right tabular-nums">{r.gross}</td>
						<td class="py-1.5 pr-3 text-right tabular-nums">{r.net}</td>
						<td class="py-1.5 pr-3 text-right font-medium tabular-nums">{a}</td>
						<td class="py-1.5 pr-3 text-xs">
							{#if r.dueDate < planner.deliveryDate}
								<span class="font-medium text-red-600">Overdue</span>
							{:else if a > 0 && r.dueDate > planner.deliveryDate}
								<span class="text-muted-foreground">Early</span>
							{:else if a < r.net}
								<span class="text-muted-foreground">Not covered</span>
							{/if}
						</td>
						<td class="py-1.5 text-right">
							<button
								type="button"
								onclick={() => planner.togglePriority(r.id)}
								class="rounded-full border px-2.5 py-0.5 text-xs transition-colors
									{rank !== -1 ? 'border-red-600 bg-red-600 text-white' : 'hover:border-red-300 hover:bg-red-50'}"
							>
								{rank !== -1 ? `#${rank + 1} ×` : 'Prioritize'}
							</button>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</td>
</tr>
