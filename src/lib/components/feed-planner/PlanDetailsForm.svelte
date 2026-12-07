<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Textarea } from '../ui/textarea';
	import { toast } from 'svelte-sonner';

	export type PlanDetails = {
		billingTrucker: boolean;
		feedsLabor: boolean;
		dateArrival: string | null;
		supplierDr: string | null;
		dateDrRecv: string | null;
		dateFrwrdAcctg: string | null;
		saleInv: string | null;
		amount: number | null;
		dueDate: string | null;
		remarks: string | null;
	};

	let {
		planId,
		details,
		disabled = false
	}: { planId: string; details: PlanDetails; disabled?: boolean } = $props();

	// svelte-ignore state_referenced_locally
	let billingTrucker = $state(details.billingTrucker);
	// svelte-ignore state_referenced_locally
	let feedsLabor = $state(details.feedsLabor);
	// svelte-ignore state_referenced_locally
	let dateArrival = $state(details.dateArrival ?? '');
	// svelte-ignore state_referenced_locally
	let supplierDr = $state(details.supplierDr ?? '');
	// svelte-ignore state_referenced_locally
	let dateDrRecv = $state(details.dateDrRecv ?? '');
	// svelte-ignore state_referenced_locally
	let dateFrwrdAcctg = $state(details.dateFrwrdAcctg ?? '');

	let remarks = $state(details.remarks ?? '');

	// svelte-ignore state_referenced_locally
	let saleInv = $state(details.saleInv ?? '');
	// svelte-ignore state_referenced_locally
	let amount = $state(details.amount === null ? '' : String(details.amount));
	// svelte-ignore state_referenced_locally
	let dueDate = $state(details.dueDate ?? '');

	let saving = $state(false);
	let feedback = $state<{ ok: boolean; text: string } | null>(null);

	const inputClass = 'h-8 bg-white text-xs';
	const labelClass = 'text-[11px] font-medium text-stone-600';
	const sectionClass = 'text-[11px] font-semibold tracking-wide text-stone-500 uppercase';

	$effect(() => {
		if (feedback?.ok) {
			toast.success(feedback.text);
		}
	});
</script>

<form
	method="POST"
	action="?/saveDetails"
	use:enhance={() => {
		saving = true;
		feedback = null;
		return async ({ result, update }) => {
			if (result.type === 'success') {
				feedback = { ok: true, text: 'Details saved.' };
			} else if (result.type === 'failure') {
				feedback = { ok: false, text: String(result.data?.message ?? 'Could not save.') };
			} else {
				feedback = { ok: false, text: 'Could not save.' };
			}
			await update({ reset: false });
			saving = false;
		};
	}}
	class="mt-3 rounded-md border border-stone-200 bg-stone-50/60"
>
	<input type="hidden" name="planId" value={planId} />
	<input type="hidden" name="billingTrucker" value={billingTrucker ? '1' : ''} />
	<input type="hidden" name="feedsLabor" value={feedsLabor ? '1' : ''} />

	<div class="flex items-center justify-between border-b border-stone-200 px-3 py-2">
		<h4 class="text-xs font-semibold text-stone-800">Additional details</h4>
		{#if disabled}
			<span class="text-[11px] text-muted-foreground">Read only</span>
		{/if}
	</div>

	<div class="space-y-4 px-3 py-3">
		<!-- Billing -->
		<section class="space-y-2">
			<p class={sectionClass}>Billing</p>
			<div class="flex flex-wrap gap-2">
				<label
					for="billing-trucker-{planId}"
					class="flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors {billingTrucker
						? 'border-red-600/40 bg-red-50 text-red-800'
						: 'border-stone-200 bg-white text-stone-700'} {disabled
						? 'opacity-60'
						: 'cursor-pointer hover:border-stone-300'}"
				>
					<Checkbox id="billing-trucker-{planId}" bind:checked={billingTrucker} {disabled} />
					Billing trucker
				</label>
				<label
					for="feeds-labor-{planId}"
					class="flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors {feedsLabor
						? 'border-red-600/40 bg-red-50 text-red-800'
						: 'border-stone-200 bg-white text-stone-700'} {disabled
						? 'opacity-60'
						: 'cursor-pointer hover:border-stone-300'}"
				>
					<Checkbox id="feeds-labor-{planId}" bind:checked={feedsLabor} {disabled} />
					Feeds labor
				</label>
			</div>
		</section>

		<!-- Delivery -->
		<section class="space-y-2">
			<p class={sectionClass}>Delivery</p>
			<div class="grid gap-3 sm:grid-cols-3">
				<div class="space-y-1">
					<Label for="date-arrival-{planId}" class={labelClass}>Date arrival</Label>
					<Input
						id="date-arrival-{planId}"
						name="dateArrival"
						type="date"
						bind:value={dateArrival}
						class={inputClass}
						{disabled}
					/>
				</div>
				<div class="space-y-1">
					<Label for="supplier-dr-{planId}" class={labelClass}>Supplier DR #</Label>
					<Input
						id="supplier-dr-{planId}"
						name="supplierDr"
						type="text"
						maxlength={80}
						bind:value={supplierDr}
						class={inputClass}
						{disabled}
					/>
				</div>
				<div class="space-y-1">
					<Label for="date-dr-recv-{planId}" class={labelClass}>Date DR received</Label>
					<Input
						id="date-dr-recv-{planId}"
						name="dateDrRecv"
						type="date"
						bind:value={dateDrRecv}
						class={inputClass}
						{disabled}
					/>
				</div>
			</div>
		</section>

		<!-- Accounting -->
		<section class="space-y-2">
			<p class={sectionClass}>Accounting</p>
			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				<div class="space-y-1">
					<Label for="date-frwrd-acctg-{planId}" class={labelClass}>Date forwarded</Label>
					<Input
						id="date-frwrd-acctg-{planId}"
						name="dateFrwrdAcctg"
						type="date"
						bind:value={dateFrwrdAcctg}
						class={inputClass}
						{disabled}
					/>
				</div>
				<div class="space-y-1">
					<Label for="sale-inv-{planId}" class={labelClass}>Sale invoice #</Label>
					<Input
						id="sale-inv-{planId}"
						name="saleInv"
						type="text"
						maxlength={80}
						bind:value={saleInv}
						class={inputClass}
						{disabled}
					/>
				</div>
				<div class="space-y-1">
					<Label for="amount-{planId}" class={labelClass}>Amount</Label>
					<div class="relative">
						<span
							class="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-xs text-muted-foreground"
						>
							₱
						</span>
						<Input
							id="amount-{planId}"
							name="amount"
							type="number"
							inputmode="decimal"
							min="0"
							step="0.01"
							placeholder="0.00"
							bind:value={amount}
							class="{inputClass} pl-6 text-right tabular-nums"
							{disabled}
						/>
					</div>
				</div>
				<div class="space-y-1">
					<Label for="due-date-{planId}" class={labelClass}>Due date</Label>
					<Input
						id="due-date-{planId}"
						name="dueDate"
						type="date"
						bind:value={dueDate}
						class={inputClass}
						{disabled}
					/>
				</div>
			</div>
		</section>

		<section class="space-y-2">
			<p class={sectionClass}>Remarks</p>
			<Textarea bind:value={remarks} name="remarks" placeholder="Type your remarks here." />
		</section>
	</div>

	{#if !disabled}
		<div
			class="flex items-center justify-end gap-3 border-t border-stone-200 bg-white/60 px-3 py-2"
		>
			<Button
				type="submit"
				size="sm"
				class="h-7 bg-red-600 px-4 text-xs text-white hover:bg-red-700"
				disabled={saving}
			>
				{saving ? 'Saving…' : 'Save details'}
			</Button>
		</div>
	{/if}
</form>
