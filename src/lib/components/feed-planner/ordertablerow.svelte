<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.ts';
	import { feedStatus } from './logic.ts';
	import { getPlanner } from './planner.svelte.ts';
	import OrderBreakdown from './orderbreakdown.svelte';
	import type { FeedGroup } from './types.ts';

	let { group, expanded, ontoggle }: { group: FeedGroup; expanded: boolean; ontoggle: () => void } =
		$props();

	const planner = getPlanner();

	const qty = $derived(planner.quantities[group.type] ?? 0);
	const supplierHas = $derived(planner.supplierStock[group.type]);
	const overSupplier = $derived(supplierHas != null && qty > supplierHas);
	const status = $derived(feedStatus(planner.summaryByType[group.type]));
</script>

<tr class="border-b last:border-0">
	<td class="px-4 py-3">
		<button
			type="button"
			class="flex items-center gap-2 font-medium hover:text-red-600"
			onclick={ontoggle}
			aria-expanded={expanded}
		>
			<span class="w-3 text-muted-foreground">{expanded ? '−' : '+'}</span>
			{group.type}
		</button>
	</td>
	<td class="px-3 py-3 text-right tabular-nums">{group.remaining}</td>
	<td class="px-3 py-3 text-right tabular-nums">{group.warehouse}</td>
	<td class="px-3 py-3 text-right font-medium tabular-nums">{group.totalNet}</td>
	<td class="px-3 py-3 text-right">
		<Input
			type="number"
			min="0"
			placeholder="Unknown"
			class="ml-auto h-8 w-24 text-right tabular-nums"
			value={supplierHas ?? ''}
			oninput={(e) => planner.setSupplierStock(group.type, e.currentTarget.value)}
			aria-label="{group.type} sacks the supplier has"
		/>
	</td>
	<td class="px-3 py-3 text-right">
		<Input
			type="number"
			min="0"
			class="ml-auto h-8 w-24 text-right font-semibold tabular-nums focus-visible:ring-red-500
				{overSupplier ? 'border-red-500' : ''}"
			value={qty}
			oninput={(e) => planner.setQty(group.type, e.currentTarget.value)}
			aria-label="{group.type} sacks to order"
		/>
	</td>
	<td class="px-4 py-3">
		<div class="flex flex-wrap gap-x-3 gap-y-1 text-xs">
			{#each status as s}
				<span class={s.bad ? 'font-medium text-red-600' : 'text-muted-foreground'}>{s.text}</span>
			{/each}
		</div>
	</td>
</tr>

{#if expanded}
	<OrderBreakdown {group} />
{/if}
