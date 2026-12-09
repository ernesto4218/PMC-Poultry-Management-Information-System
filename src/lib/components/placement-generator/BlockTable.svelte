<script lang="ts" module>
	export type Display = {
		totals: Record<string, number>;
		grand: number;
		perBird: {
			categories: Record<string, number>;
			grand: number;
		};
		vitaminsToRender: any[];
	};
</script>

<script lang="ts">
	import { ClipboardList } from '@lucide/svelte';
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

	let {
		block,
		vitamins = [],
		vitaminsCategory = null,
		dateSet,
		birdcount,
		midVolume,
		onDisplayChange
	}: {
		block: any;
		vitamins?: any[];
		vitaminsCategory?: string | null;
		dateSet: string;
		birdcount: number;
		midVolume: number;
		onDisplayChange?: (d: typeof display) => void;
	} = $props();

	function computeDisplay(block: any): Display {
		const base = { totals: block.totals, grand: block.grand, perBird: block.perBird };

		if (!block.acceptsVitamins || !vitaminsCategory || !vitamins.length) {
			return { ...base, vitaminsToRender: [] as any[] };
		}

		const sum = (obj: Record<string, number>) =>
			Object.values(obj).reduce((s, v) => s + (Number(v) || 0), 0);

		const vitaminsAmount = vitamins.reduce((s, v) => s + (Number(v.amount) || 0), 0);
		const birds = vitaminsCategory.toUpperCase() === 'ADVANCES' ? midVolume : birdcount;
		const vitaminsPerBird = birds > 0 ? vitaminsAmount / birds : 0;

		const totals = {
			...base.totals,
			[vitaminsCategory]: (base.totals[vitaminsCategory] ?? 0) + vitaminsAmount
		};

		const perBirdCategories = {
			...base.perBird.categories,
			[vitaminsCategory]: (base.perBird.categories[vitaminsCategory] ?? 0) + vitaminsPerBird
		};

		return {
			totals,
			grand: sum(totals),
			perBird: { categories: perBirdCategories, grand: sum(perBirdCategories) },
			vitaminsToRender: vitamins
		};
	}

	// per-block display (your original)
	const display = $derived.by(() => computeDisplay(block));

	// sum of perBird.grand across all blocks
	$effect(() => {
		onDisplayChange?.(display);
	});

	const hiddenSet = $derived(new Set((block.hidden ?? []).map((h: string) => h.toUpperCase())));
	const isHidden = (c: string) => hiddenSet.has(c.toUpperCase());

	const rowName = (item: any) => item.particularName ?? item.particular?.name ?? item.name ?? '—';

	const itemCount = $derived((block.items?.length ?? 0) + display.vitaminsToRender.length);
	const title = $derived(
		block.label ??
			block.title ??
			block.name ??
			(block.key ? block.key.charAt(0).toUpperCase() + block.key.slice(1) : 'Particulars')
	);

	// shared class strings keep the markup readable
	const th = 'h-8 px-3 text-[9px] font-semibold tracking-wider text-stone-700 uppercase';
	const td = 'border-b border-stone-200 px-3 py-1.5 text-xs';
	const num = 'text-right text-stone-700 tabular-nums';

	$effect(() => {
		onDisplayChange?.(display);
	});
</script>

<section class=" w-full bg-white">
	<!-- ===================== HEADER ===================== -->
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2"
	>
		<div class="flex items-center gap-2">
			<ClipboardList class="size-3.5 text-stone-500" />
			<h2 class="text-xs font-semibold text-stone-900">{title}</h2>
			<span class="text-[10px] text-stone-400">· {itemCount} items</span>
		</div>

		<div class="flex items-center gap-3 text-xs tabular-nums">
			<span class="text-stone-500">
				<span class="text-[10px] tracking-wider uppercase">{block.perBirdLabel ?? 'Per bird'}</span>
				<span class="ml-1 font-semibold text-stone-900">
					{formatPerChick(display.perBird.grand)}
				</span>
			</span>
			<span class="h-3 w-px bg-stone-200"></span>
			<span class="text-stone-500">
				<span class="text-[10px] tracking-wider uppercase">Total</span>
				<span class="ml-1 font-semibold text-stone-900">{formatCurrency(display.grand)}</span>
			</span>
		</div>
	</div>

	<!-- ===================== TABLE ===================== -->
	<div class=" w-full overflow-x-auto">
		<Table.Root class=" w-full">
			<Table.Header>
				<Table.Row class="w-full border-0 bg-stone-50 hover:bg-stone-50">
					<Table.Head class="{th} w-32 text-left">Date</Table.Head>
					<Table.Head class="{th} min-w-52 text-left">Particulars</Table.Head>
					<Table.Head class="{th} text-right">Qty</Table.Head>
					<Table.Head class="{th} text-right">Price</Table.Head>
					<Table.Head class="{th} text-center">P.O</Table.Head>

					{#each PARTICULAR_CATEGORIES as c (c)}
						<Table.Head class="{th} min-w-24 text-right">{c}</Table.Head>
					{/each}

					<Table.Head class="{th} w-full text-right">Remarks</Table.Head>
				</Table.Row>
			</Table.Header>

			<Table.Body class=" w-full">
				<!-- ===================== VITAMINS ===================== -->
				{#each display.vitaminsToRender as v (v.id)}
					<Table.Row class="border-0 hover:bg-stone-50/60">
						<Table.Cell class="{td} text-stone-300">
							{#if v.name.toLowerCase() === 'probiotic'}
								<span class="font-medium text-stone-800">{formatDateShort(dateSet)}</span>
								<span class="ml-1 text-[10px] text-stone-400">Day 0</span>
							{:else}
								-
							{/if}
						</Table.Cell>

						<Table.Cell class="{td} text-stone-800">
							{v.name}
						</Table.Cell>

						<Table.Cell class="{td} {num}">
							{formatNumber(v.kls, { roundUp: true, decimals: 1 })}
						</Table.Cell>

						<Table.Cell class="{td} {num}">₱{formatCurrency(v.price)}</Table.Cell>

						<Table.Cell class={td}></Table.Cell>

						{#each PARTICULAR_CATEGORIES as c (c)}
							<Table.Cell class="{td} {num}">
								{#if c === vitaminsCategory && !isHidden(c)}
									₱{formatCurrency(v.amount)}
								{/if}
							</Table.Cell>
						{/each}

						<Table.Cell class={td}></Table.Cell>
					</Table.Row>
				{/each}

				<!-- ===================== ITEMS ===================== -->
				{#each block.items as item (item.id)}
					{@const adjustedDate =
						item.adjustmentDays != null ? addDaysToDate(dateSet, item.adjustmentDays) : null}
					{@const hideRow = isHidden(item.particularCategory ?? '')}

					<Table.Row class="border-0 hover:bg-stone-50/60">
						<Table.Cell class="{td} whitespace-nowrap">
							{#if adjustedDate}
								<span class="font-medium text-stone-800">{formatDateShort(adjustedDate)}</span>
								<span class="ml-1 text-[10px] text-stone-400">Day {item.adjustmentDays}</span>
							{:else}
								<span class="text-stone-300">—</span>
							{/if}
						</Table.Cell>

						<Table.Cell class="{td} text-stone-800">
							{rowName(item)}
							{#if item.label}
								<span class="ml-1 text-[10px] font-normal text-stone-400">({item.label})</span>
							{/if}
						</Table.Cell>

						<Table.Cell class="{td} {num}">{formatNumber(item.resolvedQty)}</Table.Cell>

						<Table.Cell class="{td} {num}">₱{formatCurrency(item.price)}</Table.Cell>

						<Table.Cell class={td}></Table.Cell>

						{#each PARTICULAR_CATEGORIES as c (c)}
							<Table.Cell class="{td} {num}">
								{#if item.particularCategory === c && !isHidden(c)}
									₱{formatCurrency(computeAmount(item))}
								{/if}
							</Table.Cell>
						{/each}

						<Table.Cell class="{td} text-[11px] text-amber-700">
							{item.resolveError ?? ''}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>

			<!-- ===================== TOTALS ===================== -->
			<Table.Footer>
				<Table.Row class="border-t-2 border-stone-200 bg-stone-100 hover:bg-stone-100">
					<Table.Cell colspan={5} class="px-3 py-2 text-right text-[11px] font-bold text-stone-800">
						Total
					</Table.Cell>

					{#each PARTICULAR_CATEGORIES as c (c)}
						<Table.Cell
							class="px-3 py-2 text-right text-[11px] font-bold text-stone-800 tabular-nums"
						>
							{#if !isHidden(c)}
								₱{formatCurrency(display.totals[c] ?? 0)}
							{/if}
						</Table.Cell>
					{/each}

					<Table.Cell class="px-3 py-2 text-right text-xs font-bold text-stone-900 tabular-nums">
						₱{formatCurrency(display.grand)}
					</Table.Cell>
					<Table.Cell class="px-3 py-2"></Table.Cell>
				</Table.Row>

				<Table.Row class="border-0 bg-stone-50 hover:bg-stone-50">
					<Table.Cell
						colspan={5}
						class="px-3 py-1.5 text-right text-[10px] font-semibold tracking-wider text-stone-500 uppercase"
					>
						{block.perBirdLabel ?? 'Per bird'}
					</Table.Cell>

					{#each PARTICULAR_CATEGORIES as c (c)}
						<Table.Cell class="px-3 py-1.5 text-right text-[11px] text-stone-500 tabular-nums">
							{#if !isHidden(c)}
								{formatPerChick(display.perBird.categories[c] ?? 0)}
							{/if}
						</Table.Cell>
					{/each}

					<Table.Cell
						class="px-3 py-1.5 text-right text-[11px] font-semibold text-stone-700 tabular-nums"
					>
						{formatPerChick(display.perBird.grand)}
					</Table.Cell>
					<Table.Cell class="px-3 py-1.5"></Table.Cell>
				</Table.Row>
			</Table.Footer>
		</Table.Root>
	</div>
</section>
