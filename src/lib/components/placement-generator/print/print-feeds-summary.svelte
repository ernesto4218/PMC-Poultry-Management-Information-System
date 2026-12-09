<script lang="ts">
	import { formatNumber, formatPerChick, formatCurrency } from '#lib/utils/format.ts';
	import { getComputationBasis } from '#lib/utils/computation-basis.ts';
	import type { BlockDisplays } from '../particulars-table.svelte';

	let {
		feeds,
		volume,
		type,
		particulars,
		blockDisplays = {},
		blockPerBirdGrand
	}: {
		feeds: any;
		volume: number;
		type: string;
		particulars: any;
		blockDisplays?: BlockDisplays;
		blockPerBirdGrand: number;
	} = $props();

	const basis = $derived(getComputationBasis(type, volume));
	const volumeSummary = $derived(particulars.summary);
	const isCCS = $derived(type?.toUpperCase() === 'CCS');
	const formatRate = (rate: number) => (rate * 100).toFixed(2);

	const broodingPerBird = $derived(blockDisplays['brooding']);
	const growingPerBird = $derived(blockDisplays['growing']);

	const perBirdCategories = ['DOC', 'FEEDS', 'MED&VAC', 'OTHERS', 'ADVANCES'];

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

		if (!d && g.totalBagsPer1000) d = (g.totalQty * 1000) / g.totalBagsPer1000;

		return d;
	};

	const groupPerChickValue = (g: any): number => {
		const d = divisorFor(g);
		return d > 0 ? g.totalAmount / d : 0;
	};

	const totalPerChickValue = $derived(
		(feeds?.groups ?? []).reduce((sum: number, g: any) => sum + groupPerChickValue(g), 0)
	);

	$effect(() => {
		console.log(' broodingPerBird from print', broodingPerBird);
		console.log(' growingPerBird from print ', growingPerBird);
		console.log(' bockdisplays from print ', blockDisplays);
	});
</script>

<div class="grid grid-cols-2 items-start gap-x-3 gap-y-3">
	<!-- FEEDS SUMMARY -->
	<section class="min-w-0 break-inside-avoid">
		<div class="border-b bg-gray-100 px-1 py-0.5">
			<h2 class="text-[8px] leading-tight font-bold tracking-wide text-gray-900 uppercase">
				Feeds Summary
			</h2>
		</div>

		<table class="w-full table-fixed border-collapse">
			<colgroup>
				<col class="w-[46%]" />
				<col class="w-[14%]" />
				<col class="w-[25%]" />
				<col class="w-[15%]" />
			</colgroup>

			<thead>
				<tr>
					<th class="border-b px-0.5 text-left text-[8px] leading-tight font-bold">Feed</th>
					<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Qty</th>
					<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Amount</th>
					<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Bags/1k</th>
				</tr>
			</thead>

			<tbody>
				{#each feeds.groups as g (g.key)}
					<tr>
						<td
							colspan="4"
							class="border-b border-gray-200 bg-gray-50 px-0.5 text-left text-[7px] font-semibold tracking-wide text-gray-700 uppercase"
						>
							{g.label}
							<span class="text-[6px] font-normal text-gray-500">· {g.items.length} items</span>
						</td>
					</tr>

					{#each g.items as i (i.id)}
						<tr>
							<td class="border-b border-gray-200 pr-0.5 pl-2 text-[8px] leading-tight font-medium">
								{i.displayName ?? i.name}
							</td>
							<td
								class="border-b border-gray-200 px-0.5 text-right text-[8px] leading-tight tabular-nums"
							>
								{Math.round(i.qty)}
							</td>
							<td
								class="border-b border-gray-200 px-0.5 text-right text-[8px] leading-tight whitespace-nowrap tabular-nums"
							>
								₱{formatCurrency(i.amount)}
							</td>
							<td
								class="border-b border-gray-200 px-0.5 text-right text-[8px] leading-tight tabular-nums"
							>
								{formatBags(i.bagsPer1000)}
							</td>
						</tr>
					{/each}

					<tr>
						<td class="border-b border-gray-200 px-0.5 pl-2 text-[8px] font-semibold">Total</td>
						<td
							class="border-b border-gray-200 px-0.5 text-right text-[8px] font-semibold tabular-nums"
						>
							{Math.round(g.totalQty)}
						</td>
						<td
							class="border-b border-gray-200 px-0.5 text-right text-[8px] font-semibold whitespace-nowrap tabular-nums"
						>
							₱{formatCurrency(g.totalAmount)}
						</td>
						<td
							class="border-b border-gray-200 px-0.5 text-right text-[8px] font-semibold tabular-nums"
						>
							{formatBags(g.totalBagsPer1000)}
						</td>
					</tr>
				{/each}
			</tbody>

			<tfoot>
				<tr class="bg-gray-100">
					<td
						class="border-t border-gray-400 px-0.5 text-left text-[7px] font-bold tracking-wide uppercase"
					>
						Overall total
					</td>
					<td class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold tabular-nums">
						{formatNumber(Math.round(feeds.totals.qty))}
					</td>
					<td
						class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold whitespace-nowrap tabular-nums"
					>
						₱{formatCurrency(feeds.totals.amount)}
					</td>
					<td class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold tabular-nums">
						{formatBags(feeds.totals.bagsPer1000)}
					</td>
				</tr>
			</tfoot>
		</table>
	</section>

	<div class="flex flex-col gap-3">
		<!-- FEEDS COST BREAKDOWN -->
		<section class="min-w-0 break-inside-avoid">
			<div class="border-b bg-gray-100 px-1 py-0.5">
				<h2 class="text-[8px] leading-tight font-bold tracking-wide text-gray-900 uppercase">
					Feeds Cost Breakdown
				</h2>
			</div>

			<table class="w-full table-fixed border-collapse">
				<colgroup>
					<col class="w-[30%]" />
					<col class="w-[45%]" />
					<col class="w-[25%]" />
				</colgroup>

				<thead>
					<tr>
						<th class="border-b px-0.5 text-left text-[8px] leading-tight font-bold">Feed</th>
						<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold"
							>Amount ÷ Birds</th
						>
						<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Per bird</th>
					</tr>
				</thead>

				<tbody>
					{#each feeds.groups as g (g.key)}
						<tr>
							<td class="border-b border-gray-200 px-0.5 text-[8px] leading-tight font-medium">
								{g.label}
							</td>
							<td
								class="border-b border-gray-200 px-0.5 text-right text-[8px] leading-tight whitespace-nowrap tabular-nums"
							>
								₱{formatCurrency(g.totalAmount)} ÷ {formatNumber(divisorFor(g))}
							</td>
							<td
								class="border-b border-gray-200 px-0.5 text-right text-[8px] leading-tight font-bold tabular-nums"
							>
								{formatPerChick(groupPerChickValue(g))}
							</td>
						</tr>
					{/each}
				</tbody>

				<tfoot>
					<tr class="bg-gray-100">
						<td class="border-t border-gray-400 px-0.5 text-[7px] font-bold uppercase">Total</td>
						<td
							class="border-t border-gray-400 px-0.5 text-right text-[7px] whitespace-nowrap tabular-nums"
						>
							₱{formatCurrency(feeds.totals.amount)} ÷ {formatNumber(volume)}
						</td>
						<td
							class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold tabular-nums"
						>
							{formatPerChick(totalPerChickValue)}
						</td>
					</tr>
				</tfoot>
			</table>
		</section>

		<!-- PER CHICK BREAKDOWN -->
		<section class="min-w-0 break-inside-avoid">
			<div class="border-b bg-gray-100 px-1 py-0.5">
				<h2 class="text-[8px] leading-tight font-bold tracking-wide text-gray-900 uppercase">
					Per Chick Breakdown
				</h2>
			</div>

			<table class="w-full table-fixed border-collapse">
				<colgroup>
					<col class="w-[40%]" />
					<col class="w-[30%]" />
					<col class="w-[30%]" />
				</colgroup>

				<thead>
					<tr>
						<th class="border-b px-0.5 text-left text-[8px] leading-tight font-bold">Category</th>
						<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Brooding</th>
						<th class="border-b px-0.5 text-right text-[8px] leading-tight font-bold">Growing</th>
					</tr>
				</thead>

				<tbody>
					{#each perBirdCategories as category (category)}
						{@const broodingValue = broodingPerBird?.perBird.categories?.[category] ?? 0}
						{@const growingValue = growingPerBird?.perBird.categories?.[category] ?? 0}

						{#if broodingValue !== 0 || growingValue !== 0}
							<tr>
								<td class="border-b border-gray-200 px-0.5 text-[8px] leading-tight font-medium">
									{category}
								</td>
								<td
									class="border-b border-gray-200 px-0.5 text-right text-[8px] leading-tight tabular-nums"
								>
									{formatPerChick(broodingValue)}
								</td>
								<td
									class="border-b border-gray-200 px-0.5 text-right text-[8px] leading-tight tabular-nums"
								>
									{formatPerChick(growingValue)}
								</td>
							</tr>
						{/if}
					{/each}
				</tbody>

				<tfoot>
					<tr class="bg-gray-100">
						<td class="border-t border-gray-400 px-0.5 text-[7px] font-bold uppercase">Subtotal</td>
						<td class="border-t border-gray-400 px-0.5 text-right text-[7px] tabular-nums">
							{formatPerChick(broodingPerBird?.perBird.grand ?? 0)}
						</td>
						<td class="border-t border-gray-400 px-0.5 text-right text-[7px] tabular-nums">
							{formatPerChick(growingPerBird?.perBird.grand ?? 0)}
						</td>
					</tr>
					<tr>
						<td class="px-0.5 text-[7px] font-bold uppercase">Total per bird</td>
						<td colspan="2" class="px-0.5 text-right text-[7px] font-bold tabular-nums">
							{formatPerChick(blockPerBirdGrand ?? 0)}
						</td>
					</tr>
				</tfoot>
			</table>
		</section>

		<!-- VOLUME SUMMARY -->
		<section class="min-w-0 break-inside-avoid">
			<div class="border-b bg-gray-100 px-1 py-0.5">
				<h2 class="text-[8px] leading-tight font-bold tracking-wide text-gray-900 uppercase">
					Volume Summary
				</h2>
			</div>

			<table class="w-full table-fixed border-collapse">
				<colgroup>
					<col class="w-[27%]" />
					<col class="w-[23%]" />
					<col class="w-[27%]" />
					<col class="w-[23%]" />
				</colgroup>

				<tbody>
					<tr>
						<td class="border-b border-gray-200 px-0.5 text-[8px] font-bold">Volume</td>
						<td
							colspan="3"
							class="border-b border-gray-200 px-0.5 text-right text-[8px] font-bold tabular-nums"
						>
							{formatNumber(volumeSummary.volume)}
						</td>
					</tr>

					<tr>
						<td class="border-b border-gray-200 px-0.5 text-[8px]">
							{formatRate(volumeSummary.mortality.firstRate)}% MTY
						</td>
						<td class="border-b border-gray-200 px-0.5 text-right text-[8px] tabular-nums">
							{formatNumber(volumeSummary.mortality.firstValue)}
						</td>
						<td class="border-b border-gray-200 px-0.5 text-[8px]">
							{formatRate(volumeSummary.mortality.secondRate)}% MTY
						</td>
						<td class="border-b border-gray-200 px-0.5 text-right text-[8px] tabular-nums">
							{formatNumber(volumeSummary.mortality.secondValue)}
						</td>
					</tr>

					<tr class="bg-gray-100">
						<td class="border-t border-gray-400 px-0.5 text-[7px] font-semibold">
							{isCCS ? 'Less 1.75%' : 'NET (2.5%)'}
						</td>
						<td
							class="border-t border-gray-400 px-0.5 text-right text-[7px] font-semibold tabular-nums"
						>
							{formatNumber(volumeSummary.netVolume.first)}
						</td>
						<td class="border-t border-gray-400 px-0.5 text-[7px] font-bold uppercase"
							>Net Volume</td
						>
						<td
							class="border-t border-gray-400 px-0.5 text-right text-[7px] font-bold tabular-nums"
						>
							{formatNumber(volumeSummary.netVolume.second)}
						</td>
					</tr>
				</tbody>
			</table>
		</section>
	</div>
</div>
