<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { computeAmount } from '#lib/utils/particular-amount.ts';
	import { PARTICULAR_CATEGORIES } from '#lib/types/particulars.ts';
	import { getComputationBasis } from '#lib/utils/computation-basis.ts';

	import {
		formatNumber,
		formatCurrency,
		formatDateShort,
		addDaysToDate
	} from '#lib/utils/format.ts';

	let {
		items,
		vitamins = [],
		vitaminsCategory = null,
		dateSet,
		firstTotals,
		birdcount,
		type,
		totalPerChick: _totalPerChick
	}: {
		items: any[];
		vitamins?: any[];
		vitaminsCategory?: string | null;
		dateSet: string;
		firstTotals: Record<string, number>;
		birdcount: number;
		type: string;
		totalPerChick: number;
	} = $props();

	const basis = $derived(getComputationBasis(type, birdcount));

	const HIDDEN = ['DOC', 'FEEDS'];

	const isHidden = (c: string, hide: boolean) => hide && HIDDEN.includes(c.toUpperCase());

	const isBreakpoint = (item: any) =>
		(item.particularName ?? item.particular?.name ?? item.name ?? '').trim().toLowerCase() ===
		'brooding break point';

	const breakIndex = $derived(items.findIndex(isBreakpoint));

	const firstItems = $derived(breakIndex === -1 ? items : items.slice(0, breakIndex));

	const secondItems = $derived(
		breakIndex === -1 ? [] : items.slice(breakIndex + 1).filter((i) => !isBreakpoint(i))
	);

	const secondTotals = $derived.by(() => {
		const out: Record<string, number> = {};

		for (const c of PARTICULAR_CATEGORIES) {
			out[c] = 0;
		}

		for (const item of secondItems) {
			out[item.particularCategory] = (out[item.particularCategory] ?? 0) + computeAmount(item);
		}

		if (vitaminsCategory) {
			const vitaminsAmount = vitamins.reduce((s, v) => s + (Number(v.amount) || 0), 0);

			out[vitaminsCategory] = (out[vitaminsCategory] ?? 0) + vitaminsAmount;
		}

		return out;
	});

	// Per-bird calculations
	const birdsFor = (c: string) => (c.toUpperCase() === 'ADVANCES' ? basis.midVolume : birdcount);

	const perBirdFor = (c: string, amount: number) => {
		const birds = birdsFor(c);
		return birds > 0 ? amount / birds : 0;
	};

	const sum = (t: Record<string, number>, hide: boolean) =>
		PARTICULAR_CATEGORIES.filter((c) => !isHidden(c, hide)).reduce((s, c) => s + (t[c] ?? 0), 0);

	const sumPerBird = (t: Record<string, number>, hide: boolean) =>
		PARTICULAR_CATEGORIES.filter((c) => !isHidden(c, hide)).reduce(
			(s, c) => s + perBirdFor(c, t[c] ?? 0),
			0
		);

	const rowName = (item: any) => item.particularName ?? item.particular?.name ?? item.name ?? '—';
</script>

<!-- TABLE HEADER -->
{#snippet tableHeader()}
	<Table.Header>
		<Table.Row class="border-0 bg-stone-50 hover:bg-stone-50">
			<Table.Head
				class="h-7 w-28 px-3 text-center text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
			>
				Date
			</Table.Head>

			<Table.Head
				class="h-7 min-w-52 px-3 text-left text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
			>
				Particulars
			</Table.Head>

			<Table.Head
				class="h-7 px-3 text-right text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
			>
				Qty
			</Table.Head>

			<Table.Head
				class="h-7 px-3 text-right text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
			>
				Price
			</Table.Head>

			<Table.Head
				class="h-7 px-3 text-center text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
			>
				P.O
			</Table.Head>

			{#each PARTICULAR_CATEGORIES as c (c)}
				<Table.Head
					class="h-7 min-w-28 px-3 text-right text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
				>
					{c}
				</Table.Head>
			{/each}

			<Table.Head
				class="h-7 px-3 text-left text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
			>
				Remarks
			</Table.Head>
		</Table.Row>
	</Table.Header>
{/snippet}

<!-- VITAMIN ROW -->
{#snippet vitaminRow(v: any, hide: boolean)}
	<Table.Row class="border-0 bg-amber-50/30 hover:bg-amber-50/60">
		<Table.Cell class="px-3 py-1 text-xs text-stone-400">—</Table.Cell>

		<Table.Cell class="px-3 py-1 text-xs font-medium text-stone-900">
			{v.name}
		</Table.Cell>

		<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
			{formatNumber(v.kls, { roundUp: true, decimals: 1 })}
		</Table.Cell>

		<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
			{formatCurrency(v.price)}
		</Table.Cell>

		<Table.Cell class="px-3 py-1 text-center"></Table.Cell>

		{#each PARTICULAR_CATEGORIES as c (c)}
			{#if c === vitaminsCategory}
				<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
					{#if !isHidden(c, hide)}
						{formatCurrency(v.amount)}
					{/if}
				</Table.Cell>
			{:else}
				<Table.Cell class="bg-stone-50/70 px-3 py-1" aria-disabled="true"></Table.Cell>
			{/if}
		{/each}

		<Table.Cell class="px-3 py-1"></Table.Cell>
	</Table.Row>
{/snippet}

<!-- PARTICULAR ROW -->
{#snippet itemRow(item: any, hide: boolean)}
	{@const adjustedDate =
		item.adjustmentDays != null ? addDaysToDate(dateSet, item.adjustmentDays) : null}

	<Table.Row class="border-0 hover:bg-stone-50/70">
		<Table.Cell class="px-3 py-1 text-xs whitespace-nowrap text-stone-500">
			{#if adjustedDate}
				<span class="font-semibold text-stone-800">
					{formatDateShort(adjustedDate)}
				</span>

				<span class="ml-1 text-[10px] font-medium text-amber-700">
					(Day {item.adjustmentDays})
				</span>
			{:else}
				—
			{/if}
		</Table.Cell>

		<Table.Cell class="px-3 py-1 text-xs font-medium text-stone-900">
			{item.particularName ?? item.particular?.name ?? '—'}

			{#if item.label}
				<span class="ml-1 text-[10px] font-normal text-stone-400">
					({item.label})
				</span>
			{/if}
		</Table.Cell>

		<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
			{formatNumber(item.resolvedQty)}
		</Table.Cell>

		<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
			{formatCurrency(item.price)}
		</Table.Cell>

		<Table.Cell class="px-3 py-1 text-center text-xs text-stone-500"></Table.Cell>

		{#each PARTICULAR_CATEGORIES as c (c)}
			{#if item.particularCategory === c}
				<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
					{#if !isHidden(c, hide)}
						{formatCurrency(computeAmount(item))}
					{/if}
				</Table.Cell>
			{:else}
				<Table.Cell class="bg-stone-50/70 px-3 py-1" aria-disabled="true"></Table.Cell>
			{/if}
		{/each}

		<Table.Cell class="max-w-48 px-3 py-1 text-xs text-red-600">
			{item.resolveError ?? ''}
		</Table.Cell>
	</Table.Row>
{/snippet}

<!-- TOTAL ROWS -->
{#snippet totalsRows(totals: Record<string, number>, hide: boolean, label: string)}
	<Table.Row class="border-t border-stone-200 bg-stone-50 hover:bg-stone-50">
		<Table.Cell
			colspan={5}
			class="px-3 py-2 text-right text-[10px] font-semibold tracking-wider text-stone-600 uppercase"
		>
			Total
		</Table.Cell>

		{#each PARTICULAR_CATEGORIES as c (c)}
			<Table.Cell class="px-3 py-2 text-right text-xs font-semibold text-stone-800 tabular-nums">
				{#if !isHidden(c, hide)}
					{formatCurrency(totals[c] ?? 0)}
				{/if}
			</Table.Cell>
		{/each}

		<Table.Cell class="px-3 py-2 text-xs font-bold text-stone-900 tabular-nums">
			{formatCurrency(sum(totals, hide))}
		</Table.Cell>
	</Table.Row>

	<Table.Row class="border-t-2 border-stone-200 bg-stone-100 hover:bg-stone-100">
		<Table.Cell
			colspan={5}
			class="px-3 py-2 text-right text-[10px] font-semibold tracking-wider text-stone-700 uppercase"
		>
			{label}
		</Table.Cell>

		{#each PARTICULAR_CATEGORIES as c (c)}
			<Table.Cell class="px-3 py-2 text-right text-xs font-bold text-stone-900 tabular-nums">
				{#if !isHidden(c, hide)}
					{formatCurrency(perBirdFor(c, totals[c] ?? 0))}
				{/if}
			</Table.Cell>
		{/each}

		<Table.Cell class="px-3 py-2 text-xs font-bold text-stone-900 tabular-nums">
			{formatCurrency(sumPerBird(totals, hide))}
		</Table.Cell>
	</Table.Row>
{/snippet}

<!-- TABLE BLOCK -->
{#snippet tableBlock(
	rows: any[],
	totals: Record<string, number>,
	hide: boolean,
	vit: any[],
	label: string
)}
	<div class="w-full overflow-x-auto">
		<Table.Root class="w-full min-w-max">
			{@render tableHeader()}

			<Table.Body class="divide-y divide-stone-100">
				{#each vit as v (v.id)}
					{@render vitaminRow(v, hide)}
				{/each}

				{#each rows as item (item.id)}
					{@render itemRow(item, hide)}
				{/each}

				{@render totalsRows(totals, hide, label)}
			</Table.Body>

			<Table.Footer class="border-0 bg-transparent"></Table.Footer>
		</Table.Root>
	</div>
{/snippet}

<!-- MAIN LAYOUT -->
<div class="space-y-4">
	<section class="overflow-hidden rounded-lg border border-stone-200 bg-white">
		<div class="flex items-center justify-between border-b border-stone-200 px-3 py-2">
			<div class="flex items-center gap-2">
				<div class="size-1.5 rounded-full bg-stone-400"></div>
				<h2 class="text-xs font-semibold text-stone-900">Brooding Expenses</h2>
				<span class="text-[10px] text-stone-400">
					· {firstItems.length} items
				</span>
			</div>

			<div class="flex items-center gap-3 text-xs tabular-nums">
				<span class="text-[10px] tracking-wider text-stone-500 uppercase"> Total </span>
				<span class="font-semibold text-stone-900">
					{formatCurrency(sum(firstTotals, true))}
				</span>
			</div>
		</div>

		{@render tableBlock(firstItems, firstTotals, true, [], 'Brooding Per Bird')}
	</section>

	{#if secondItems.length}
		<section class="overflow-hidden rounded-lg border border-stone-200 bg-white">
			<div class="flex items-center justify-between border-b border-stone-200 px-3 py-2">
				<div class="flex items-center gap-2">
					<div class="size-1.5 rounded-full bg-emerald-500"></div>
					<h2 class="text-xs font-semibold text-stone-900">Growing Expenses</h2>
					<span class="text-[10px] text-stone-400">
						· {secondItems.length + vitamins.length} items
					</span>
				</div>

				<div class="flex items-center gap-3 text-xs tabular-nums">
					<span class="text-[10px] tracking-wider text-stone-500 uppercase"> Total </span>
					<span class="font-semibold text-stone-900">
						{formatCurrency(sum(secondTotals, false))}
					</span>
				</div>
			</div>

			{@render tableBlock(secondItems, secondTotals, false, vitamins, 'Growing Per Bird')}
		</section>
	{/if}
</div>
