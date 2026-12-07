<script lang="ts">
	import {
		FeedPlanner,
		setPlanner,
		PlannerHeader,
		TruckPicker,
		FillMeter,
		OrderTable,
		ShortTruckOptions,
		WarningsList,
		ForecastTable,
		OrderActions,
		PriorityFarms,
		FarmSummary,
		OpenOrders,
		DriverPicker
	} from '#lib/components/feed-planner/index.ts';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	setPlanner(new FeedPlanner(() => data));

	let activeTab = $state<'farms' | 'forecast'>('farms');
</script>

<div class="flex h-full w-full flex-col overflow-hidden rounded-tl-4xl bg-stone-50">
	<div class="flex-1 overflow-y-auto p-6 sm:p-8">
		<div class="mx-auto max-w-[1600px] space-y-6">
			<PlannerHeader />

			<div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
				<!-- Left Column (8 cols): Primary Execution & Allocation -->
				<main class="space-y-6 xl:col-span-8">
					<div class="@container">
						<div class="grid gap-2 @xl:grid-cols-2">
							<section aria-label="Truck selection" class="min-w-0">
								<TruckPicker />
							</section>
							<section aria-label="Driver selection" class="min-w-0">
								<DriverPicker />
							</section>
						</div>
					</div>
					<section aria-label="Proposed Order">
						<OrderTable />
					</section>

					<PriorityFarms />

					<!-- Tabbed Secondary Tables to Prevent Endless Vertical Scroll -->
					<section class="space-y-4">
						<div class="flex items-center gap-6 border-b border-stone-200">
							<button
								type="button"
								onclick={() => (activeTab = 'farms')}
								class="border-b-2 pb-2.5 text-sm font-medium transition-colors {activeTab ===
								'farms'
									? 'border-red-600 text-red-600'
									: 'border-transparent text-stone-500 hover:text-stone-800'}"
							>
								By Farm
							</button>
							<button
								type="button"
								onclick={() => (activeTab = 'forecast')}
								class="border-b-2 pb-2.5 text-sm font-medium transition-colors {activeTab ===
								'forecast'
									? 'border-red-600 text-red-600'
									: 'border-transparent text-stone-500 hover:text-stone-800'}"
							>
								Order Forecast
							</button>
						</div>

						{#if activeTab === 'farms'}
							<FarmSummary />
						{:else}
							<ForecastTable />
						{/if}
					</section>
				</main>

				<!-- Right Column (4 cols): Sticky Diagnostics & Live Context -->
				<aside
					class="space-y-4 rounded-xl border bg-white p-4 shadow-xs xl:sticky xl:top-0 xl:col-span-4"
				>
					<FillMeter />
					<ShortTruckOptions />
					<WarningsList />
					<!-- <OpenOrders plans={data.plans} /> -->
				</aside>
			</div>
		</div>
	</div>

	<!-- Pinned Bottom Action Bar -->
	<footer class="shrink-0 border-t border-stone-200 bg-white px-6 py-3.5 sm:px-8">
		<div class="mx-auto max-w-[1600px]">
			<OrderActions message={form?.message} planId={data.draft?.id ?? null} />
		</div>
	</footer>
</div>
