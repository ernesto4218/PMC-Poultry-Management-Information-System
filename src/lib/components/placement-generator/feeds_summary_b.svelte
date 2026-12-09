<script lang="ts">
	import Wheat from '@lucide/svelte/icons/wheat';
	import { Bird, PhilippinePeso } from '@lucide/svelte';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { formatNumber, formatPerChick, formatCurrency } from '#lib/utils/format.ts';
	import { getComputationBasis } from '#lib/utils/computation-basis.ts';
	import type { BlockDisplays } from './particulars-table.svelte';

	let {
		feeds,
		volume,
		totalPerChick = $bindable(0),
		type,
		particulars,
		blockDisplays = {},
		blockPerBirdGrand
	}: {
		feeds: any;
		volume: number;
		totalPerChick?: number;
		type: string;
		particulars: any;
		blockDisplays?: BlockDisplays;
		blockPerBirdGrand: number;
	} = $props();

	// ===================== COMPUTATION SUMMARY =====================

	const volumeSummary = $derived(particulars?.summary);

	const isCCS = $derived(type?.toUpperCase() === 'CCS');

	const basis = $derived(getComputationBasis(type, volume));

	// ===================== PER BIRD SUMMARY =====================

	const broodingPerBird = $derived(blockDisplays['brooding']);
	const growingPerBird = $derived(blockDisplays['growing']);

	$effect(() => {
		console.log('broodingPerBird ', broodingPerBird);
		console.log('growingPerBird ', growingPerBird);

		console.log('Block displays from feed summary B ', blockDisplays);
	});

	const perBirdCategories = ['DOC', 'FEEDS', 'MED&VAC', 'OTHERS', 'ADVANCES'];

	// ===================== FEEDS COMPUTATION =====================

	const formatBags = (n: number) =>
		(n ?? 0).toLocaleString('en-US', {
			minimumFractionDigits: 1,
			maximumFractionDigits: 1
		});

	const divisorFor = (g: any): number => {
		const s = `${g.key ?? ''} ${g.label ?? ''}`.toLowerCase();

		let d = volume;

		if (s.includes('grower')) d = basis.netVolume;
		else if (s.includes('starter')) d = basis.midVolume;

		if (!d && g.totalBagsPer1000) {
			d = (g.totalQty * 1000) / g.totalBagsPer1000;
		}

		return d;
	};

	const groupPerChickValue = (g: any): number => {
		const d = divisorFor(g);
		return d > 0 ? Number(g.totalAmount ?? 0) / d : 0;
	};

	const totalPerChickValue = $derived(
		(feeds?.groups ?? []).reduce((sum: number, g: any) => sum + groupPerChickValue(g), 0)
	);

	$effect(() => {
		totalPerChick = totalPerChickValue;

		console.log('particulars from: ', particulars);
	});
</script>

<div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
	<div class="flex flex-col gap-2">
		<!-- ===================== FEEDS SUMMARY ===================== -->
		<section class="h-fit overflow-hidden rounded-lg border border-stone-200 bg-white">
			<!-- Header -->
			<div class="flex items-center justify-between border-b border-stone-200 px-3 py-2">
				<div class="flex items-center gap-2">
					<Wheat class="size-3.5 text-stone-500" />
					<h2 class="text-xs font-semibold text-stone-900">Feeds Summary</h2>
				</div>
				<div class="flex items-center gap-3 text-xs tabular-nums">
					<span class="text-stone-500">
						<span class="text-[10px] tracking-wider uppercase">Bags/1k</span>
						<span class="ml-1 font-semibold text-stone-900"
							>{formatBags(feeds.totals.bagsPer1000)}</span
						>
					</span>
					<span class="h-3 w-px bg-stone-200"></span>
					<span class="text-stone-500">
						<span class="text-[10px] tracking-wider uppercase">Qty</span>
						<span class="ml-1 font-semibold text-stone-900"
							>{formatNumber(Math.round(feeds.totals.qty))}</span
						>
					</span>
					<span class="h-3 w-px bg-stone-200"></span>
					<span class="text-stone-500">
						<span class="text-[10px] tracking-wider uppercase">Amount</span>
						<span class="ml-1 font-semibold text-stone-900"
							>{formatCurrency(feeds.totals.amount)}</span
						>
					</span>
				</div>
			</div>

			<!-- Groups -->
			<div class="divide-y divide-stone-200">
				{#each feeds.groups as g (g.key)}
					<Table.Root class="w-full">
						<Table.Header>
							<Table.Row class="border-0 hover:bg-transparent">
								<Table.Head class="h-8 px-3 pl-8 text-left">
									<div class="flex min-w-0 items-center gap-2">
										<span class="text-[11px] font-semibold tracking-wider uppercase">
											{g.label}
										</span>
										<span class="text-[10px] text-stone-400">
											· {g.items.length} items
										</span>
									</div>
								</Table.Head>

								<Table.Head
									class="h-8 px-3 text-right text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
								>
									Quantity
								</Table.Head>

								<Table.Head
									class="h-8 px-3 text-right text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
								>
									Amount
								</Table.Head>

								<Table.Head
									class="h-8 px-3 text-right text-[9px] font-semibold tracking-wider text-stone-400 uppercase"
								>
									Bags/1k
								</Table.Head>
							</Table.Row>
						</Table.Header>

						<Table.Body>
							{#each g.items as i (i.id)}
								<Table.Row class="border-0 hover:bg-stone-50/60">
									<Table.Cell class="px-3 py-1 pl-8 text-xs text-stone-800">
										{i.displayName ?? i.name}
									</Table.Cell>

									<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
										{Math.round(i.qty)}
									</Table.Cell>

									<Table.Cell class="px-3 py-1 text-right text-xs text-stone-700 tabular-nums">
										{formatCurrency(i.amount)}
									</Table.Cell>

									<Table.Cell class="px-3 py-1 text-right text-xs text-stone-500 tabular-nums">
										{formatBags(i.bagsPer1000)}
									</Table.Cell>
								</Table.Row>
							{/each}

							<!-- Category Total -->
							<Table.Row class="border-t border-stone-100 bg-stone-100 hover:bg-transparent">
								<Table.Cell class="px-3 py-1.5 pl-8 text-[10px] font-semibold text-stone-600">
									Total
								</Table.Cell>

								<Table.Cell
									class="px-3 py-1.5 text-right text-[11px] font-bold text-stone-800 tabular-nums"
								>
									{Math.round(g.totalQty)}
								</Table.Cell>

								<Table.Cell
									class="px-3 py-1.5 text-right text-[11px] font-bold text-stone-800 tabular-nums"
								>
									{formatCurrency(g.totalAmount)}
								</Table.Cell>

								<Table.Cell
									class="px-3 py-1.5 text-right text-[11px] font-bold text-stone-800 tabular-nums"
								>
									{formatBags(g.totalBagsPer1000)}
								</Table.Cell>
							</Table.Row>
						</Table.Body>
					</Table.Root>
				{/each}

				<!-- Overall Total -->
				<Table.Root class="w-full">
					<Table.Body>
						<Table.Row class="border-t-2 border-stone-200 bg-stone-100 hover:bg-stone-100">
							<Table.Cell class="px-3 py-2 pl-8 text-[11px] font-bold text-stone-800">
								Overall Total
							</Table.Cell>

							<Table.Cell
								class="px-3 py-2 text-right text-xs font-bold text-stone-900 tabular-nums"
							>
								{formatNumber(Math.round(feeds.totals.qty))}
							</Table.Cell>

							<Table.Cell
								class="px-3 py-2 text-right text-xs font-bold text-stone-900 tabular-nums"
							>
								{formatCurrency(feeds.totals.amount)}
							</Table.Cell>

							<Table.Cell
								class="px-3 py-2 text-right text-xs font-bold text-stone-900 tabular-nums"
							>
								{formatBags(feeds.totals.bagsPer1000)}
							</Table.Cell>
						</Table.Row>
					</Table.Body>
				</Table.Root>
			</div>
		</section>

		<!-- ===================== FEEDS COST BREAKDOWN ===================== -->
		<section class="h-fit overflow-hidden rounded-lg border border-stone-200 bg-white">
			<!-- Header with the big answer inline -->
			<div class="flex items-center justify-between border-b border-stone-200 px-3 py-2">
				<div class="flex items-center gap-2">
					<PhilippinePeso class="size-3.5 text-stone-500" />
					<h2 class="text-xs font-semibold text-stone-900">Feeds Cost Breakdown</h2>
					<span class="text-[11px] text-stone-400">· per bird</span>
				</div>
				<div class="flex items-baseline gap-1">
					<span class="text-[10px] font-semibold tracking-wider text-stone-500 uppercase"
						>Total</span
					>
					<span class=" text-base font-bold text-stone-900 tabular-nums">
						{formatPerChick(totalPerChickValue)}
					</span>
				</div>
			</div>

			<div class="divide-y divide-stone-100">
				{#each feeds.groups as g (g.key)}
					<div class="flex items-center gap-2 px-3 py-1.5">
						<div class="min-w-0 flex-1">
							<p class="text-xs font-medium text-stone-900">{g.label}</p>
							<p class="text-[10px] text-stone-500">
								{formatCurrency(g.totalAmount)} ÷ {formatNumber(divisorFor(g))}
							</p>
						</div>
						<p class=" text-xs font-semibold text-stone-900 tabular-nums">
							{formatPerChick(groupPerChickValue(g))}
						</p>
					</div>
				{/each}
			</div>

			<!-- Total -->
			<div
				class="flex items-center justify-between border-t-2 border-stone-200 bg-stone-50 px-3 py-2"
			>
				<div class="flex items-baseline gap-2">
					<p class="text-[11px] font-semibold tracking-wider text-stone-700 uppercase">
						Total feeds cost
					</p>
					<p class="text-[10px] text-stone-500">
						{formatCurrency(feeds.totals.amount)} ÷ {formatNumber(volume)}
					</p>
				</div>
				<p class=" text-sm font-bold text-stone-900 tabular-nums">
					{formatPerChick(totalPerChickValue)}
				</p>
			</div>
		</section>
	</div>

	<div class="flex flex-col gap-3">
		{#if growingPerBird?.perBird.grand > 0 && broodingPerBird?.perBird.grand > 0}
			<!-- ===================== Per Chick Breakdown ===================== -->
			<section class="h-fit overflow-hidden rounded-lg border border-stone-200 bg-white">
				<!-- Header -->
				<div class="flex items-center justify-between border-b border-stone-200 px-3 py-2.5">
					<div class="flex items-center gap-2">
						<Bird class="size-3.5 text-stone-500" />
						<h2 class="text-xs font-semibold text-stone-900">Per Chick Breakdown</h2>
						<span class="text-[10px] text-stone-400">/ bird</span>
					</div>

					<div class="text-right">
						<p class="text-[9px] font-semibold tracking-wider text-stone-400 uppercase">
							Overall Total
						</p>
						<p class="text-base font-bold text-stone-900 tabular-nums">
							{formatPerChick(blockPerBirdGrand ?? 0)}
						</p>
					</div>
				</div>

				<!-- Comparison Table -->
				<div class="overflow-x-auto">
					<table class="w-full text-xs">
						<thead>
							<tr class="border-b border-stone-100 bg-stone-50">
								<th class="px-3 py-2 text-left font-medium text-stone-500"> Category </th>
								<th class="px-3 py-2 text-right font-medium text-stone-500"> Brooding </th>
								<th class="px-3 py-2 text-right font-medium text-stone-500"> Growing </th>
							</tr>
						</thead>

						<tbody class="divide-y divide-stone-100">
							{#each perBirdCategories as category}
								{@const broodingValue = broodingPerBird?.perBird.categories?.[category] ?? 0}
								{@const growingValue = growingPerBird?.perBird.categories?.[category] ?? 0}

								{#if broodingValue !== 0 || growingValue !== 0}
									<tr>
										<td class="px-3 py-2 font-medium text-stone-700">
											{category}
										</td>
										<td class="px-3 py-2 text-right text-stone-600 tabular-nums">
											{formatPerChick(broodingValue)}
										</td>
										<td class="px-3 py-2 text-right text-stone-600 tabular-nums">
											{formatPerChick(growingValue)}
										</td>
									</tr>
								{/if}
							{/each}
						</tbody>

						<!-- Phase Subtotals -->
						<tfoot>
							<tr class="border-t border-stone-200 bg-stone-50">
								<td class="px-3 py-2 font-semibold text-stone-700"> Subtotal </td>
								<td class="px-3 py-2 text-right font-bold text-stone-900 tabular-nums">
									{formatPerChick(broodingPerBird?.perBird.grand ?? 0)}
								</td>
								<td class="px-3 py-2 text-right font-bold text-stone-900 tabular-nums">
									{formatPerChick(growingPerBird?.perBird.grand ?? 0)}
								</td>
							</tr>
						</tfoot>
					</table>
				</div>

				<!-- Overall Total -->
				<div
					class="flex items-center justify-between border-t-2 border-stone-200 bg-stone-50 px-3 py-2.5"
				>
					<div>
						<p class="text-[11px] font-bold text-stone-800">Total Per Bird</p>
						<p class="text-[10px] text-stone-400">Brooding + Growing</p>
					</div>

					<p class="text-base font-bold text-stone-900 tabular-nums">
						{formatPerChick(blockPerBirdGrand ?? 0)}
					</p>
				</div>
			</section>
		{/if}

		<!-- ===================== VOLUME SUMMARY ===================== -->
		<section class="h-fit overflow-hidden rounded-lg border border-stone-200 bg-white">
			<div class="flex items-center justify-between border-b border-stone-200 px-3 py-2">
				<div class="flex items-center gap-2">
					<Bird class="size-3.5 text-stone-500" />
					<h2 class="text-xs font-semibold text-stone-900">Volume Summary</h2>
				</div>

				<span class="text-[10px] font-semibold tracking-wider text-stone-400 uppercase">
					{type}
				</span>
			</div>

			<div class="grid grid-cols-2 gap-x-4 gap-y-3 p-3">
				<!-- Volume -->
				<div class="col-span-2 flex items-center justify-between border-b border-stone-100 pb-2">
					<span class="text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
						Volume
					</span>

					<span class="text-sm font-bold text-stone-900 tabular-nums">
						{formatNumber(volumeSummary.volume)}
					</span>
				</div>

				<!-- First Mortality -->
				<div class="flex items-center justify-between">
					<span class="text-xs text-stone-600">
						{(volumeSummary.mortality.firstRate * 100).toFixed(2)}% MTY
					</span>

					<span class="text-xs font-semibold text-stone-800 tabular-nums">
						{formatNumber(volumeSummary.mortality.firstValue)}
					</span>
				</div>

				<!-- Second Mortality -->
				<div class="flex items-center justify-between">
					<span class="text-xs text-stone-600">
						{(volumeSummary.mortality.secondRate * 100).toFixed(2)}% MTY
					</span>

					<span class="text-xs font-semibold text-stone-800 tabular-nums">
						{formatNumber(volumeSummary.mortality.secondValue)}
					</span>
				</div>

				<!-- First Net Volume -->
				<div class="flex items-center justify-between rounded-md bg-stone-50 px-2 py-1.5">
					<span class="text-[10px] font-semibold text-stone-600">
						{isCCS ? 'Less 1.75%' : 'NET (2.5%)'}
					</span>

					<span class="text-xs font-bold text-stone-900 tabular-nums">
						{formatNumber(volumeSummary.netVolume.first)}
					</span>
				</div>

				<!-- Second Net Volume -->
				<div class="flex items-center justify-between rounded-md bg-stone-100 px-2 py-1.5">
					<span class="text-[10px] font-bold tracking-wider text-stone-700 uppercase">
						Net Volume
					</span>

					<span class="text-sm font-bold text-stone-900 tabular-nums">
						{formatNumber(volumeSummary.netVolume.second)}
					</span>
				</div>
			</div>
		</section>
	</div>
</div>
