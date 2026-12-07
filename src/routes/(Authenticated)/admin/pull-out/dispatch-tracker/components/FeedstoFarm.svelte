<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import {
		TruckIcon,
		ReceiptIcon,
		MessageSquareTextIcon,
		PackageIcon,
		Loader2Icon,
		AlertTriangleIcon
	} from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/server/services/dispatch.service.ts';
	import { toast } from 'svelte-sonner';
	import LoadedFeedTable from './LoadedFeedTable.svelte';

	let {
		open = $bindable(false),
		trip = null,
		action = '?/release'
	}: {
		open?: boolean;
		trip?: TrackedDispatch | null;
		/** Form action path. Defaults to a named action on the current page. */
		action?: string;
	} = $props();

	let arrivalDate = $state('');
	let supplierDrNumber = $state('');
	let drReceivedDate = $state('');
	let forwardedAccountingDate = $state('');
	let saleInvoiceNumber = $state('');
	let amount = $state('');
	let dueDate = $state('');
	let billingTrucker = $state(false);
	let feedsLabor = $state(false);
	let remarks = $state('');

	let submitting = $state(false);
	let submitError = $state('');

	// Prefill whenever the dialog opens for a trip.
	$effect(() => {
		if (!open || !trip) return;
		arrivalDate = toDateInput(trip.arrivalDate);
		supplierDrNumber = trip.supplierDrNumber ?? '';
		drReceivedDate = toDateInput(trip.drReceivedDate);
		forwardedAccountingDate = toDateInput(trip.forwardedAccountingDate);
		saleInvoiceNumber = trip.saleInvoiceNumber ?? '';
		amount = trip.amount === null ? '' : String(trip.amount);
		dueDate = toDateInput(trip.dueDate);
		billingTrucker = trip.billingTrucker;
		feedsLabor = trip.feedsLabor;
		remarks = trip.remarks ?? '';
		submitError = '';
		submitting = false;
	});

	const amountInvalid = $derived(amount !== '' && !(Number(amount) >= 0));
	const canSave = $derived(!!trip && !amountInvalid && !submitting);
	const totalBags = $derived((trip?.items ?? []).reduce((s, i) => s + i.loadedQty, 0));

	const inputCls = 'focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-0';

	/** Accepts 'YYYY-MM-DD', an ISO string, or a Date and returns what <input type="date"> needs. */
	function toDateInput(v: unknown): string {
		if (!v) return '';
		if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : v.toISOString().slice(0, 10);
		return String(v).slice(0, 10);
	}

	/** Progressive-enhance the release form so we can toast + close on success. */
	function handleEnhance() {
		submitting = true;
		submitError = '';
		return async ({ result, update }: any) => {
			try {
				if (result.type === 'success') {
					toast.success(`Trip ${trip?.tripCode ?? ''} released — farm stocks updated.`);
					open = false;
					await invalidateAll();
				} else if (result.type === 'failure') {
					submitError = (result.data as any)?.error ?? 'Failed to release trip.';
					toast.error(submitError);
				} else if (result.type === 'error') {
					submitError = 'Server error while releasing trip.';
					toast.error(submitError);
				}
				await update({ reset: false });
			} finally {
				submitting = false;
			}
		};
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90vh] overflow-y-auto border-t-4 border-t-red-700 sm:max-w-[760px]">
		<Dialog.Header>
			<Dialog.Title class="text-xl font-bold text-gray-900">
				Release trip {trip?.tripCode ?? ''}
			</Dialog.Title>
			<Dialog.Description>
				{trip?.plateNumber ?? ''} · The feeds delivered will automatically be adjusted in the farm stocks.
			</Dialog.Description>
		</Dialog.Header>

		<form method="POST" {action} use:enhance={handleEnhance} class="space-y-5 py-2">
			{#if trip}
				<input type="hidden" name="id" value={trip.id} />
			{/if}

			{#if submitError}
				<div
					class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
				>
					<AlertTriangleIcon class="mt-0.5 h-4 w-4 shrink-0" />
					<span>{submitError}</span>
				</div>
			{/if}

			<!-- Loaded feed (review before release) -->
			{#if trip}
				<section>
					<header class="mb-2 flex items-center gap-2">
						<PackageIcon class="h-4 w-4 text-red-700" />
						<h4 class="text-sm font-semibold text-gray-900">Release feed farm</h4>
						<span class="text-xs text-gray-500">
							— {totalBags.toLocaleString()} bags across
							{trip.items.length}
							farm{trip.items.length === 1 ? '' : 's'}
						</span>
					</header>
					<LoadedFeedTable {trip} />
					<p class="mt-2 text-xs text-gray-500">
						These bags will be added to each farm's stock the moment you release this trip.
					</p>
				</section>
			{/if}

			<Dialog.Footer class="pt-2">
				<Button
					type="button"
					variant="outline"
					class="h-10"
					disabled={submitting}
					onclick={() => (open = false)}
				>
					Cancel
				</Button>
				<Button
					type="submit"
					class="h-10 bg-red-700 text-white hover:bg-red-600"
					disabled={!canSave}
				>
					{#if submitting}
						<Loader2Icon class="mr-2 h-4 w-4 animate-spin" />
						Releasing…
					{:else}
						Release trip
					{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
