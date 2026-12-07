<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.ts';
	import { fmt } from './format.ts';
	import { getPlanner } from './planner.svelte.ts';
	import { SupplierPicker } from '#lib/components/feed-planner/index.ts';
	const planner = getPlanner();
</script>

<header class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
	<div>
		<h1 class="text-2xl font-semibold tracking-tight">Feed ordering</h1>
		<p class="text-sm text-muted-foreground">Review the suggested order, adjust, then approve.</p>
		{#if planner.earlyDays !== null}
			<p class="mt-1 text-xs text-muted-foreground">
				Suggesting lines due through <strong>{fmt(planner.cutoff, true)}</strong>.
			</p>
		{/if}
	</div>
	<div class="flex flex-wrap gap-3">
		<div class="w-60">
			<SupplierPicker />
		</div>
		<Input
			type="date"
			min={planner.data.today}
			value={planner.deliveryDate}
			oninput={(e) => planner.setDeliveryDate(e.currentTarget.value)}
			aria-label="Delivery date"
			class="h-9 w-40 bg-white"
		/>
		<select
			aria-label="Include later deliveries"
			class="h-9 rounded-md border bg-background px-2 text-sm"
			value={String(planner.earlyDays ?? 'any')}
			onchange={(e) => planner.setEarlyDays(e.currentTarget.value)}
		>
			<option value="0">Due by delivery date</option>
			<option value="3">Up to 3 days early</option>
			<option value="7">Up to 7 days early</option>
			<option value="any">Fill the truck</option>
		</select>
	</div>
</header>
