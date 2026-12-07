<script lang="ts">
	import { fmt } from './format.ts';
	import { getPlanner } from './planner.svelte.ts';

	const planner = getPlanner();
	const forecast = $derived(planner.data.forecast);
</script>

<section aria-label="Order forecast">
	{#if planner.forecastStale}
		<div class="mb-1.5 flex justify-end">
			<span class="text-[11px] font-medium text-red-600">
				Baseline only — adjustments not reflected.
			</span>
		</div>
	{/if}

	<div class="overflow-hidden rounded-lg border bg-white">
		<p class="border-b bg-muted/40 px-3 py-1.5 text-xs">
			{#if forecast.coveredThrough.latest}
				Covers all demand through
				<strong>{fmt(forecast.coveredThrough.latest, true)}</strong>.
			{:else if forecast.coveredThrough.partial}
				<span class="text-red-600">
					Partially covers demand through
					<strong>{fmt(forecast.coveredThrough.partial, true)}</strong>.
				</span>
			{:else}
				<span class="text-red-600">No pending demand is covered yet.</span>
			{/if}
		</p>

		<div class="overflow-x-auto">
			<table class="w-full text-xs">
				<thead class="border-b bg-stone-50/70 text-left text-[11px] text-muted-foreground">
					<tr>
						<th class="px-3 py-1.5 font-medium">Order by</th>
						<th class="px-2.5 py-1.5 text-right font-medium">Demand</th>
						<th class="px-2.5 py-1.5 text-right font-medium">New order</th>
						<th class="px-2.5 py-1.5 font-medium">What to order</th>
						<th class="px-3 py-1.5 text-right font-medium">Trucks</th>
					</tr>
				</thead>
				<tbody>
					{#each forecast.windows as w (w.key)}
						<tr class="border-b last:border-0">
							<td class="px-3 py-1.5">
								<span class="font-medium">{w.label}</span>
								<span class="ml-1 text-[11px] text-muted-foreground">
									{fmt(w.target, true)}
								</span>
							</td>
							<td class="px-2.5 py-1.5 text-right tabular-nums">{w.demandTotal}</td>
							<td class="px-2.5 py-1.5 text-right tabular-nums">
								{#if w.newOrderTotal === 0}
									<span class="text-muted-foreground">Covered</span>
								{:else}
									<span class="font-semibold text-red-600">{w.newOrderTotal}</span>
								{/if}
							</td>
							<td class="px-2.5 py-1.5 text-[11px] text-muted-foreground">
								{Object.entries(w.newOrderPerFeed)
									.filter(([, n]) => n > 0)
									.map(([type, n]) => `${type}: ${n}`)
									.join(', ') || '—'}
							</td>
							<td class="px-3 py-1.5 text-right tabular-nums">
								{w.trucksNeeded > 0 ? `~${w.trucksNeeded}` : '—'}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</section>
