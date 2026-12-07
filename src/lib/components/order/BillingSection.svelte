<script lang="ts">
	import * as Collapsible from '#lib/components/ui/collapsible/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { ChevronDownIcon, ReceiptTextIcon } from '@lucide/svelte';
	import { blankBilling, type BillingFields } from './billing.ts';

	let {
		idPrefix = 'billing',
		open = $bindable(false),
		billing = $bindable<BillingFields>(blankBilling())
	}: {
		idPrefix?: string;
		open?: boolean;
		billing?: BillingFields;
	} = $props();

	const filledCount = $derived(
		[
			billing.dateArrival,
			billing.supplierDr.trim(),
			billing.dateDrRecv,
			billing.dateFrwrdAcctg,
			billing.saleInv.trim(),
			billing.amount != null && String(billing.amount).trim() !== '' ? String(billing.amount) : '',
			billing.dueDate
		].filter(Boolean).length
	);

	const label = 'mb-1 block text-[11px] font-semibold text-gray-500';
	const field = 'h-9 w-full bg-white text-sm';
</script>

<Collapsible.Root bind:open class="rounded-lg border border-gray-200 bg-stone-50/70">
	<Collapsible.Trigger
		type="button"
		class="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left transition-colors hover:bg-stone-100/70"
	>
		<span class="flex items-center gap-2 text-xs font-semibold text-gray-800">
			<ReceiptTextIcon class="h-3.5 w-3.5 text-red-700" />
			Billing
			{#if filledCount > 0}
				<span class="rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
					{filledCount}/7
				</span>
			{/if}
		</span>
		<ChevronDownIcon
			class="h-4 w-4 text-gray-400 transition-transform duration-200 {open ? 'rotate-180' : ''}"
		/>
	</Collapsible.Trigger>

	<Collapsible.Content class="border-t border-gray-200/80 bg-white px-3 py-3">
		<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
			<div>
				<label class={label} for="{idPrefix}-date-arrival">Date Arrival</label>
				<Input
					id="{idPrefix}-date-arrival"
					type="date"
					bind:value={billing.dateArrival}
					class={field}
				/>
			</div>

			<div>
				<label class={label} for="{idPrefix}-supplier-dr">Supplier DR#</label>
				<Input
					id="{idPrefix}-supplier-dr"
					bind:value={billing.supplierDr}
					maxlength={80}
					class="{field} font-mono"
				/>
			</div>

			<div>
				<label class={label} for="{idPrefix}-date-dr-recv">DATE DR recv.</label>
				<Input
					id="{idPrefix}-date-dr-recv"
					type="date"
					bind:value={billing.dateDrRecv}
					class={field}
				/>
			</div>

			<div>
				<label class={label} for="{idPrefix}-date-frwrd-acctg">DATE FRWRD ACCTG</label>
				<Input
					id="{idPrefix}-date-frwrd-acctg"
					type="date"
					bind:value={billing.dateFrwrdAcctg}
					class={field}
				/>
			</div>

			<div>
				<label class={label} for="{idPrefix}-sale-inv">Sale Inv. #</label>
				<Input
					id="{idPrefix}-sale-inv"
					bind:value={billing.saleInv}
					maxlength={80}
					class="{field} font-mono"
				/>
			</div>

			<div>
				<label class={label} for="{idPrefix}-amount">AMOUNT</label>
				<Input
					id="{idPrefix}-amount"
					type="number"
					min="0"
					step="0.01"
					inputmode="decimal"
					bind:value={billing.amount}
					class="{field} text-right font-mono tabular-nums"
				/>
			</div>

			<div class="sm:col-span-2 lg:col-span-1">
				<label class={label} for="{idPrefix}-due-date">DUE DATE</label>
				<Input id="{idPrefix}-due-date" type="date" bind:value={billing.dueDate} class={field} />
			</div>
		</div>
	</Collapsible.Content>
</Collapsible.Root>
