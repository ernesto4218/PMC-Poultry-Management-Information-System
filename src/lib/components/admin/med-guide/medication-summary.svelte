<script>
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import Syringe from '@lucide/svelte/icons/syringe';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { formatNumber } from '#lib/utils/format.ts';
	import { buildSummary } from '#lib/medication/medication.ts';

	let { schedule, birdCount = 0, vaccination = [] } = $props();

	let qty = $state({});
	let price = $state({});

	const defaultPrice = $derived(
		Object.fromEntries((schedule?.medications ?? []).map((m) => [m.id, String(m.price ?? '')]))
	);
	const effectivePrice = $derived({ ...defaultPrice, ...price });

	const summary = $derived(buildSummary(schedule, birdCount, qty, effectivePrice));

	const roundUp = (n, d = 0) => {
		const v = Number(Number(n).toPrecision(15)) || 0;
		const up = Math.ceil(Number(`${Math.abs(v)}e${d}`));
		return Math.sign(v) * Number(`${up}e-${d}`);
	};

	// Amount of one row = displayed (rounded-up) kls × price
	const rowAmount = (row) => roundUp(row.kls, 1) * (Number(effectivePrice[row.id]) || 0);

	const rows = $derived(summary.rows);
	const totalAmount = $derived(rows.reduce((s, r) => s + rowAmount(r), 0));
	const totalPerBirdGrams = $derived(summary.totalPerBirdGrams);
	const totalCostPerBird = $derived(Number(birdCount) ? totalAmount / Number(birdCount) : 0);

	// ---- Vaccines: aggregate the per-age rows into totals ----
	const vaccineTotals = $derived(
		vaccination.reduce(
			(acc, row) => ({
				gallons: acc.gallons + (Number(row.gallons) || 0),
				liters: acc.liters + (Number(row.liters) || 0),
				nbl: acc.nbl + (Number(row.nbl) || 0),
				gumboro: acc.gumboro + (Number(row.gumboro) || 0),
				vacSafe: acc.vacSafe + (Number(row.vacSafe) || 0)
			}),
			{ gallons: 0, liters: 0, nbl: 0, gumboro: 0, vacSafe: 0 }
		)
	);
	const totalDoses = $derived(vaccineTotals.nbl + vaccineTotals.gumboro + vaccineTotals.vacSafe);

	const fmt = (n, min = 2, max = 2) =>
		Number(n).toLocaleString('en-US', {
			minimumFractionDigits: min,
			maximumFractionDigits: max
		});

	// shared class strings keep the markup readable
	const head =
		'h-8 border-r border-b border-stone-200 bg-stone-50 px-2 text-center text-[9px] font-semibold tracking-wider text-stone-700 uppercase';
	const cell =
		'h-7 border-r border-b border-stone-200 px-2 py-0 text-right text-xs text-stone-700 tabular-nums';
	const nameCell =
		'h-7 border-r border-b border-stone-200 px-2 py-0 text-xs font-semibold text-stone-900';
	const footCell = 'h-8 border-t-2 border-stone-200 px-2 py-0';
	const cellInput =
		'h-7 rounded-none border-0 bg-transparent px-2 text-right text-xs text-stone-800 tabular-nums shadow-none md:text-xs focus-visible:bg-stone-50 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-stone-400';
</script>

<!-- Vitamins + Vaccines side-by-side on wide screens -->
<div class="flex flex-col gap-3 xl:flex-row">
	<!-- ===================== VITAMINS SUMMARY ===================== -->
	<section
		aria-labelledby="vitamins-summary-title"
		class="min-w-0 flex-1 overflow-hidden rounded-lg border border-stone-200 bg-white"
	>
		<!-- Header -->
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2"
		>
			<div class="flex items-center gap-2">
				<FlaskConical class="size-3.5 text-stone-500" />
				<h2 id="vitamins-summary-title" class="text-xs font-semibold text-stone-900">
					Vitamins Summary
				</h2>
				<span class="text-[10px] text-stone-400">· {rows.length} items</span>
			</div>

			<p class="hidden text-[10px] text-stone-500 md:block">
				Grams are totaled from the medication table. Per-bird = total ÷ {birdCount || 0} birds.
			</p>
		</div>

		<div class="overflow-x-auto">
			<Table.Root class="w-full min-w-[820px] border-separate border-spacing-0 text-xs">
				<Table.Header>
					<Table.Row class="border-0 hover:bg-transparent">
						<Table.Head class="{head} !text-left">Vitamins</Table.Head>
						<Table.Head class={head}>grms/ml</Table.Head>
						<Table.Head class={head}>kls/L</Table.Head>
						<Table.Head class={head}>grms/ml / Bird</Table.Head>
						<Table.Head class={head}>Price</Table.Head>
						<Table.Head class={head}>Amount</Table.Head>
						<Table.Head class="{head} border-r-0">Cost / Bird</Table.Head>
					</Table.Row>
				</Table.Header>

				<Table.Body>
					{#each rows as row (row.id)}
						<Table.Row
							class="border-0 hover:bg-stone-50/60 {row.grams === 0
								? 'bg-emerald-50 hover:bg-emerald-50'
								: ''}"
						>
							<Table.Cell class={nameCell}>
								{row.name}
							</Table.Cell>

							<Table.Cell class={cell}>{row.grams ? fmt(row.grams, 0, 2) : '-'}</Table.Cell>
							<Table.Cell class={cell}>
								{formatNumber(row.kls, { roundUp: true, decimals: 1 })}
							</Table.Cell>
							<Table.Cell class={cell}>
								{row.perBirdGrams ? fmt(row.perBirdGrams, 2, 4) : '-'}
							</Table.Cell>

							<Table.Cell class="border-r border-b border-stone-200 p-0">
								<Input
									value={effectivePrice[row.id] ?? ''}
									oninput={(e) => (price[row.id] = e.currentTarget.value)}
									inputmode="decimal"
									placeholder="0.00"
									aria-label="Price for {row.name}"
									class={cellInput}
								/>
							</Table.Cell>

							<Table.Cell class="{cell} font-medium">{fmt(row.amount)}</Table.Cell>
							<Table.Cell class="{cell} border-r-0 font-semibold text-stone-900">
								{fmt(row.costPerBird)}
							</Table.Cell>
						</Table.Row>
					{:else}
						<Table.Row class="hover:bg-transparent">
							<Table.Cell colspan={7} class="py-6 text-center text-xs text-stone-500">
								No medicines yet.
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>

				<Table.Footer class="border-0 bg-transparent">
					<Table.Row class="border-0 bg-stone-100 hover:bg-stone-100">
						<Table.Cell class="{footCell} text-[11px] font-bold text-stone-800">Total</Table.Cell>
						<Table.Cell class={footCell}></Table.Cell>
						<Table.Cell class={footCell}></Table.Cell>
						<Table.Cell
							class="{footCell} text-right text-[11px] font-bold text-stone-800 tabular-nums"
						>
							{fmt(totalPerBirdGrams, 2, 4)}
						</Table.Cell>
						<Table.Cell class={footCell}></Table.Cell>
						<Table.Cell
							class="{footCell} text-right text-[11px] font-bold text-stone-800 tabular-nums"
						>
							{fmt(totalAmount)}
						</Table.Cell>
						<Table.Cell class="{footCell} text-right text-xs font-bold text-stone-900 tabular-nums">
							{fmt(totalCostPerBird)}
						</Table.Cell>
					</Table.Row>
				</Table.Footer>
			</Table.Root>
		</div>
	</section>

	<!-- ===================== VACCINES SUMMARY ===================== -->
	<section
		aria-labelledby="vaccines-summary-title"
		class="h-fit overflow-hidden rounded-lg border border-stone-200 bg-white xl:w-96"
	>
		<!-- Header -->
		<div
			class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2"
		>
			<div class="flex items-center gap-2">
				<Syringe class="size-3.5 text-stone-500" />
				<h2 id="vaccines-summary-title" class="text-xs font-semibold text-stone-900">
					Vaccines Summary
				</h2>
				<span class="text-[10px] text-stone-400">· {vaccination.length} days</span>
			</div>
		</div>

		<Table.Root class="w-full border-separate border-spacing-0 text-xs">
			<Table.Header>
				<Table.Row class="border-0 hover:bg-transparent">
					<Table.Head class="{head} !text-left">Vaccines</Table.Head>
					<Table.Head class="{head} border-r-0">Doses</Table.Head>
				</Table.Row>
			</Table.Header>

			<Table.Body>
				{#if vaccination.length}
					<Table.Row class="border-0 hover:bg-stone-50/60">
						<Table.Cell class={nameCell}>NBL</Table.Cell>
						<Table.Cell class="{cell} border-r-0">{fmt(vaccineTotals.nbl, 0, 2)}</Table.Cell>
					</Table.Row>
					<Table.Row class="border-0 hover:bg-stone-50/60">
						<Table.Cell class={nameCell}>Gumboro</Table.Cell>
						<Table.Cell class="{cell} border-r-0">{fmt(vaccineTotals.gumboro, 0, 2)}</Table.Cell>
					</Table.Row>
					<Table.Row class="border-0 hover:bg-stone-50/60">
						<Table.Cell class={nameCell}>Vac Safe</Table.Cell>
						<Table.Cell class="{cell} border-r-0">{fmt(vaccineTotals.vacSafe, 0, 2)}</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row class="hover:bg-transparent">
						<Table.Cell colspan={2} class="py-6 text-center text-xs text-stone-500">
							No vaccination days scheduled.
						</Table.Cell>
					</Table.Row>
				{/if}
			</Table.Body>

			<Table.Footer class="border-0 bg-transparent">
				<Table.Row class="border-0 bg-stone-100 hover:bg-stone-100">
					<Table.Cell class="{footCell} text-[11px] font-bold text-stone-800">
						Total doses
					</Table.Cell>
					<Table.Cell class="{footCell} text-right text-xs font-bold text-stone-900 tabular-nums">
						{fmt(totalDoses, 0, 2)}
					</Table.Cell>
				</Table.Row>
			</Table.Footer>
		</Table.Root>

		<div class="flex items-center gap-2 border-t border-stone-200 px-3 py-2 text-xs tabular-nums">
			<span class="text-[10px] tracking-wider text-stone-500 uppercase">Water</span>
			<span class="font-semibold text-stone-900">{fmt(vaccineTotals.gallons)} gal</span>
			<span class="h-3 w-px bg-stone-200"></span>
			<span class="font-semibold text-stone-900">{fmt(vaccineTotals.liters)} L</span>
		</div>
	</section>
</div>
