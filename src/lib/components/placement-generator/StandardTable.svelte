<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { computeAmount } from '#lib/utils/particular-amount.ts';
	import { PARTICULAR_CATEGORIES } from '#lib/types/particulars.ts';
	import {
		formatNumber,
		formatCurrency,
		formatDateShort,
		addDaysToDate,
		formatPerChick
	} from '#lib/utils/format.ts';
	import { tableRoot, tableWrap, th, thFirst, tdBase, tdFirst, tfBase } from './styles.ts';
	import { getComputationBasis } from '#lib/utils/computation-basis.ts';

	let {
		items,
		vitamins = [],
		vitaminsCategory = null,
		dateSet,
		feeds: _feeds,
		categoryTotals,
		grandTotal,
		birdcount,
		totalPerChick: _totalPerChick,
		type
	}: {
		items: any[];
		vitamins?: any[];
		vitaminsCategory?: string | null;
		dateSet: string;
		feeds?: any;
		categoryTotals: Record<string, number>;
		grandTotal: number;
		birdcount: number;
		totalPerChick?: number;
		type: string;
	} = $props();

	const basis = $derived(getComputationBasis(type, birdcount));
	const birdsFor = (c: string) => (c.toUpperCase() === 'ADVANCES' ? basis.midVolume : birdcount);

	const perChickByCategory = $derived.by(() => {
		const out: Record<string, number> = {};
		for (const c of PARTICULAR_CATEGORIES) {
			const birds = birdsFor(c);
			out[c] = birds > 0 ? (categoryTotals[c] ?? 0) / birds : 0;
		}
		return out;
	});

	const grandPerChick = $derived(
		PARTICULAR_CATEGORIES.reduce((s, c) => s + perChickByCategory[c], 0)
	);
</script>

<div class={tableWrap}>
	<Table.Root class={tableRoot}>
		<Table.Header>
			<Table.Row class="border-0 hover:bg-transparent">
				<Table.Head class="{thFirst} w-36 text-center">DATE</Table.Head>

				<Table.Head class="{th} min-w-56 text-left">PARTICULARS</Table.Head>

				<Table.Head class="{th} text-right">QTY</Table.Head>
				<Table.Head class="{th} text-right">PRICE</Table.Head>
				<Table.Head class="{th} text-center">P.O</Table.Head>

				{#each PARTICULAR_CATEGORIES as c (c)}
					<Table.Head class="{th} min-w-28 text-right">
						{c}
					</Table.Head>
				{/each}

				<Table.Head class="{th} text-left">REMARKS</Table.Head>
			</Table.Row>
		</Table.Header>

		<Table.Body>
			{#each vitamins as v (v.id)}
				<Table.Row class="border-0 bg-amber-50/30 hover:bg-amber-50/40">
					<Table.Cell class={tdFirst}>
						<span class="text-gray-400">—</span>
					</Table.Cell>

					<Table.Cell class="{tdBase} font-medium text-gray-900">{v.name}</Table.Cell>

					<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
						{formatNumber(v.kls, { roundUp: true, decimals: 1 })}
					</Table.Cell>

					<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
						{formatCurrency(v.price)}
					</Table.Cell>

					<Table.Cell class="{tdBase} text-center"></Table.Cell>

					{#each PARTICULAR_CATEGORIES as c (c)}
						{#if c === vitaminsCategory}
							<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
								{formatCurrency(v.amount)}
							</Table.Cell>
						{:else}
							<Table.Cell class="{tdBase} bg-gray-100/70" aria-disabled="true"></Table.Cell>
						{/if}
					{/each}

					<Table.Cell class={tdBase}></Table.Cell>
				</Table.Row>
			{/each}

			{#each items as item (item.id)}
				{@const adjustedDate =
					item.adjustmentDays != null ? addDaysToDate(dateSet, item.adjustmentDays) : null}

				<Table.Row class="border-0 hover:bg-amber-50/40">
					<Table.Cell class={tdFirst}>
						{#if adjustedDate}
							<span class="text-xs font-bold text-gray-900">
								{formatDateShort(adjustedDate)}
							</span>

							<span class="ml-1 text-[10px] font-medium text-amber-700">
								(Day {item.adjustmentDays})
							</span>
						{:else}
							<span class="text-gray-400">—</span>
						{/if}
					</Table.Cell>

					<Table.Cell class="{tdBase} font-medium text-gray-900">
						{item.particularName ?? item.particular?.name ?? '—'}

						{#if item.label}
							<span class="ml-1 text-xs text-gray-400">
								({item.label})
							</span>
						{/if}
					</Table.Cell>

					<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
						{formatNumber(item.resolvedQty)}
					</Table.Cell>

					<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
						{formatCurrency(item.price)}
					</Table.Cell>

					<Table.Cell class="{tdBase} text-center"></Table.Cell>

					{#each PARTICULAR_CATEGORIES as c (c)}
						{#if item.particularCategory === c}
							<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
								{formatCurrency(computeAmount(item))}
							</Table.Cell>
						{:else}
							<Table.Cell class="{tdBase} bg-gray-100/70" aria-disabled="true"></Table.Cell>
						{/if}
					{/each}

					<Table.Cell class="{tdBase} text-red-600">
						{item.resolveError ?? ''}
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>

		<Table.Footer class="border-0 bg-transparent">
			<Table.Row class="border-0 hover:bg-transparent">
				<Table.Cell colspan={5} class="{tfBase} text-right tracking-wider uppercase">
					Total
				</Table.Cell>

				{#each PARTICULAR_CATEGORIES as c (c)}
					<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
						{formatCurrency(categoryTotals[c])}
					</Table.Cell>
				{/each}

				<Table.Cell class="{tfBase} font-mono tabular-nums">
					₱{formatCurrency(grandTotal)}
				</Table.Cell>
			</Table.Row>

			<Table.Row class="border-0 hover:bg-transparent">
				<Table.Cell colspan={5} class="{tfBase} text-right tracking-wider uppercase">
					Total
				</Table.Cell>

				{#each PARTICULAR_CATEGORIES as c (c)}
					<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
						{formatPerChick(perChickByCategory[c])}
					</Table.Cell>
				{/each}

				<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
					{formatPerChick(grandPerChick)} / Bird
				</Table.Cell>
			</Table.Row>
		</Table.Footer>
	</Table.Root>
</div>
