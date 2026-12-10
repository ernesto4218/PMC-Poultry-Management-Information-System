<script lang="ts">
	import { computeAmount } from '#lib/utils/particular-amount.ts';
	import { PARTICULAR_CATEGORIES } from '#lib/types/particulars.ts';
	import {
		formatNumber,
		formatCurrency,
		formatDateShort,
		addDaysToDate,
		formatPerChick
	} from '#lib/utils/format.ts';
	import type { BlockDisplays } from '../particulars-table.svelte';

	let {
		block,
		vitamins = [],
		vitaminsCategory = null,
		dateSet,
		birdcount,
		midVolume,
		blockDisplays = {}
	}: {
		block: any;
		vitamins?: any[];
		vitaminsCategory?: string | null;
		dateSet: string;
		birdcount: number;
		midVolume: number;
		blockDisplays?: BlockDisplays;
	} = $props();

	const display = $derived.by(() => {
		const base = {
			totals: block.totals,
			grand: block.grand,
			perBird: block.perBird
		};

		if (!block.acceptsVitamins || !vitaminsCategory || !vitamins.length) {
			return { ...base, vitaminsToRender: [] as any[] };
		}

		const vitaminsAmount = vitamins.reduce((sum, v) => sum + (Number(v.amount) || 0), 0);
		const birds = vitaminsCategory.toUpperCase() === 'ADVANCES' ? midVolume : birdcount;
		const vitaminsPerBird = birds > 0 ? vitaminsAmount / birds : 0;

		return {
			totals: {
				...base.totals,
				[vitaminsCategory]: (base.totals[vitaminsCategory] ?? 0) + vitaminsAmount
			},
			grand: base.grand + vitaminsAmount,
			perBird: {
				categories: {
					...base.perBird.categories,
					[vitaminsCategory]: (base.perBird.categories[vitaminsCategory] ?? 0) + vitaminsPerBird
				},
				grand: base.perBird.grand
			},
			vitaminsToRender: vitamins
		};
	});

	const hiddenSet = $derived(new Set((block.hidden ?? []).map((h: string) => h.toUpperCase())));
	const isHidden = (c: string) => hiddenSet.has(String(c ?? '').toUpperCase());

	const rowName = (item: any) => item.particularName ?? item.particular?.name ?? item.name ?? '—';

	const itemCount = $derived((block.items?.length ?? 0) + display.vitaminsToRender.length);

	const title = $derived(
		block.label ??
			block.title ??
			block.name ??
			(block.key ? block.key.charAt(0).toUpperCase() + block.key.slice(1) : 'Particulars')
	);
</script>

<div class="flex w-full min-w-0 flex-col">
	<!-- Section Header -->
	<div class="flex min-h-0 items-center justify-between border-b bg-gray-100 px-1 py-0.5">
		<div class="flex items-center gap-1">
			<h2 class="text-[8px] leading-tight font-bold tracking-wide text-gray-900 uppercase">
				{title}
			</h2>
			<span class="text-[6px] text-gray-500">· {itemCount} items</span>
		</div>
	</div>

	<table class="w-full table-fixed border-collapse">
		<thead>
			<tr>
				<th class="w-20 border-b px-0.5 text-left text-[8px] leading-tight font-bold">Date</th>
				<th class="w-30 border-b px-0.5 text-left text-[8px] leading-tight font-bold"
					>Particulars</th
				>
				<th class=" border-b px-0.5 text-right text-[8px] leading-tight font-bold">Qty</th>
				<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Price</th>
				<th class="border-b px-0.5 text-center text-[8px] leading-tight font-bold">P.O</th>

				{#each PARTICULAR_CATEGORIES as c (c)}
					<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">
						{c}
					</th>
				{/each}

				<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Remarks</th>
			</tr>
		</thead>

		<tbody>
			<!-- Vitamins -->
			{#each display.vitaminsToRender as v (v.id ?? v.name)}
				<tr>
					<td class="border-b border-gray-200 px-0.5 text-center text-[8px]">
						{#if v.name.toLowerCase() === 'probiotic'}
							<div class="flex flex-row items-center gap-0.5 leading-tight">
								<b>{formatDateShort(dateSet)}</b>
								<span class="text-[5.5px] text-gray-500">(D0)</span>
							</div>
						{:else}
							-
						{/if}
					</td>
					<td class="border-b border-gray-200 px-0.5 text-[8px] font-medium">{v.name}</td>
					<td class="border-b border-gray-200 px-0.5 text-right text-[8px]">
						{formatNumber(v.kls, { roundUp: true, decimals: 1 })}
					</td>
					<td class="border-b border-gray-200 px-0.5 text-right text-[8px] whitespace-nowrap">
						₱{formatCurrency(v.price)}
					</td>
					<td class="border-b border-gray-200 px-0.5 text-[8px]"></td>

					{#each PARTICULAR_CATEGORIES as c (c)}
						{#if c === vitaminsCategory && !isHidden(c)}
							<td class="border-b border-gray-200 px-0.5 text-right text-[8px] whitespace-nowrap">
								₱{formatCurrency(v.amount)}
							</td>
						{:else}
							<td class="border-b border-gray-200 px-0.5 text-[8px]"></td>
						{/if}
					{/each}

					<td class="border-b border-gray-200 px-0.5 text-[8px]"></td>
				</tr>
			{/each}

			<!-- Particular Items -->
			{#each block.items as item (item.id)}
				{@const adjustedDate =
					item.adjustmentDays != null ? addDaysToDate(dateSet, item.adjustmentDays) : null}

				<tr>
					<td class="border-b border-gray-200 px-0.5 text-left text-[8px]">
						{#if adjustedDate}
							<div class="flex flex-row items-center gap-0.5 leading-tight">
								<b>{formatDateShort(adjustedDate)}</b>
								<span class="text-[5.5px] text-gray-500">(D{item.adjustmentDays})</span>
							</div>
						{/if}
					</td>

					<td class="border-b border-gray-200 px-0.5 text-[8px] font-medium">
						{rowName(item)}
						{#if item.label}
							<span class="text-[6px] text-gray-500">({item.label})</span>
						{/if}
					</td>

					<td class="border-b border-gray-200 px-0.5 text-right text-[8px]">
						{formatNumber(item.resolvedQty)}
					</td>

					<td class="border-b border-gray-200 px-0.5 text-right text-[8px] whitespace-nowrap">
						₱{formatCurrency(item.price)}
					</td>

					<td class="border-b border-gray-200 px-0.5 text-[8px]"></td>

					{#each PARTICULAR_CATEGORIES as c (c)}
						{#if item.particularCategory === c && !isHidden(c)}
							<td class="border-b border-gray-200 px-0.5 text-right text-[8px] whitespace-nowrap">
								₱{formatCurrency(computeAmount(item))}
							</td>
						{:else}
							<td class="border-b border-gray-200 px-0.5 text-[8px]"></td>
						{/if}
					{/each}

					<td class="border-b border-gray-200 px-0.5 text-left text-[8px] text-red-700">
						{item.resolveError ?? ''}
					</td>
				</tr>
			{/each}
		</tbody>

		<tfoot>
			<!-- Total -->
			<tr class="bg-gray-100">
				<td
					colspan="5"
					class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold tracking-wide uppercase"
				>
					Total
				</td>

				{#each PARTICULAR_CATEGORIES as c (c)}
					<td
						class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold whitespace-nowrap tabular-nums"
					>
						{#if !isHidden(c)}
							₱{formatCurrency(display.totals[c] ?? 0)}
						{/if}
					</td>
				{/each}

				<td
					class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold whitespace-nowrap tabular-nums"
				>
					₱{formatCurrency(display.grand)}
				</td>
			</tr>

			<!-- Per Bird -->
			<tr>
				<td colspan="5" class="px-0.5 text-right text-[7px] tracking-wide uppercase">
					{block.perBirdLabel ?? 'Per bird'}
				</td>

				{#each PARTICULAR_CATEGORIES as c (c)}
					<td class="px-0.5 text-right text-[7px] tabular-nums">
						{#if !isHidden(c)}
							{formatPerChick(display.perBird.categories[c] ?? 0)}
						{/if}
					</td>
				{/each}

				<td class="px-0.5 text-right text-[7px] font-bold tabular-nums">
					{formatPerChick(
						blockDisplays?.all ? blockDisplays.all.perBird?.grand : display?.perBird?.grand
					)}
				</td>
			</tr>
		</tfoot>
	</table>
</div>
