<script lang="ts">
	import {
		CalendarDaysIcon,
		ClipboardListIcon,
		TruckIcon,
		StickyNoteIcon,
		PencilLineIcon,
		HistoryIcon,
		ReceiptTextIcon,
		ChevronDownIcon
	} from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { OrderSummary } from '#lib/server/services/feedOrders.services.ts';
	import Field from './Field.svelte';
	import type { OrderChange } from '#lib/server/db/schema.ts';
	import type { BillingFields } from './billing';

	type LogEntry = {
		id: string;
		action: string;
		changes: OrderChange[];
		changedBy: string | null;
		createdAt: string;
	};

	type OrderWithBilling = OrderSummary & {
		dateArrival?: string | null;
		supplierDr?: string | null;
		dateDrRecv?: string | null;
		dateFrwrdAcctg?: string | null;
		saleInv?: string | null;
		amount?: number | string | null;
		dueDate?: string | null;
		billing?: Partial<BillingFields> | null;
	};

	let {
		order,
		onedit
	}: {
		order: OrderWithBilling;
		onedit: (order: OrderWithBilling) => void;
	} = $props();

	let history = $state<LogEntry[]>([]);
	let historyLoading = $state(true);
	let historyOpen = $state(false);

	const billingData = $derived.by(() => {
		const nested = order.billing ?? {};
		return {
			dateArrival: nested.dateArrival ?? order.dateArrival ?? null,
			supplierDr: nested.supplierDr ?? order.supplierDr ?? null,
			dateDrRecv: nested.dateDrRecv ?? order.dateDrRecv ?? null,
			dateFrwrdAcctg: nested.dateFrwrdAcctg ?? order.dateFrwrdAcctg ?? null,
			saleInv: nested.saleInv ?? order.saleInv ?? null,
			amount: nested.amount ?? order.amount ?? null,
			dueDate: nested.dueDate ?? order.dueDate ?? null
		};
	});

	function fmtDay(d: string | null): string | null {
		if (!d) return null;
		const [y, m, day] = d.split('-');
		return new Date(Number(y), Number(m) - 1, Number(day)).toLocaleDateString(undefined, {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}

	function fmtAmount(amt: number | string | null): string | null {
		if (amt == null || String(amt).trim() === '') return null;
		const num = Number(amt);
		return Number.isFinite(num)
			? num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
			: String(amt);
	}

	function fmtCreated(d: Date | string): string {
		return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	$effect(() => {
		JSON.stringify(order);
		const id = order.id;
		historyLoading = true;
		fetch(`/api/orders/history/${id}`)
			.then((r) => (r.ok ? r.json() : []))
			.then((rows) => (history = rows))
			.catch(() => (history = []))
			.finally(() => (historyLoading = false));
	});
</script>

<div class="space-y-4 px-4 py-4 sm:pl-14">
	<div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
		<div class="rounded-xl border border-gray-200 bg-white p-4">
			<div class="mb-1 flex items-center gap-2">
				<ClipboardListIcon class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">Order</h4>
			</div>
			<dl class="divide-y divide-gray-100">
				<Field label="Order #" value={order.orderNumber} mono />
				<Field label="Supplier" value={order.supplierName} />
				<Field label="Product" value={order.productLabel} />
				<Field label="Quantity" value={order.qty.toLocaleString()} mono />
				<Field label="Placed" value={fmtCreated(order.createdAt)} />
			</dl>
		</div>

		<div class="rounded-xl border border-gray-200 bg-white p-4">
			<div class="mb-1 flex items-center gap-2">
				<CalendarDaysIcon class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">Schedule</h4>
			</div>
			<dl class="divide-y divide-gray-100">
				<Field label="Pull out date" value={fmtDay(order.pullOutDate)} />
				<Field label="F. Sched date" value={fmtDay(order.fSchedDate)} />
				<Field label="Billing trucker" value={order.billingTrucker ? 'Yes' : null} />
				<Field label="Feeds labor" value={order.feedsLabor ? 'Yes' : null} />
			</dl>
		</div>

		<div class="flex flex-col rounded-xl border border-gray-200 bg-white p-4">
			<div class="mb-1 flex items-center gap-2">
				<TruckIcon class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">Truck & remarks</h4>
			</div>
			<dl class="divide-y divide-gray-100">
				<Field label="Trucker" value={order.trucker || null} />
				<Field label="Truck (plate / unit)" value={order.truckPlate || null} mono />
				<Field label="Driver" value={order.driver || null} />
			</dl>
			{#if order.remarks}
				<p class="mt-2 flex gap-2 rounded-lg bg-amber-50/70 p-2.5 text-xs text-amber-900">
					<StickyNoteIcon class="mt-0.5 h-3.5 w-3.5 shrink-0" />
					<span class="whitespace-pre-wrap">{order.remarks}</span>
				</p>
			{/if}
		</div>

		<div class="rounded-xl border border-gray-200 bg-white p-4 lg:col-span-3">
			<div class="mb-1 flex items-center gap-2">
				<ReceiptTextIcon class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">Billing</h4>
			</div>
			<dl class="grid grid-cols-1 gap-x-6 divide-y divide-gray-100 sm:grid-cols-2 lg:grid-cols-3">
				<Field label="Date Arrival" value={fmtDay(billingData.dateArrival)} />
				<Field label="Supplier DR#" value={billingData.supplierDr} mono />
				<Field label="DATE DR recv." value={fmtDay(billingData.dateDrRecv)} />
				<Field label="DATE FRWRD ACCTG" value={fmtDay(billingData.dateFrwrdAcctg)} />
				<Field label="Sale Inv. #" value={billingData.saleInv} mono />
				<Field label="AMOUNT" value={fmtAmount(billingData.amount)} mono />
				<Field label="DUE DATE" value={fmtDay(billingData.dueDate)} />
			</dl>
		</div>
	</div>

	<div class="rounded-xl border border-gray-200 bg-white p-4">
		<button
			type="button"
			aria-expanded={historyOpen}
			onclick={() => (historyOpen = !historyOpen)}
			class="flex w-full items-center justify-between text-left"
		>
			<div class="flex items-center gap-2">
				<HistoryIcon class="h-4 w-4 text-red-700" />
				<h4 class="text-sm font-semibold text-gray-900">History</h4>
				{#if !historyLoading}
					<span class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
						{history.length}
					</span>
				{/if}
			</div>
			<ChevronDownIcon
				class="h-4 w-4 text-gray-500 transition-transform duration-150 {historyOpen
					? 'rotate-180'
					: ''}"
			/>
		</button>

		{#if historyOpen}
			<div class="mt-3 border-t border-gray-100 pt-3">
				{#if historyLoading}
					<p class="text-xs text-gray-400">Loading…</p>
				{:else if history.length === 0}
					<p class="text-xs text-gray-400">No history recorded.</p>
				{:else}
					<ol class="space-y-3">
						{#each history as h (h.id)}
							<li class="border-l-2 border-stone-200 pl-3">
								<p class="text-xs text-gray-500">
									<span class="font-semibold text-gray-800">
										{h.action === 'created' ? 'Order placed' : 'Edited'}
									</span>
									· {new Date(h.createdAt).toLocaleString(undefined, {
										dateStyle: 'medium',
										timeStyle: 'short'
									})}
									{#if h.changedBy}· by {h.changedBy}{/if}
								</p>
								{#each h.changes as c (c.field)}
									<p class="mt-0.5 text-xs text-gray-700">
										{c.label}:
										<span class="text-gray-400 line-through">{c.from || '—'}</span>
										→ <span class="font-medium">{c.to || '—'}</span>
									</p>
								{/each}
							</li>
						{/each}
					</ol>
				{/if}
			</div>
		{/if}
	</div>

	<div class="flex justify-end">
		<Button
			variant="outline"
			size="sm"
			class="h-8 rounded-lg bg-white text-xs font-semibold text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
			onclick={() => onedit(order)}
		>
			<PencilLineIcon class="mr-1.5 h-3.5 w-3.5" />
			Edit order
		</Button>
	</div>
</div>
