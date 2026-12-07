<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { ChevronRightIcon, LayersArrowUp, PencilLineIcon, Loader2Icon } from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/server/services/dispatch.service.ts';
	import LoadMeter from './LoadMeter.svelte';
	import DeliveryProgress from './DeliveryProgress.svelte';
	import Flag from './Flag.svelte';
	import TripDetails from './TripDetails.svelte';
	import { formatDay, formatPeso, pillCls, statusBadge, statusLabel } from '../dispatch-utils.ts';

	let {
		trip,
		open,
		cols,
		ontoggle,
		onedit,
		onrelease,
		releasing = false
	}: {
		trip: TrackedDispatch;
		open: boolean;
		/** Total column count, used for the expanded row's colspan. */
		cols: number;
		ontoggle: (id: string) => void;
		onedit: (trip: TrackedDispatch) => void;
		onrelease: (trip: TrackedDispatch) => void;
		/** True while the release action for THIS trip is in-flight. Optional. */
		releasing?: boolean;
	} = $props();

	/**
	 * Case-insensitive on purpose.
	 * DB enum is lowercase ('delivered'); the service may map it to
	 * title-case ('Delivered'). This check works for both, so a refactor
	 * on either side can't silently hide the button.
	 */
	let isDelivered = $derived(trip.status.toLowerCase() === 'delivered');
</script>

<Table.Row
	class="group cursor-pointer transition-colors hover:bg-stone-50 {open ? 'bg-stone-50' : ''}"
	onclick={() => ontoggle(trip.id)}
>
	<Table.Cell class="w-10 pr-0">
		<button
			type="button"
			class="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
			aria-expanded={open}
			aria-controls="trip-{trip.id}"
			aria-label="{open ? 'Hide' : 'Show'} details for {trip.plateNumber}"
			onclick={(e) => {
				e.stopPropagation();
				ontoggle(trip.id);
			}}
		>
			<ChevronRightIcon
				class="h-4 w-4 transition-transform {open ? 'rotate-90 text-red-700' : ''}"
			/>
		</button>
	</Table.Cell>

	<Table.Cell>
		<div class="font-semibold text-gray-900">{trip.plateNumber}</div>
		<div class="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
			<Badge variant="secondary" class="font-mono">{trip.tripCode}</Badge>
			<span>{trip.items.length} {trip.items.length === 1 ? 'line' : 'lines'}</span>
		</div>
	</Table.Cell>

	<Table.Cell class="hidden md:table-cell">
		<span class="text-sm text-gray-800">{trip.driverName || '—'}</span>
	</Table.Cell>

	<Table.Cell class="hidden text-sm text-gray-600 sm:table-cell">
		{formatDay(trip.dispatchDate)}
	</Table.Cell>

	<Table.Cell>
		<span class="{pillCls} capitalize {statusBadge(trip.status)}">
			<span class="h-1.5 w-1.5 rounded-full bg-current opacity-70"></span>
			{statusLabel(trip.status)}
		</span>
	</Table.Cell>

	<Table.Cell>
		<LoadMeter total={trip.totalBags} capacity={trip.truckCapacity} />
	</Table.Cell>

	<Table.Cell class="hidden lg:table-cell">
		<DeliveryProgress {trip} />
	</Table.Cell>

	<!-- Billing -->
	<Table.Cell class="hidden xl:table-cell">
		{#if trip.amount !== null || trip.saleInvoiceNumber}
			<div class="font-mono text-sm font-bold text-gray-900">{formatPeso(trip.amount)}</div>
			<div class="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
				{#if trip.saleInvoiceNumber}
					<span class="font-mono">{trip.saleInvoiceNumber}</span>
				{/if}
			</div>
		{:else}
			<span class="text-xs text-gray-400">Not invoiced</span>
		{/if}
	</Table.Cell>

	<!-- Remarks & flags -->
	<Table.Cell class="hidden xl:table-cell">
		<div class="flex w-[220px] flex-col gap-1.5">
			<div class="flex flex-wrap gap-1">
				<Flag label="Billing trucker" on={trip.billingTrucker} />
				<Flag label="Feeds labor" on={trip.feedsLabor} />
			</div>
			{#if trip.remarks}
				<p class="line-clamp-2 text-xs text-gray-600" title={trip.remarks}>{trip.remarks}</p>
			{:else}
				<span class="text-xs text-gray-400">No remarks</span>
			{/if}
		</div>
	</Table.Cell>

	<Table.Cell class="text-right">
		<div class="flex justify-end gap-1">
			<Button
				variant="outline"
				size="sm"
				class="h-8 rounded-lg bg-white px-2.5 text-xs font-semibold text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
				aria-label="Edit delivery details for {trip.plateNumber}"
				onclick={(e: MouseEvent) => {
					e.stopPropagation();
					onedit(trip);
				}}
			>
				<PencilLineIcon class="h-3.5 w-3.5" />
			</Button>

			{#if isDelivered}
				<Button
					variant="outline"
					size="sm"
					class="h-8 rounded-lg bg-white px-2.5 text-xs font-semibold text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
					aria-label="Release trip {trip.tripCode} ({trip.plateNumber})"
					disabled={releasing}
					onclick={(e: MouseEvent) => {
						e.stopPropagation();
						if (releasing) return;
						onrelease(trip);
					}}
				>
					{#if releasing}
						<Loader2Icon class="h-3.5 w-3.5 animate-spin" />
					{:else}
						<LayersArrowUp class="h-3.5 w-3.5" />
					{/if}
				</Button>
			{/if}
		</div>
	</Table.Cell>
</Table.Row>

{#if open}
	<Table.Row id="trip-{trip.id}" class="bg-stone-50 hover:bg-stone-50">
		<Table.Cell colspan={cols} class="p-0">
			<TripDetails {trip} {onedit} />
		</Table.Cell>
	</Table.Row>
{/if}
