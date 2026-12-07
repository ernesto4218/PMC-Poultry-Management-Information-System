<script lang="ts">
	import Wheat from '@lucide/svelte/icons/wheat';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { formatNumber, formatPerChick, formatCurrency } from '#lib/utils/format.ts';
	import { toolbar, tableRoot, tableWrap, th, thFirst, tdBase, tdFirst, tfBase } from './styles.ts';
	import { Calculator, PhilippinePeso } from '@lucide/svelte';
	import { getComputationBasis } from '#lib/utils/computation-basis.ts';
	import ComputationBasis from './computation-basis.svelte';

	let {
		feeds,
		volume,
		totalPerChick = $bindable(0),
		type
	}: { feeds: any; volume: number; totalPerChick?: number; type: string } = $props();

	const basis = $derived(getComputationBasis(type, volume));

	// ---- Formatters ----
	// 0.0175 -> "1.75%", 0.05 -> "5%"
	const fmtPct = (n: number) => `${parseFloat((n * 100).toFixed(2))}%`;

	// 1715 -> "1,715.00"
	const fmt2 = (n: number) =>
		n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

	// 21.85 -> "21.9" (1 decimal)
	const formatBags = (n: number) =>
		n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

	// ---- Divisor per feed group ----
	const divisorFor = (g: any): number => {
		const s = `${g.key ?? ''} ${g.label ?? ''}`.toLowerCase();
		if (s.includes('grower')) return basis.netVolume;
		if (s.includes('starter')) return basis.midVolume;
		return volume;
	};

	// ---- Cost per chick (unrounded) ----
	const groupPerChickValue = (g: any): number => {
		const d = divisorFor(g);
		return d > 0 ? g.amount / d : 0;
	};

	// Total per chick = sum of the group per-chick values
	const totalPerChickValue = $derived(
		feeds.feedGroups.reduce((sum: number, g: any) => sum + groupPerChickValue(g), 0)
	);

	// ---- Bags allocation (per 1,000 chicks, unrounded) ----
	const bagsValue = (qty: number, divisor: number): number =>
		divisor > 0 ? qty / (divisor / 1000) : 0;

	// Total bags = sum of the group values
	const totalBags = $derived(
		feeds.feedGroups.reduce((sum: number, g: any) => sum + bagsValue(g.qty, divisorFor(g)), 0)
	);

	$effect(() => {
		totalPerChick = totalPerChickValue;
	});
</script>

<div class="flex flex-row gap-4">
	<!-- ===================== FEEDS SUMMARY ===================== -->
	<div class="w-full overflow-hidden rounded-lg border border-red-100 bg-white shadow-sm">
		<div class={toolbar}>
			<Wheat class="size-4 text-red-700" />

			<h2 class="text-sm font-bold tracking-wide text-gray-900 uppercase">Feeds Summary</h2>

			<Badge variant="secondary" class="bg-amber-100 text-amber-800 hover:bg-amber-100">
				{feeds.rows.length} feeds
			</Badge>

			<Badge variant="secondary" class="bg-amber-100 text-amber-800 hover:bg-amber-100">
				÷ {formatNumber(volume)} chicks
			</Badge>
		</div>

		<div class={tableWrap}>
			<Table.Root class={tableRoot}>
				<Table.Header>
					<Table.Row class="border-0 hover:bg-transparent">
						<Table.Head class="{thFirst} min-w-36 text-left">FEED</Table.Head>
						<Table.Head class="{th} text-left">SUPPLIER</Table.Head>
						<Table.Head class="{th} text-right">TOTAL QTY</Table.Head>
						<Table.Head class="{th} text-right">AMOUNT</Table.Head>
						<Table.Head class="{th} text-right">BAGS ALLOCATION /1000</Table.Head>
					</Table.Row>
				</Table.Header>

				<Table.Body>
					{#each feeds.feedGroups as g (g.key)}
						<!-- GROUP HEADING -->
						<Table.Row class="border-0 hover:bg-transparent">
							<Table.Cell
								colspan={5}
								class="border-b border-gray-300 bg-amber-100 px-2 py-1 text-xs font-bold tracking-wider text-amber-800 uppercase"
							>
								{g.label}
							</Table.Cell>
						</Table.Row>

						<!-- FEED ITEMS -->
						{#each g.rows as r (r.name)}
							<Table.Row class="border-0 hover:bg-amber-50/40">
								<Table.Cell class="{tdFirst} pl-5">
									{r.name}
								</Table.Cell>

								<Table.Cell class={tdBase}>
									{r.supplier ?? ''}
								</Table.Cell>

								<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
									{Math.round(r.qty)}
								</Table.Cell>

								<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
									{formatCurrency(r.amount)}
								</Table.Cell>

								<Table.Cell class="{tdBase} text-right font-mono tabular-nums">
									{formatBags(bagsValue(r.qty, divisorFor(g)))}
								</Table.Cell>
							</Table.Row>
						{/each}

						<!-- GROUP SUBTOTAL -->
						{#if g.rows.length > 1}
							<Table.Row class="border-0 hover:bg-transparent">
								<Table.Cell
									class="sticky left-0 z-10 border-r border-b border-gray-200 bg-stone-100 px-2 py-1.5 pl-5 text-xs font-semibold text-gray-600"
								>
									Total {g.label}
								</Table.Cell>

								<Table.Cell class="{tdBase} bg-stone-100"></Table.Cell>

								<Table.Cell
									class="{tdBase} bg-stone-100 text-right font-mono font-semibold tabular-nums"
								>
									{Math.round(g.qty)}
								</Table.Cell>

								<Table.Cell
									class="{tdBase} bg-stone-100 text-right font-mono font-semibold tabular-nums"
								>
									{formatCurrency(g.amount)}
								</Table.Cell>

								<Table.Cell
									class="{tdBase} bg-stone-100 text-right font-mono font-semibold tabular-nums"
								>
									{formatBags(bagsValue(g.qty, divisorFor(g)))}
								</Table.Cell>
							</Table.Row>
						{/if}
					{/each}
				</Table.Body>

				<Table.Footer class="border-0 bg-transparent">
					<Table.Row class="border-0 hover:bg-transparent">
						<Table.Cell class="{tfBase} uppercase">Total feeds cost</Table.Cell>

						<Table.Cell class={tfBase}></Table.Cell>

						<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
							{Math.round(feeds.qty)}
						</Table.Cell>

						<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
							{formatCurrency(feeds.amount)}
						</Table.Cell>

						<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
							{formatBags(totalBags)}
						</Table.Cell>
					</Table.Row>
				</Table.Footer>
			</Table.Root>
		</div>
	</div>

	<div class="flex h-fit w-full flex-col gap-4">
		<!-- ===================== FEEDS COST BREAKDOWN ===================== -->
		<div class="h-fit w-full overflow-hidden rounded-lg border border-red-100 bg-white shadow-sm">
			<div class={toolbar}>
				<PhilippinePeso class="size-4 text-red-700" />

				<h2 class="text-sm font-bold tracking-wide text-gray-900 uppercase">
					Feeds Cost Breakdown
				</h2>
			</div>

			<div class={tableWrap}>
				<Table.Root class={tableRoot}>
					<Table.Header>
						<Table.Row class="border-0 hover:bg-transparent">
							<Table.Head class="{thFirst} min-w-36 text-left">FEED</Table.Head>
							<Table.Head class="{th} text-right">TOTAL</Table.Head>
							<Table.Head class="{th} text-right">VOLUME</Table.Head>
							<Table.Head class="{th} text-right">COST / CHICK</Table.Head>
						</Table.Row>
					</Table.Header>

					<Table.Body>
						<!-- One row per group so the rows always add up to the footer -->
						{#each feeds.feedGroups as g (g.key)}
							<Table.Row class="border-0 hover:bg-transparent">
								<Table.Cell
									class="sticky left-0 z-10 border-r border-b border-gray-200 bg-stone-100 px-2 py-1.5 pl-5 text-xs font-semibold text-gray-600"
								>
									Total {g.label}
								</Table.Cell>

								<Table.Cell
									class="{tdBase} bg-stone-100 text-right font-mono font-semibold tabular-nums"
								>
									{formatCurrency(g.amount)}
								</Table.Cell>

								<Table.Cell
									class="{tdBase} bg-stone-100 text-right font-mono font-semibold tabular-nums"
								>
									{formatNumber(divisorFor(g))}
								</Table.Cell>

								<Table.Cell
									class="{tdBase} bg-stone-100 text-right font-mono font-semibold tabular-nums"
								>
									{formatPerChick(groupPerChickValue(g))}
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>

					<Table.Footer class="border-0 bg-transparent">
						<Table.Row class="border-0 hover:bg-transparent">
							<Table.Cell class="{tfBase} uppercase">Total feeds cost</Table.Cell>

							<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
								{formatCurrency(feeds.amount)}
							</Table.Cell>

							<Table.Cell class={tfBase}></Table.Cell>

							<Table.Cell class="{tfBase} text-right font-mono tabular-nums">
								{formatPerChick(totalPerChickValue)}
							</Table.Cell>
						</Table.Row>
					</Table.Footer>
				</Table.Root>
			</div>
		</div>
	</div>
</div>
