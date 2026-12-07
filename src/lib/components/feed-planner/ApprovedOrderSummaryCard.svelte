<script lang="ts">
	import type { PlanRecord } from './ApprovedOrdersList.svelte';

	let {
		plans,
		message
	}: {
		plans: PlanRecord[];
		message?: string | null;
	} = $props();

	const approvedPlans = $derived(plans.filter((p) => p.status === 'approved'));
	const deliveredPlans = $derived(plans.filter((p) => p.status === 'delivered'));
	const cancelledPlans = $derived(plans.filter((p) => p.status === 'cancelled'));

	const approvedSacks = $derived(approvedPlans.reduce((sum, p) => sum + p.totalQty, 0));
	const deliveredSacks = $derived(deliveredPlans.reduce((sum, p) => sum + p.totalQty, 0));
	const activeTrucks = $derived(new Set(approvedPlans.map((p) => p.truck)).size);
</script>

<aside class="space-y-3">
	<div class="rounded-xl border border-stone-200 bg-white px-3.5 py-3 shadow-xs">
		<div class="flex items-center gap-2">
			<span class="h-1.5 w-1.5 rounded-full bg-red-600"></span>
			<h2 class="text-xs font-semibold text-stone-900">Delivery overview</h2>
		</div>

		<dl class="mt-2.5 grid grid-cols-2 gap-2 text-xs">
			<div class="rounded-lg border border-red-100 bg-red-50/50 px-2.5 py-2">
				<dt class="text-[11px] text-red-700/80">Approved</dt>
				<dd class="mt-0.5 text-base font-semibold text-red-700 tabular-nums">
					{approvedPlans.length}
				</dd>
				<dd class="text-[11px] text-red-700/80 tabular-nums">{approvedSacks} sacks</dd>
			</div>

			<div class="rounded-lg border border-emerald-100 bg-emerald-50/50 px-2.5 py-2">
				<dt class="text-[11px] text-emerald-700/80">Delivered</dt>
				<dd class="mt-0.5 text-base font-semibold text-emerald-700 tabular-nums">
					{deliveredPlans.length}
				</dd>
				<dd class="text-[11px] text-emerald-700/80 tabular-nums">{deliveredSacks} sacks</dd>
			</div>
		</dl>

		<p class="mt-2 text-[11px] text-muted-foreground tabular-nums">
			{activeTrucks} active {activeTrucks === 1 ? 'truck' : 'trucks'} · {cancelledPlans.length} cancelled.
		</p>
	</div>

	{#if message}
		<div
			class="rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-2 text-xs font-medium text-red-800"
		>
			{message}
		</div>
	{/if}
</aside>
