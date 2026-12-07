<script lang="ts">
	import { slide } from 'svelte/transition';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import {
		CalendarIcon,
		MapPinIcon,
		UserIcon,
		ChevronDownIcon,
		BuildingIcon,
		BanknoteIcon
	} from '@lucide/svelte';
	import type { TruckTrip } from '#lib/server/services/trucks.services.ts';

	let { trip }: { trip: TruckTrip } = $props();

	let expanded = $state(false);

	const statusStyles: Record<string, string> = {
		draft: 'bg-gray-100 text-gray-700 ring-gray-200',
		dispatched: 'bg-sky-50 text-sky-700 ring-sky-200',
		delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
		cancelled: 'bg-red-50 text-red-700 ring-red-200'
	};
	const statusLabels: Record<string, string> = {
		draft: 'Draft',
		dispatched: 'On trip',
		delivered: 'Delivered',
		cancelled: 'Cancelled'
	};

	function formatDate(s: string | null) {
		if (!s) return '—';
		try {
			return new Date(s).toLocaleDateString('en-PH', {
				month: 'short',
				day: 'numeric',
				year: 'numeric'
			});
		} catch {
			return s;
		}
	}

	function formatAmount(n: number | null) {
		if (n == null) return null;
		return n.toLocaleString('en-PH', { style: 'currency', currency: 'PHP' });
	}

	const loadPct = $derived(
		trip.truckCapacity > 0
			? Math.min(100, Math.round((trip.totalBags / trip.truckCapacity) * 100))
			: 0
	);
</script>

<div
	class="group overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
>
	<button
		type="button"
		onclick={() => (expanded = !expanded)}
		class="flex w-full items-start justify-between gap-3 p-4 text-left"
		aria-expanded={expanded}
	>
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center gap-2">
				<Badge variant="secondary" class="font-mono">{trip.tripCode}</Badge>
				<span
					class="rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset {statusStyles[
						trip.status
					] ?? 'bg-gray-100 text-gray-600 ring-gray-200'}"
				>
					{statusLabels[trip.status] ?? trip.status}
				</span>
			</div>
			<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
				<span class="inline-flex items-center gap-1">
					<CalendarIcon class="h-3 w-3" />
					{formatDate(trip.dispatchDate)}
				</span>
				{#if trip.farms.length}
					<span class="inline-flex items-center gap-1">
						<MapPinIcon class="h-3 w-3" />
						{trip.farms.length}
						{trip.farms.length === 1 ? 'farm' : 'farms'}
					</span>
				{/if}
				{#if trip.driverName}
					<span class="inline-flex items-center gap-1">
						<UserIcon class="h-3 w-3" />
						{trip.driverName}
					</span>
				{/if}
				<span class="font-mono text-gray-600">
					{trip.totalBags.toLocaleString()} bags
				</span>
			</div>
		</div>
		<ChevronDownIcon
			class="h-4 w-4 shrink-0 text-gray-400 transition-transform {expanded ? 'rotate-180' : ''}"
		/>
	</button>

	{#if expanded}
		<div transition:slide={{ duration: 180 }} class="border-t border-gray-100 px-4 py-3 text-sm">
			<!-- Load bar -->
			{#if trip.truckCapacity > 0}
				<div>
					<div
						class="flex items-center justify-between text-[10px] font-semibold tracking-wider text-gray-400 uppercase"
					>
						<span>Load</span>
						<span>{loadPct}%</span>
					</div>
					<div class="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
						<div
							class="h-full rounded-full bg-red-600 transition-all"
							style="width: {loadPct}%"
						></div>
					</div>
					<p class="mt-1 text-xs text-gray-500">
						<span class="font-semibold text-gray-900">{trip.totalBags.toLocaleString()}</span>
						/ {trip.truckCapacity.toLocaleString()} bags capacity
					</p>
				</div>
			{/if}

			<!-- Detail grid -->
			<div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
				<div>
					<p class="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Arrival</p>
					<p class="mt-0.5 font-semibold text-gray-900">{formatDate(trip.arrivalDate)}</p>
				</div>
				{#if trip.trucker}
					<div>
						<p class="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Trucker</p>
						<p class="mt-0.5 inline-flex items-center gap-1 font-semibold text-gray-900">
							<BuildingIcon class="h-3 w-3 text-gray-400" />
							{trip.trucker}
						</p>
					</div>
				{/if}
				{#if formatAmount(trip.amount)}
					<div>
						<p class="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Amount</p>
						<p class="mt-0.5 inline-flex items-center gap-1 font-semibold text-gray-900">
							<BanknoteIcon class="h-3 w-3 text-gray-400" />
							{formatAmount(trip.amount)}
						</p>
					</div>
				{/if}
			</div>

			{#if trip.farms.length}
				<div class="mt-3">
					<p class="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">Farms</p>
					<div class="mt-1 flex flex-wrap gap-1">
						{#each trip.farms as f (f)}
							<span class="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-gray-700">
								{f}
							</span>
						{/each}
					</div>
				</div>
			{/if}

			{#if trip.supplierDrNumber || trip.saleInvoiceNumber}
				<div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
					{#if trip.supplierDrNumber}
						<span>DR: <span class="font-mono">{trip.supplierDrNumber}</span></span>
					{/if}
					{#if trip.saleInvoiceNumber}
						<span>Invoice: <span class="font-mono">{trip.saleInvoiceNumber}</span></span>
					{/if}
				</div>
			{/if}

			{#if trip.remarks}
				<p class="mt-3 text-xs text-gray-500">{trip.remarks}</p>
			{:else if trip.notes}
				<p class="mt-3 text-xs text-gray-500">{trip.notes}</p>
			{/if}
		</div>
	{/if}
</div>
