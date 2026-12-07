<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getPlanner } from './planner.svelte.ts';
	import OrderTableRow from './ordertablerow.svelte';

	const planner = getPlanner();

	let expanded = $state<string | null>(null);
	const toggle = (type: string) => (expanded = expanded === type ? null : type);
</script>

<section aria-label="Proposed order">
	<div class="mb-1.5 flex items-center justify-between">
		<h2 class="text-xs font-semibold text-stone-700">Proposed order</h2>
		<Button
			type="button"
			size="sm"
			variant="ghost"
			class="h-6 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
			onclick={() => planner.resetOverrides()}
			disabled={!planner.forecastStale}
		>
			Reset to suggestion
		</Button>
	</div>

	<div class="overflow-x-auto rounded-lg border bg-white">
		<table class="w-full text-xs">
			<thead class="border-b bg-stone-50/70 text-left text-[11px] text-muted-foreground">
				<tr>
					<th class="px-3 py-1.5 font-medium">Feed</th>
					<th class="px-2.5 py-1.5 text-right font-medium">To deliver</th>
					<th class="px-2.5 py-1.5 text-right font-medium">Warehouse</th>
					<th class="px-2.5 py-1.5 text-right font-medium">Net need</th>
					<th class="px-2.5 py-1.5 text-right font-medium">Supplier has</th>
					<th class="px-2.5 py-1.5 text-right font-medium">Order</th>
					<th class="px-3 py-1.5 font-medium">Status</th>
				</tr>
			</thead>
			<tbody>
				{#each planner.groups as group (group.type)}
					<OrderTableRow
						{group}
						expanded={expanded === group.type}
						ontoggle={() => toggle(group.type)}
					/>
				{/each}
			</tbody>
			<tfoot>
				<tr class="border-t bg-muted/40 font-medium">
					<td class="px-3 py-1.5" colspan="5">Total</td>
					<td class="px-2.5 py-1.5 text-right tabular-nums">{planner.total}</td>
					<td class="px-3 py-1.5 text-muted-foreground tabular-nums">of {planner.capacity}</td>
				</tr>
			</tfoot>
		</table>
	</div>
</section>
