<script>
	import Droplets from '@lucide/svelte/icons/droplets';
	import Pill from '@lucide/svelte/icons/pill';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import MedicationSummary from './medication-summary.svelte';
	import { Syringe } from '@lucide/svelte';
	import {
		buildVaccination,
		buildSchedule,
		createDays,
		sanitizeDecimal,
		gallonsNum,
		litersNum,
		doseNum,
		fmt,
		onPerBirdInput,
		onGallonsInput
	} from '#lib/medication/medication.ts';

	/**
	 * columns:  MemoryColumn[] for the selected farm group
	 * volume:   farm volume used for the water calculation
	 * onchange: called with a plain-data snapshot whenever anything changes
	 */
	let {
		columns = [],
		volume = 0,
		onchange,
		type,
		qty = $bindable({}),
		price = $bindable({})
	} = $props();

	let days = $state(createDays(type));
	$effect(() => {
		days = createDays(type);
	});

	const gallons = (day) => fmt(gallonsNum(day, volume, type));
	const liters = (day) => fmt(litersNum(day, volume, type));
	const dose = (day, col) => fmt(doseNum(days, day, col, volume, type));

	// What the editable gallons input should show.
	// If the user typed a value, show their raw text (so trailing "." or "0." survives);
	// otherwise show the auto-derived string.
	function gallonsInputValue(day) {
		if (day.manualGallons !== '') return day.manualGallons;
		const g = gallonsNum(day, volume, type);
		return g == null ? '' : String(g);
	}

	// Single source of truth: used by onchange AND by the summary below.
	const schedule = $derived({
		medications: columns,
		volume,
		days: buildSchedule(days, columns, volume, type)
	});

	const vaccination = $derived(
		buildVaccination(
			days.map((d) => d.age),
			Number(volume),
			type
		)
	);

	$effect(() => {
		onchange?.(
			$state.snapshot({
				medications: columns,
				volume,
				days: schedule.days,
				vaccination
			})
		);
	});

	// shared class strings keep the markup readable
	const th =
		'sticky top-0 z-20 h-8 border-r border-b border-stone-200 bg-stone-50 px-2 text-center text-[9px] font-semibold tracking-wider text-stone-700 uppercase';
	const thAge =
		'sticky top-0 left-0 z-30 h-8 w-14 border-r border-b border-stone-200 bg-stone-100 px-2 text-center text-[9px] font-semibold tracking-wider text-stone-700 uppercase';
	const tdAge = 'sticky left-0 z-10 border-r border-b border-stone-200 bg-stone-100 p-0';
	const td = 'border-r border-b border-stone-200 p-0';
	const tdStatic =
		'border-r border-b border-stone-200 px-2 py-1.5 text-center text-xs text-stone-700 tabular-nums';

	const cellInput =
		'h-7 rounded-none border-0 bg-transparent px-2 text-right text-xs text-stone-800 tabular-nums shadow-none md:text-xs focus-visible:bg-stone-50 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-stone-400';
</script>

<div class="flex flex-col gap-3">
	<div class="flex flex-row gap-2">
		<!-- ===================== MEDICATION ===================== -->
		<section
			aria-labelledby="medication-title"
			class="w-full overflow-hidden rounded-lg border border-stone-200 bg-white"
		>
			<!-- Header -->
			<div
				class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2"
			>
				<div class="flex items-center gap-2">
					<Pill class="size-3.5 text-stone-500" />
					<h2 id="medication-title" class="text-xs font-semibold text-stone-900">Medication</h2>
					<span class="text-[10px] text-stone-400">· {columns.length} items</span>
				</div>

				<p class="hidden text-[10px] text-stone-500 md:block">
					Click a day number to toggle <span class="font-semibold text-sky-700">Water Only</span>.
				</p>
			</div>

			{#if columns.length === 0}
				<p class="px-3 py-6 text-center text-xs text-stone-500">
					No medicines in the memory for this farm type yet. Use “Medication memory” to add some.
				</p>
			{/if}

			<div
				class="[&>[data-slot=table-container]]:max-h-[70vh] [&>[data-slot=table-container]]:overflow-auto"
			>
				<Table.Root class="w-max min-w-full border-separate border-spacing-0 text-xs">
					<Table.Header>
						<Table.Row class="border-0 hover:bg-transparent">
							<Table.Head class={thAge}>Age</Table.Head>
							<Table.Head class="{th} w-15">Water / Bird</Table.Head>
							<Table.Head class="{th} w-15">Water Gallons</Table.Head>
							<Table.Head class="{th} w-15">Water Liters</Table.Head>

							{#each columns as col (col.id)}
								<Table.Head class="{th} min-w-32">
									<div class="flex flex-col items-center leading-tight normal-case">
										<span
											class="max-w-full truncate text-xs font-semibold tracking-normal text-stone-900"
											title={col.name}
										>
											{col.name}
										</span>
										<span class="text-[9px] font-medium tracking-wider text-stone-500 uppercase">
											{col.value}
											{col.unit}
										</span>
									</div>
								</Table.Head>
							{/each}
						</Table.Row>
					</Table.Header>

					<Table.Body>
						{#each days as day (day.age)}
							<Table.Row class="border-0 hover:bg-transparent">
								<Table.Cell class={tdAge}>
									<button
										type="button"
										onclick={() => (day.waterOnly = !day.waterOnly)}
										class="h-7 w-full px-2 text-center text-xs font-semibold text-stone-900 transition hover:bg-stone-200 focus-visible:ring-1 focus-visible:ring-stone-400 focus-visible:outline-none focus-visible:ring-inset"
										title={day.waterOnly ? 'Mark as medicated day' : 'Mark as water only'}
										aria-pressed={day.waterOnly}
									>
										{day.age}
									</button>
								</Table.Cell>

								<!-- Water per bird (editable) -->
								<Table.Cell class={td}>
									<Input
										value={day.perBird}
										inputmode="decimal"
										oninput={(e) => onPerBirdInput(day, e)}
										aria-label="Water per bird (mL), day {day.age}"
										class={cellInput}
									/>
								</Table.Cell>

								<!-- Gallons (editable — recalculates liters + doses for this row) -->
								<Table.Cell class={td}>
									<Input
										value={gallonsInputValue(day)}
										inputmode="decimal"
										oninput={(e) => onGallonsInput(day, e)}
										aria-label="Water gallons, day {day.age}"
										class={cellInput}
									/>
								</Table.Cell>

								<!-- Liters (calculated from gallons) -->
								<Table.Cell class={td}>
									<Input
										value={liters(day)}
										readonly
										tabindex={-1}
										aria-label="Water liters, day {day.age}"
										class={cellInput}
									/>
								</Table.Cell>

								{#if day.waterOnly}
									{#if columns.length}
										<Table.Cell
											colspan={columns.length}
											class="border-b border-sky-200 bg-sky-50 p-0 text-center text-[10px] font-semibold tracking-widest text-sky-700 uppercase"
										>
											<span class="inline-flex items-center gap-1">
												<Droplets class="size-3" />
												Water only
											</span>
										</Table.Cell>
									{/if}
								{:else}
									{#each columns as col (col.id)}
										{#if col.ages?.includes(day.age)}
											<Table.Cell class={td}>
												<Input
													value={dose(day, col)}
													readonly
													tabindex={-1}
													aria-label="{col.name} dose, day {day.age}"
													title="{col.value} {col.unit} × {gallons(day)} gal"
													class={cellInput}
												/>
											</Table.Cell>
										{:else}
											<!-- not given at this age: locked -->
											<Table.Cell
												class="border-r border-b border-stone-200 bg-stone-100/70 p-0"
												aria-disabled="true"
											></Table.Cell>
										{/if}
									{/each}
								{/if}
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		</section>

		<!-- ===================== VACCINATION ===================== -->
		<section
			aria-labelledby="vaccination-title"
			class="w-2xl overflow-hidden rounded-lg border border-stone-200 bg-white"
		>
			<!-- Header -->
			<div
				class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2"
			>
				<div class="flex items-center gap-2">
					<Syringe class="size-3.5 text-stone-500" />
					<h2 id="vaccination-title" class="text-xs font-semibold text-stone-900">Vaccination</h2>
					<span class="text-[10px] text-stone-400">· 6 items</span>
				</div>
			</div>

			<div
				class="[&>[data-slot=table-container]]:max-h-[70vh] [&>[data-slot=table-container]]:overflow-auto"
			>
				<Table.Root class="w-max min-w-full border-separate border-spacing-0 text-xs">
					<Table.Header>
						<Table.Row class="border-0 hover:bg-transparent">
							<Table.Head class={thAge}>Age</Table.Head>
							<Table.Head class="{th} w-15">Gal</Table.Head>
							<Table.Head class="{th} w-15">L</Table.Head>
							<Table.Head class="{th} w-15">NBL</Table.Head>
							<Table.Head class="{th} w-15">Gumboro</Table.Head>
							<Table.Head class="{th} w-15">Vac Safe</Table.Head>
						</Table.Row>
					</Table.Header>

					<Table.Body>
						{#each vaccination as row (row.age)}
							<Table.Row class="border-0 hover:bg-transparent">
								<Table.Cell class={tdAge}>
									<div
										class="flex h-7 items-center justify-center text-xs font-semibold text-stone-900"
									>
										{row.age}
									</div>
								</Table.Cell>
								<Table.Cell class={tdStatic}>{fmt(row.gallons)}</Table.Cell>
								<Table.Cell class={tdStatic}>{fmt(row.liters)}</Table.Cell>
								<Table.Cell class={tdStatic}>{fmt(row.nbl)}</Table.Cell>
								<Table.Cell class={tdStatic}>{fmt(row.gumboro)}</Table.Cell>
								<Table.Cell class={tdStatic}>{fmt(row.vacSafe)}</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			</div>
		</section>
	</div>

	<!-- Vitamins summary, fed by the same snapshot -->
	<MedicationSummary {schedule} birdCount={volume} {vaccination} />
</div>
