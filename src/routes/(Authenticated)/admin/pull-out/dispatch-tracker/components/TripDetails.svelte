<script lang="ts">
	import {
		CalendarDaysIcon,
		ReceiptIcon,
		UserCheck,
		PhoneIcon,
		StickyNoteIcon
	} from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/server/services/dispatch.service.ts';
	import Field from './Field.svelte';
	import LoadedFeedTable from './LoadedFeedTable.svelte';
	import { formatDay, formatPeso } from '../dispatch-utils.ts';

	let {
		trip,
		onedit
	}: {
		trip: TrackedDispatch;
		onedit: (trip: TrackedDispatch) => void;
	} = $props();
</script>

<div class="space-y-4 px-4 py-4 sm:pl-14">
	<div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
		<!-- Delivery -->
		<div class="rounded-xl border border-gray-200 bg-white p-4">
			<div class="mb-1 flex items-center gap-2">
				<CalendarDaysIcon class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">Delivery</h4>
			</div>
			<dl class="divide-y divide-gray-100">
				<Field label="Date arrival" value={trip.arrivalDate ? formatDay(trip.arrivalDate) : null} />
				<Field label="Supplier DR #" value={trip.supplierDrNumber} mono />
				<Field
					label="Date DR received"
					value={trip.drReceivedDate ? formatDay(trip.drReceivedDate) : null}
				/>
			</dl>
		</div>

		<!-- Billing -->
		<div class="rounded-xl border border-gray-200 bg-white p-4">
			<div class="mb-1 flex items-center gap-2">
				<ReceiptIcon class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">Billing</h4>
			</div>
			<dl class="divide-y divide-gray-100">
				<Field
					label="Forwarded to accounting"
					value={trip.forwardedAccountingDate ? formatDay(trip.forwardedAccountingDate) : null}
				/>
				<Field label="Sale invoice #" value={trip.saleInvoiceNumber} mono />
				<Field label="Amount" value={trip.amount !== null ? formatPeso(trip.amount) : null} mono />
				<Field label="Due date" value={trip.dueDate ? formatDay(trip.dueDate) : null} />
				<Field label="Billing trucker" value={trip.billingTrucker ? 'Yes' : null} />
				<Field label="Feeds labor" value={trip.feedsLabor ? 'Yes' : null} />
			</dl>
		</div>

		<!-- Driver & notes -->
		<div class="flex flex-col rounded-xl border border-gray-200 bg-white p-4">
			<div class="mb-1 flex items-center gap-2">
				<UserCheck class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">Driver & notes</h4>
			</div>
			<dl class="divide-y divide-gray-100">
				<Field label="Driver" value={trip.driverName} />
				<div class="flex items-baseline justify-between gap-3 py-1.5">
					<dt class="flex items-center gap-1 text-xs text-gray-500">
						<PhoneIcon class="h-3 w-3" /> Phone
					</dt>
					<dd class="text-sm font-medium text-gray-900">
						{#if trip.driverPhone}
							<a href="tel:{trip.driverPhone}" class="hover:text-red-700">{trip.driverPhone}</a>
						{:else}
							<span class="font-normal text-gray-400">Not on file</span>
						{/if}
					</dd>
				</div>
			</dl>
			{#if trip.notes}
				<p class="mt-2 flex gap-2 rounded-lg bg-amber-50/70 p-2.5 text-xs text-amber-900">
					<StickyNoteIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
					{trip.notes}
				</p>
			{/if}
			{#if trip.remarks}
				<p class="mt-2 rounded-lg bg-stone-100 p-2.5 text-xs text-gray-700">
					<span class="font-semibold">Remarks:</span>
					{trip.remarks}
				</p>
			{/if}
		</div>
	</div>

	<LoadedFeedTable {trip} {onedit} />
</div>
