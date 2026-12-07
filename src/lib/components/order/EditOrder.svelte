<script lang="ts">
	import { enhance } from '$app/forms';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as Select from '#lib/components/ui/select/index.js';
	import * as Collapsible from '#lib/components/ui/collapsible/index.ts';
	import { ChevronDownIcon, PencilIcon, ReceiptTextIcon } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import type { OrderSummary } from '#lib/server/services/feedOrders.services.ts';
	import { blankBilling, normalizeBilling, type BillingFields } from './billing.ts';

	export type SupplierProduct = {
		id: string;
		supplierId?: string;
		feedType: string;
		stage: string;
		name: string;
		sku?: string;
		active?: number;
	};
	export type Supplier = {
		id: string;
		name: string;
		code?: string;
		status?: string;
		products: SupplierProduct[];
	};
	export type TruckerOption = { id: string; name: string };
	export type TruckOption = {
		id: string;
		plateNumber: string;
		trucker: string;
		status: 'Active' | 'Maintenance' | 'Inactive';
		driverName: string | null;
	};

	type OrderWithBilling = OrderSummary & {
		productId?: string | null;
		dateArrival?: string | null;
		supplierDr?: string | null;
		dateDrRecv?: string | null;
		dateFrwrdAcctg?: string | null;
		saleInv?: string | null;
		amount?: number | string | null;
		dueDate?: string | null;
		billing?: Partial<BillingFields> | null;
	};

	type EditOrderState = {
		supplier: string; // supplier NAME (Select value)
		product: string; // product ID (Select value)
		qty: number | null;
		pullOut: string;
		fSched: string;
		remarks: string;
		trucker: string; // trucker NAME (Select value)
		billingTrucker: boolean;
		feedsLabor: boolean;
		truck: string; // plate number (Select value)
		driver: string; // driver name (Input, auto-filled from truck)
		billing: BillingFields;
	};

	let {
		open = $bindable(false),
		order = null,
		orders = [],
		suppliers = [],
		truckers = [],
		trucks = [],
		ondone
	}: {
		open?: boolean;
		/** Single-edit mode. */
		order?: OrderWithBilling | null;
		/** Bulk-edit mode: a non-empty array switches the dialog to bulk. */
		orders?: OrderWithBilling[];
		suppliers?: Supplier[];
		truckers?: TruckerOption[];
		trucks?: TruckOption[];
		/** Called after a fully successful bulk save (e.g. to clear the selection). */
		ondone?: () => void;
	} = $props();

	const bulk = $derived(orders.length > 0);

	function blankState(): EditOrderState {
		return {
			supplier: '',
			product: '',
			qty: null,
			pullOut: '',
			fSched: '',
			remarks: '',
			trucker: '',
			billingTrucker: false,
			feedsLabor: false,
			truck: '',
			driver: '',
			billing: blankBilling()
		};
	}

	// ---- Bulk "Change" toggles --------------------------------------------
	// 'supplier' covers supplier + product; 'delivery' covers trucker + truck + driver
	// because those fields depend on each other.
	const BILLING_KEYS = [
		'dateArrival',
		'supplierDr',
		'dateDrRecv',
		'dateFrwrdAcctg',
		'saleInv',
		'amount',
		'dueDate'
	] as const;
	const APPLY_KEYS = [
		'supplier',
		'qty',
		'pullOut',
		'fSched',
		'delivery',
		'billingTrucker',
		'feedsLabor',
		'remarks',
		...BILLING_KEYS
	] as const;
	type ApplyKey = (typeof APPLY_KEYS)[number];

	const blankApply = () =>
		Object.fromEntries(APPLY_KEYS.map((k) => [k, false])) as Record<ApplyKey, boolean>;

	let f = $state<EditOrderState>(blankState());
	let apply = $state<Record<ApplyKey, boolean>>(blankApply());
	let billingOpen = $state(false);
	let saving = $state(false);
	let submitError = $state('');
	let showErrors = $state(false);

	const locked = (k: ApplyKey) => bulk && !apply[k];
	const anyApply = $derived(Object.values(apply).some(Boolean));
	const fs = (k: ApplyKey) => `m-0 min-w-0 border-0 p-0 ${locked(k) ? 'opacity-50' : ''}`;

	const rowProducts = $derived(productsFor(f.supplier));
	const rowTrucks = $derived(trucksFor(f.trucker));

	const filledBillingCount = $derived(
		[
			f.billing.dateArrival,
			f.billing.supplierDr.trim(),
			f.billing.dateDrRecv,
			f.billing.dateFrwrdAcctg,
			f.billing.saleInv.trim(),
			f.billing.amount != null && String(f.billing.amount).trim() !== ''
				? String(f.billing.amount)
				: '',
			f.billing.dueDate
		].filter(Boolean).length
	);

	function productLabel(p: SupplierProduct): string {
		return p.name?.trim() || [p.feedType, p.stage].filter(Boolean).join(' · ');
	}

	function resolveProductId(currentOrder: OrderWithBilling): string {
		const sup = suppliers.find((s) => s.name === currentOrder.supplierName);
		if (!sup) return currentOrder.productId ?? '';
		if (currentOrder.productId && sup.products.some((p) => p.id === currentOrder.productId)) {
			return currentOrder.productId;
		}
		const matched = sup.products.find((p) => productLabel(p) === currentOrder.productLabel);
		return matched?.id ?? currentOrder.productId ?? '';
	}

	function extractBilling(currentOrder: OrderWithBilling): BillingFields {
		const nested = currentOrder.billing ?? {};
		const rawAmount = nested.amount ?? currentOrder.amount;
		const parsedAmount =
			rawAmount != null && String(rawAmount).trim() !== '' && Number.isFinite(Number(rawAmount))
				? Number(rawAmount)
				: null;

		return {
			dateArrival: nested.dateArrival ?? currentOrder.dateArrival ?? '',
			supplierDr: nested.supplierDr ?? currentOrder.supplierDr ?? '',
			dateDrRecv: nested.dateDrRecv ?? currentOrder.dateDrRecv ?? '',
			dateFrwrdAcctg: nested.dateFrwrdAcctg ?? currentOrder.dateFrwrdAcctg ?? '',
			saleInv: nested.saleInv ?? currentOrder.saleInv ?? '',
			amount: parsedAmount,
			dueDate: nested.dueDate ?? currentOrder.dueDate ?? ''
		};
	}

	function stateFromOrder(o: OrderWithBilling): EditOrderState {
		return {
			supplier: o.supplierName ?? '',
			product: resolveProductId(o),
			qty: o.qty ?? null,
			pullOut: o.pullOutDate ?? '',
			fSched: o.fSchedDate ?? '',
			remarks: o.remarks ?? '',
			trucker: o.trucker ?? '',
			billingTrucker: Boolean(o.billingTrucker),
			feedsLabor: Boolean(o.feedsLabor),
			truck: o.truckPlate ?? '',
			driver: o.driver ?? '',
			billing: extractBilling(o)
		};
	}

	$effect(() => {
		if (!open) return;
		if (bulk) {
			f = blankState();
			apply = blankApply();
			billingOpen = false;
		} else if (order) {
			const s = stateFromOrder(order);
			f = s;
			billingOpen = Object.values(s.billing).some((v) => v !== '' && v !== null);
		} else {
			return;
		}
		saving = false;
		submitError = '';
		showErrors = false;
	});

	// ---- Suppliers & products --------------------------------------------
	const supplierNames = $derived(
		[...new Set(suppliers.map((s) => s.name).filter((n): n is string => !!n?.trim()))].sort(
			(a, b) => a.localeCompare(b)
		)
	);

	function productsFor(supplierName: string): { id: string; label: string }[] {
		const sup = suppliers.find((s) => s.name === supplierName);
		if (!sup) return [];
		const seen = new Set<string>();
		const out: { id: string; label: string }[] = [];
		for (const p of sup.products) {
			if (p.active === 0 || seen.has(p.id)) continue;
			seen.add(p.id);
			out.push({ id: p.id, label: productLabel(p) });
		}
		return out.sort((a, b) => a.label.localeCompare(b.label));
	}

	function productLabelFor(
		supplierName: string,
		productId: string,
		fallback: string = order?.productLabel ?? ''
	): string {
		if (!productId) return '';
		const sup = suppliers.find((s) => s.name === supplierName);
		const p = sup?.products.find((x) => x.id === productId);
		return p ? productLabel(p) : fallback;
	}

	// ---- Truckers & trucks -----------------------------------------------
	const truckerNames = $derived(
		[
			...new Set([
				...truckers.map((t) => t.name),
				...trucks.map((t) => t.trucker).filter((x): x is string => !!x),
				f.trucker
			])
		]
			.filter(Boolean)
			.sort((a, b) => a.localeCompare(b))
	);

	function trucksFor(truckerName: string): TruckOption[] {
		if (!truckerName) return [];
		const active = trucks.filter((t) => t.trucker === truckerName && t.status === 'Active');
		if (f.truck && !active.some((t) => t.plateNumber === f.truck)) {
			const existing = trucks.find((t) => t.plateNumber === f.truck);
			if (existing) {
				return [...active, existing].sort((a, b) => a.plateNumber.localeCompare(b.plateNumber));
			}
		}
		return active.sort((a, b) => a.plateNumber.localeCompare(b.plateNumber));
	}

	// ---- Validation (bulk only validates fields that are being changed) ----
	const need = (k: ApplyKey) => !bulk || apply[k];
	const errors = $derived({
		supplier: need('supplier') && !f.supplier.trim() ? 'Required' : '',
		product: need('supplier') && !f.product.trim() ? 'Required' : '',
		qty:
			need('qty') && (f.qty == null || !Number.isFinite(f.qty) || f.qty <= 0)
				? 'Enter a quantity above 0'
				: ''
	});
	const valid = $derived(!errors.supplier && !errors.product && !errors.qty);

	// ---- Payloads --------------------------------------------------------
	function buildPayload(s: EditOrderState, fallbackLabel = '') {
		const sup = suppliers.find((x) => x.name === s.supplier);
		const billing = normalizeBilling(s.billing);
		return {
			supplierId: sup?.id ?? null,
			productId: s.product || null,
			supplier: s.supplier.trim(),
			product: productLabelFor(s.supplier, s.product, fallbackLabel),
			qty: Number(s.qty),
			pullOut: s.pullOut || null,
			fSched: s.fSched || null,
			remarks: s.remarks.trim() || null,
			trucker: s.trucker.trim() || null,
			billingTrucker: s.billingTrucker,
			feedsLabor: s.feedsLabor,
			truck: s.truck.trim() || null,
			driver: s.driver.trim() || null,
			billing,
			...billing
		};
	}

	// Current values of an order, overridden only by the fields ticked "Change".
	function mergeBulk(o: OrderWithBilling): EditOrderState {
		const s = stateFromOrder(o);
		if (apply.supplier) {
			s.supplier = f.supplier;
			s.product = f.product;
		}
		if (apply.qty) s.qty = f.qty;
		if (apply.pullOut) s.pullOut = f.pullOut;
		if (apply.fSched) s.fSched = f.fSched;
		if (apply.remarks) s.remarks = f.remarks;
		if (apply.delivery) {
			s.trucker = f.trucker;
			s.truck = f.truck;
			s.driver = f.driver;
		}
		if (apply.billingTrucker) s.billingTrucker = f.billingTrucker;
		if (apply.feedsLabor) s.feedsLabor = f.feedsLabor;
		for (const k of BILLING_KEYS) {
			if (apply[k]) (s.billing as Record<string, unknown>)[k] = f.billing[k];
		}
		return s;
	}

	const payload = $derived(buildPayload(f, order?.productLabel ?? ''));
	const bulkRows = $derived(
		bulk
			? orders.map((o) => ({ id: o.id, row: buildPayload(mergeBulk(o), o.productLabel ?? '') }))
			: []
	);

	const label = 'mb-1 block text-[11px] font-semibold text-gray-500';
	const field = 'h-9 w-full bg-white text-sm';
	const errText = 'mt-1 text-[11px] text-red-600';

	$effect(() => {
		if (submitError) toast.error(submitError);
	});
</script>

{#snippet applyBox(key: ApplyKey)}
	<label class="flex cursor-pointer items-center gap-1 text-[10px] font-medium text-gray-400">
		<input type="checkbox" bind:checked={apply[key]} class="h-3 w-3 accent-red-700" />
		Change
	</label>
{/snippet}

{#snippet head(text: string, forId: string, key: ApplyKey)}
	<div class="mb-1 flex items-center justify-between gap-2">
		<label class="block text-[11px] font-semibold text-gray-500" for={forId}>{text}</label>
		{#if bulk}{@render applyBox(key)}{/if}
	</div>
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content
		class="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
	>
		<Dialog.Header class="shrink-0 border-b border-gray-100 px-5 py-5">
			<Dialog.Title class="flex items-center gap-2 text-base font-semibold text-gray-900">
				<PencilIcon class="h-4 w-4 text-red-700" />
				{bulk ? `Edit ${orders.length} orders` : 'Edit order'}
				{#if !bulk}
					<span class="font-mono text-xs font-normal text-gray-500">{order?.orderNumber}</span>
				{/if}
			</Dialog.Title>
			<Dialog.Description class="text-xs text-gray-500">
				{bulk
					? 'Tick “Change” on each field to apply to all selected orders. Everything else stays as is.'
					: 'Update the supplier, product, quantity, delivery, or billing details.'}
			</Dialog.Description>
		</Dialog.Header>

		<form
			method="POST"
			action={bulk ? '?/bulkUpdateOrders' : '?/updateOrder'}
			class="flex min-h-0 min-w-0 flex-1 flex-col"
			use:enhance={({ cancel }) => {
				if (bulk && !anyApply) {
					toast.error('Tick “Change” on at least one field.');
					cancel();
					return;
				}
				if (!valid || saving) {
					showErrors = true;
					cancel();
					return;
				}
				saving = true;
				submitError = '';
				return async ({ result, update }) => {
					saving = false;
					if (result.type === 'success' || result.type === 'redirect') {
						open = false;
						if (bulk) {
							const d =
								result.type === 'success'
									? (result.data as { updated?: number; failed?: unknown[] })
									: undefined;
							const failedCount = d?.failed?.length ?? 0;
							if (failedCount) {
								toast.warning(`${d?.updated ?? 0} updated, ${failedCount} failed.`);
							} else {
								toast.success(`${orders.length} orders updated.`);
								ondone?.();
							}
						} else {
							toast.success('Order updated.');
						}
						await update();
					} else if (result.type === 'failure') {
						submitError = (result.data?.message as string) ?? 'Could not update. Please try again.';
					} else {
						submitError = 'Something went wrong. Please try again.';
					}
				};
			}}
		>
			{#if bulk}
				<input type="hidden" name="rows" value={JSON.stringify(bulkRows)} />
			{:else}
				<input type="hidden" name="id" value={order?.id ?? ''} />
				<input type="hidden" name="row" value={JSON.stringify(payload)} />
			{/if}

			<div class="min-h-0 flex-1 space-y-2 overflow-y-auto bg-stone-50 px-4 py-3">
				<div class="overflow-hidden rounded-lg border border-gray-200 bg-white">
					<div
						class="flex items-center justify-between border-b border-gray-100 bg-stone-50/60 px-3 py-1.5"
					>
						<span class="text-[11px] font-semibold text-gray-400">
							{bulk
								? 'Bulk edit'
								: order?.orderNumber
									? `Order ${order.orderNumber}`
									: 'Order details'}
						</span>
					</div>

					<div class="space-y-2 p-3">
						<!-- dates -->
						<div class="grid gap-2 sm:grid-cols-2">
							<div>
								{@render head('Pull out date', 'e-pullout', 'pullOut')}
								<fieldset class={fs('pullOut')} disabled={locked('pullOut')}>
									<Input id="e-pullout" type="date" bind:value={f.pullOut} class={field} />
								</fieldset>
							</div>
							<div>
								{@render head('F. Sched date', 'e-fsched', 'fSched')}
								<fieldset class={fs('fSched')} disabled={locked('fSched')}>
									<Input id="e-fsched" type="date" bind:value={f.fSched} class={field} />
								</fieldset>
							</div>
						</div>

						<!-- essentials: supplier / product / qty -->
						<div class="flex flex-row gap-4">
							<div class="min-w-0 flex-1">
								{@render head('Supplier', 'e-supplier', 'supplier')}
								<fieldset class={fs('supplier')} disabled={locked('supplier')}>
									<Select.Root
										type="single"
										bind:value={f.supplier}
										onValueChange={() => {
											f.product = '';
										}}
									>
										<Select.Trigger
											id="e-supplier"
											class="h-9 w-full bg-white text-sm {showErrors && errors.supplier
												? 'border-red-400'
												: ''}"
											aria-invalid={showErrors && !!errors.supplier}
										>
											<Select.Value placeholder="Choose supplier" />
										</Select.Trigger>
										<Select.Content>
											{#each supplierNames as s, si (`sup-${si}-${s}`)}
												<Select.Item value={s}>{s}</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
								</fieldset>
								{#if showErrors && errors.supplier}<p class={errText}>{errors.supplier}</p>{/if}
							</div>

							<div class="min-w-0 flex-1">
								<label class={label} for="e-product">Product</label>
								<fieldset class={fs('supplier')} disabled={locked('supplier')}>
									<Select.Root
										type="single"
										bind:value={f.product}
										disabled={!f.supplier || rowProducts.length === 0}
									>
										<Select.Trigger
											id="e-product"
											class="h-9 w-full bg-white text-sm {showErrors && errors.product
												? 'border-red-400'
												: ''}"
											aria-invalid={showErrors && !!errors.product}
										>
											<Select.Value
												placeholder={f.supplier
													? rowProducts.length
														? 'Choose product'
														: 'No products for this supplier'
													: 'Pick supplier first'}
											>
												{productLabelFor(f.supplier, f.product)}
											</Select.Value>
										</Select.Trigger>
										<Select.Content>
											{#each rowProducts as p (p.id)}
												<Select.Item value={p.id}>{p.label}</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
								</fieldset>
								{#if showErrors && errors.product}<p class={errText}>{errors.product}</p>{/if}
							</div>

							<div class="w-24 shrink-0">
								{@render head('Quantity', 'e-qty', 'qty')}
								<fieldset class={fs('qty')} disabled={locked('qty')}>
									<Input
										id="e-qty"
										type="number"
										min="0"
										step="any"
										inputmode="decimal"
										bind:value={f.qty}
										placeholder="0"
										aria-invalid={showErrors && !!errors.qty}
										class="{field} text-right {showErrors && errors.qty ? 'border-red-400' : ''}"
									/>
								</fieldset>
								{#if showErrors && errors.qty}<p class={errText}>{errors.qty}</p>{/if}
							</div>
						</div>

						<!-- delivery: trucker / truck / driver -->
						<div class="grid gap-2 sm:grid-cols-3">
							<div>
								{@render head('Trucker', 'e-trucker', 'delivery')}
								<fieldset class={fs('delivery')} disabled={locked('delivery')}>
									<Select.Root
										type="single"
										bind:value={f.trucker}
										onValueChange={() => {
											f.truck = '';
											f.driver = '';
										}}
									>
										<Select.Trigger id="e-trucker" class="h-9 w-full bg-white text-sm">
											<Select.Value placeholder="Choose trucker" />
										</Select.Trigger>
										<Select.Content>
											{#each truckerNames as name (name)}
												<Select.Item value={name}>{name}</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
								</fieldset>
							</div>

							<div>
								<label class={label} for="e-truck">Truck (plate / unit)</label>
								<fieldset class={fs('delivery')} disabled={locked('delivery')}>
									<Select.Root
										type="single"
										bind:value={f.truck}
										disabled={!f.trucker || rowTrucks.length === 0}
										onValueChange={(v) => {
											const t = trucks.find((x) => x.plateNumber === v);
											f.driver = t?.driverName ?? '';
										}}
									>
										<Select.Trigger id="e-truck" class="h-9 w-full bg-white font-mono text-sm">
											<Select.Value
												placeholder={f.trucker
													? rowTrucks.length
														? 'Choose truck'
														: 'No active trucks'
													: 'Pick trucker first'}
											/>
										</Select.Trigger>
										<Select.Content>
											{#each rowTrucks as t (t.id)}
												<Select.Item value={t.plateNumber}>{t.plateNumber}</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
								</fieldset>
							</div>

							<div>
								<label class={label} for="e-driver">Driver</label>
								<fieldset class={fs('delivery')} disabled={locked('delivery')}>
									<Input id="e-driver" bind:value={f.driver} maxlength={120} class={field} />
								</fieldset>
							</div>
						</div>

						<!-- flags -->
						<div class="flex flex-wrap items-start gap-x-4 gap-y-1.5">
							<div>
								{#if bulk}
									<div class="mb-1 flex justify-end">{@render applyBox('billingTrucker')}</div>
								{/if}
								<fieldset class={fs('billingTrucker')} disabled={locked('billingTrucker')}>
									<label
										class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors {f.billingTrucker
											? 'border-red-200 bg-red-50/60'
											: 'border-gray-200 hover:bg-stone-50'}"
									>
										<input
											type="checkbox"
											name="billingTrucker"
											bind:checked={f.billingTrucker}
											class="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-red-700"
										/>
										<span>
											<span class="block text-sm font-semibold text-gray-900">Billing trucker</span>
											<span class="block text-xs text-gray-500">
												Trucker has been billed for this trip.
											</span>
										</span>
									</label>
								</fieldset>
							</div>

							<div>
								{#if bulk}
									<div class="mb-1 flex justify-end">{@render applyBox('feedsLabor')}</div>
								{/if}
								<fieldset class={fs('feedsLabor')} disabled={locked('feedsLabor')}>
									<label
										class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors {f.feedsLabor
											? 'border-red-200 bg-red-50/60'
											: 'border-gray-200 hover:bg-stone-50'}"
									>
										<input
											type="checkbox"
											name="feedsLabor"
											bind:checked={f.feedsLabor}
											class="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-red-700"
										/>
										<span>
											<span class="block text-sm font-semibold text-gray-900">Feeds labor</span>
											<span class="block text-xs text-gray-500">Feeds labor has been settled.</span>
										</span>
									</label>
								</fieldset>
							</div>
						</div>

						<!-- billing -->
						<Collapsible.Root
							bind:open={billingOpen}
							class="mb-4 rounded-lg border border-gray-200 bg-stone-50/70"
						>
							<Collapsible.Trigger
								type="button"
								class="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left transition-colors hover:bg-stone-100/70"
							>
								<span class="flex items-center gap-2 text-xs font-semibold text-gray-800">
									<ReceiptTextIcon class="h-3.5 w-3.5 text-red-700" />
									Billing
									{#if !bulk && filledBillingCount > 0}
										<span
											class="rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700"
										>
											{filledBillingCount}/7
										</span>
									{/if}
								</span>
								<ChevronDownIcon
									class="h-4 w-4 text-gray-400 transition-transform duration-200 {billingOpen
										? 'rotate-180'
										: ''}"
								/>
							</Collapsible.Trigger>

							<Collapsible.Content class="border-t border-gray-200/80 bg-white px-3 py-3">
								<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
									<div>
										{@render head('Date Arrival', 'e-date-arrival', 'dateArrival')}
										<fieldset class={fs('dateArrival')} disabled={locked('dateArrival')}>
											<Input
												id="e-date-arrival"
												type="date"
												bind:value={f.billing.dateArrival}
												class={field}
											/>
										</fieldset>
									</div>

									<div>
										{@render head('Supplier DR#', 'e-supplier-dr', 'supplierDr')}
										<fieldset class={fs('supplierDr')} disabled={locked('supplierDr')}>
											<Input
												id="e-supplier-dr"
												bind:value={f.billing.supplierDr}
												maxlength={80}
												class="{field} font-mono"
											/>
										</fieldset>
									</div>

									<div>
										{@render head('DATE DR recv.', 'e-date-dr-recv', 'dateDrRecv')}
										<fieldset class={fs('dateDrRecv')} disabled={locked('dateDrRecv')}>
											<Input
												id="e-date-dr-recv"
												type="date"
												bind:value={f.billing.dateDrRecv}
												class={field}
											/>
										</fieldset>
									</div>

									<div>
										{@render head('DATE FRWRD ACCTG', 'e-date-frwrd-acctg', 'dateFrwrdAcctg')}
										<fieldset class={fs('dateFrwrdAcctg')} disabled={locked('dateFrwrdAcctg')}>
											<Input
												id="e-date-frwrd-acctg"
												type="date"
												bind:value={f.billing.dateFrwrdAcctg}
												class={field}
											/>
										</fieldset>
									</div>

									<div>
										{@render head('Sale Inv. #', 'e-sale-inv', 'saleInv')}
										<fieldset class={fs('saleInv')} disabled={locked('saleInv')}>
											<Input
												id="e-sale-inv"
												bind:value={f.billing.saleInv}
												maxlength={80}
												class="{field} font-mono"
											/>
										</fieldset>
									</div>

									<div>
										{@render head('AMOUNT', 'e-amount', 'amount')}
										<fieldset class={fs('amount')} disabled={locked('amount')}>
											<Input
												id="e-amount"
												type="number"
												min="0"
												step="0.01"
												inputmode="decimal"
												bind:value={f.billing.amount}
												class="{field} text-right font-mono tabular-nums"
											/>
										</fieldset>
									</div>

									<div class="sm:col-span-2 lg:col-span-1">
										{@render head('DUE DATE', 'e-due-date', 'dueDate')}
										<fieldset class={fs('dueDate')} disabled={locked('dueDate')}>
											<Input
												id="e-due-date"
												type="date"
												bind:value={f.billing.dueDate}
												class={field}
											/>
										</fieldset>
									</div>
								</div>
							</Collapsible.Content>
						</Collapsible.Root>

						<div>
							{@render head('Remarks', 'e-remarks', 'remarks')}
							<fieldset class={fs('remarks')} disabled={locked('remarks')}>
								<Input
									id="e-remarks"
									bind:value={f.remarks}
									maxlength={500}
									placeholder="Optional notes"
									class={field}
								/>
							</fieldset>
						</div>
					</div>
				</div>
			</div>

			<Dialog.Footer
				class="shrink-0 flex-row items-center justify-end gap-2 border-t border-gray-100 p-5"
			>
				<Dialog.Close
					type="button"
					disabled={saving}
					class={buttonVariants({ variant: 'outline' })}
				>
					Cancel
				</Dialog.Close>
				<Button
					type="submit"
					disabled={saving}
					class="bg-red-700 font-semibold text-white hover:bg-red-600 disabled:opacity-50"
				>
					{saving ? 'Saving…' : bulk ? `Update ${orders.length} orders` : 'Save changes'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
