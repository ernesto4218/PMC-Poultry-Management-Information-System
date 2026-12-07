<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { ClipboardListIcon, CopyIcon, PlusIcon, Trash2Icon } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import * as Select from '#lib/components/ui/select/index.js';
	import BillingSection from './BillingSection.svelte';
	import { blankBilling, normalizeBilling, type BillingFields } from './billing.ts';

	export type SupplierProduct = {
		id: string;
		supplierId: string;
		feedType: string;
		stage: string;
		name: string;
		sku: string;
		active: number;
		createdAt: string | Date;
		updatedAt: string | Date;
	};
	export type Supplier = {
		id: string;
		name: string;
		code: string;
		status: string;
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

	type OrderRow = {
		id: string;
		supplier: string;
		product: string;
		qty: number | null;
		pullOut: string;
		fSched: string;
		remarks: string;
		trucker: string;
		billingTrucker: boolean;
		feedsLabor: boolean;
		truck: string;
		driver: string;
		billing: BillingFields;
	};

	let {
		open = $bindable(false),
		suppliers = [],
		truckers = [],
		trucks = []
	}: {
		open?: boolean;
		suppliers?: Supplier[];
		truckers?: TruckerOption[];
		trucks?: TruckOption[];
	} = $props();

	let seq = 0;
	function blankRow(init: Partial<Omit<OrderRow, 'id'>> = {}): OrderRow {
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
			billing: blankBilling(),
			...init,
			id: `order-${seq++}`
		};
	}

	let rows = $state<OrderRow[]>([blankRow()]);
	let saving = $state(false);
	let submitError = $state('');
	let showErrors = $state(false);

	$effect(() => {
		if (!open) return;
		rows = [blankRow()];
		saving = false;
		submitError = '';
		showErrors = false;
	});

	const supplierNames = $derived(
		[...new Set(suppliers.map((s) => s.name).filter((n): n is string => !!n?.trim()))].sort(
			(a, b) => a.localeCompare(b)
		)
	);

	function productLabel(p: SupplierProduct): string {
		return p.name?.trim() || [p.feedType, p.stage].filter(Boolean).join(' · ');
	}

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

	function productLabelFor(supplierName: string, productId: string): string {
		if (!productId) return '';
		const sup = suppliers.find((s) => s.name === supplierName);
		const p = sup?.products.find((x) => x.id === productId);
		return p ? productLabel(p) : '';
	}

	const truckerNames = $derived(
		[
			...new Set([
				...truckers.map((t) => t.name),
				...trucks.map((t) => t.trucker).filter((x): x is string => !!x)
			])
		]
			.filter(Boolean)
			.sort((a, b) => a.localeCompare(b))
	);

	function trucksFor(truckerName: string): TruckOption[] {
		if (!truckerName) return [];
		return trucks
			.filter((t) => t.trucker === truckerName && t.status === 'Active')
			.sort((a, b) => a.plateNumber.localeCompare(b.plateNumber));
	}

	function fieldErrors(r: OrderRow) {
		const q = r.qty;
		return {
			supplier: !r.supplier.trim() ? 'Required' : '',
			product: !r.product.trim() ? 'Required' : '',
			qty: q == null || !Number.isFinite(q) || q <= 0 ? 'Enter a quantity above 0' : ''
		};
	}
	function rowValid(r: OrderRow) {
		const e = fieldErrors(r);
		return !e.supplier && !e.product && !e.qty;
	}

	const totalQty = $derived(rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0));
	const canSave = $derived(rows.length > 0 && rows.every(rowValid));

	const payload = $derived(
		rows.map((r) => {
			const sup = suppliers.find((s) => s.name === r.supplier);
			return {
				supplierId: sup?.id ?? null,
				productId: r.product || null,
				supplier: r.supplier.trim(),
				product: productLabelFor(r.supplier, r.product),
				qty: Number(r.qty),
				pullOut: r.pullOut || null,
				fSched: r.fSched || null,
				remarks: r.remarks.trim() || null,
				trucker: r.trucker.trim() || null,
				billingTrucker: r.billingTrucker,
				feedsLabor: r.feedsLabor,
				truck: r.truck.trim() || null,
				driver: r.driver.trim() || null,
				billing: normalizeBilling(r.billing)
			};
		})
	);

	async function focusField(id: string, field: 'supplier' | 'product') {
		await tick();
		document.getElementById(`${id}-${field}`)?.focus();
	}

	function addRow() {
		const last = rows[rows.length - 1];
		const row = blankRow({ supplier: last?.supplier ?? '' });
		rows = [...rows, row];
		focusField(row.id, row.supplier ? 'product' : 'supplier');
	}
	function duplicateRow(r: OrderRow) {
		const { id: _id, billing, ...rest } = r;
		const copy = blankRow({
			...rest,
			qty: null,
			billing: { ...billing }
		});
		const i = rows.findIndex((x) => x.id === r.id);
		rows = [...rows.slice(0, i + 1), copy, ...rows.slice(i + 1)];
		focusField(copy.id, 'product');
	}
	function removeRow(id: string) {
		rows = rows.filter((r) => r.id !== id);
		if (rows.length === 0) rows = [blankRow()];
	}

	const label = 'mb-1 block text-[11px] font-semibold text-gray-500';
	const field = 'h-9 w-full bg-white text-sm';
	const errText = 'mt-1 text-[11px] text-red-600';
	const iconBtn =
		'rounded-md p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700';

	$effect(() => {
		if (submitError) toast.error(submitError);
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="flex max-h-[90vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
	>
		<Dialog.Header class="shrink-0 border-b border-gray-100 px-5 py-5">
			<Dialog.Title class="flex items-center gap-2 text-base font-semibold text-gray-900">
				<ClipboardListIcon class="h-4 w-4 text-red-700" />
				New order
			</Dialog.Title>
			<Dialog.Description class="text-xs text-gray-500">
				Pick a supplier, a product and how many. That's it.
			</Dialog.Description>
		</Dialog.Header>

		<form
			method="POST"
			action="?/createOrders"
			class="flex min-h-0 min-w-0 flex-1 flex-col"
			use:enhance={({ cancel }) => {
				if (!canSave || saving) {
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
						toast.success(`${rows.length} order ${rows.length === 1 ? 'line' : 'lines'} saved.`);
						await update();
					} else if (result.type === 'failure') {
						submitError = (result.data?.message as string) ?? 'Could not save. Please try again.';
					} else {
						submitError = 'Something went wrong. Please try again.';
					}
				};
			}}
		>
			<input type="hidden" name="rows" value={JSON.stringify(payload)} />

			<div class="min-h-0 flex-1 space-y-2 overflow-y-auto bg-stone-50 px-4 py-3">
				{#each rows as row, i (`row-${row.id}`)}
					{@const e = fieldErrors(row)}
					{@const rowProducts = productsFor(row.supplier)}
					{@const rowTrucks = trucksFor(row.trucker)}

					<div class="overflow-hidden rounded-lg border border-gray-200 bg-white">
						<div
							class="flex items-center justify-between border-b border-gray-100 bg-stone-50/60 px-3 py-1.5"
						>
							<span class="text-[11px] font-semibold text-gray-400">#{i + 1}</span>
							<div class="flex items-center gap-0.5">
								<button
									type="button"
									onclick={() => duplicateRow(row)}
									title="Duplicate this order"
									class={iconBtn}
								>
									<CopyIcon class="h-3.5 w-3.5" />
								</button>
								{#if rows.length > 1}
									<button
										type="button"
										onclick={() => removeRow(row.id)}
										title="Remove this order"
										class="{iconBtn} hover:bg-red-50 hover:text-red-700"
									>
										<Trash2Icon class="h-3.5 w-3.5" />
									</button>
								{/if}
							</div>
						</div>

						<div class="space-y-2 p-3">
							<div class="grid gap-2 sm:grid-cols-2">
								<div>
									<label class={label} for="{row.id}-pullout">Pull out date</label>
									<Input id="{row.id}-pullout" type="date" bind:value={row.pullOut} class={field} />
								</div>
								<div>
									<label class={label} for="{row.id}-fsched">F. Sched date</label>
									<Input id="{row.id}-fsched" type="date" bind:value={row.fSched} class={field} />
								</div>
							</div>

							<div class="flex flex-row gap-4">
								<div class="min-w-0 flex-1">
									<label class={label} for="{row.id}-supplier">Supplier</label>
									<Select.Root
										type="single"
										bind:value={row.supplier}
										onValueChange={() => {
											row.product = '';
										}}
									>
										<Select.Trigger
											id="{row.id}-supplier"
											class="h-9 w-full bg-white text-sm {showErrors && e.supplier
												? 'border-red-400'
												: ''}"
											aria-invalid={showErrors && !!e.supplier}
										>
											<Select.Value placeholder="Choose supplier" />
										</Select.Trigger>
										<Select.Content>
											{#each supplierNames as s, si (`sup-${si}-${s}`)}
												<Select.Item value={s}>{s}</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
									{#if showErrors && e.supplier}<p class={errText}>{e.supplier}</p>{/if}
								</div>

								<div class="min-w-0 flex-1">
									<label class={label} for="{row.id}-product">Product</label>
									<Select.Root
										type="single"
										bind:value={row.product}
										disabled={!row.supplier || rowProducts.length === 0}
									>
										<Select.Trigger
											id="{row.id}-product"
											class="h-9 w-full bg-white text-sm {showErrors && e.product
												? 'border-red-400'
												: ''}"
											aria-invalid={showErrors && !!e.product}
										>
											<Select.Value
												placeholder={row.supplier
													? rowProducts.length
														? 'Choose product'
														: 'No products for this supplier'
													: 'Pick supplier first'}
											>
												{productLabelFor(row.supplier, row.product)}
											</Select.Value>
										</Select.Trigger>
										<Select.Content>
											{#each rowProducts as p (p.id)}
												<Select.Item value={p.id}>{p.label}</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
									{#if showErrors && e.product}<p class={errText}>{e.product}</p>{/if}
								</div>

								<div class="w-24 shrink-0">
									<label class={label} for="{row.id}-qty">Quantity</label>
									<Input
										id="{row.id}-qty"
										type="number"
										min="0"
										step="any"
										inputmode="decimal"
										bind:value={row.qty}
										placeholder="0"
										aria-invalid={showErrors && !!e.qty}
										class="{field} text-right {showErrors && e.qty ? 'border-red-400' : ''}"
									/>
									{#if showErrors && e.qty}<p class={errText}>{e.qty}</p>{/if}
								</div>
							</div>

							<div class="grid gap-2 sm:grid-cols-3">
								<div>
									<label class={label} for="{row.id}-trucker">Trucker</label>
									<Select.Root
										type="single"
										bind:value={row.trucker}
										onValueChange={() => {
											row.truck = '';
											row.driver = '';
										}}
									>
										<Select.Trigger id="{row.id}-trucker" class="h-9 w-full bg-white text-sm">
											<Select.Value placeholder="Choose trucker" />
										</Select.Trigger>
										<Select.Content>
											{#each truckerNames as name (name)}
												<Select.Item value={name}>{name}</Select.Item>
											{/each}
										</Select.Content>
									</Select.Root>
								</div>

								<div>
									<label class={label} for="{row.id}-truck">Truck (plate / unit)</label>
									<Select.Root
										type="single"
										bind:value={row.truck}
										disabled={!row.trucker || rowTrucks.length === 0}
										onValueChange={(v) => {
											const t = trucks.find((x) => x.plateNumber === v);
											row.driver = t?.driverName ?? '';
										}}
									>
										<Select.Trigger
											id="{row.id}-truck"
											class="h-9 w-full bg-white font-mono text-sm"
										>
											<Select.Value
												placeholder={row.trucker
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
								</div>

								<div>
									<label class={label} for="{row.id}-driver">Driver</label>
									<Input
										id="{row.id}-driver"
										bind:value={row.driver}
										maxlength={120}
										class={field}
									/>
								</div>
							</div>

							<div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
								<label
									class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors {row.billingTrucker
										? 'border-red-200 bg-red-50/60'
										: 'border-gray-200 hover:bg-stone-50'}"
								>
									<input
										type="checkbox"
										name="billingTrucker"
										bind:checked={row.billingTrucker}
										class="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-red-700"
									/>
									<span>
										<span class="block text-sm font-semibold text-gray-900">Billing trucker</span>
										<span class="block text-xs text-gray-500">
											Trucker has been billed for this trip.
										</span>
									</span>
								</label>
								<label
									class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors {row.feedsLabor
										? 'border-red-200 bg-red-50/60'
										: 'border-gray-200 hover:bg-stone-50'}"
								>
									<input
										type="checkbox"
										name="feedsLabor"
										bind:checked={row.feedsLabor}
										class="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-red-700"
									/>
									<span>
										<span class="block text-sm font-semibold text-gray-900">Feeds labor</span>
										<span class="block text-xs text-gray-500">Feeds labor has been settled.</span>
									</span>
								</label>
							</div>

							<div>
								<label class={label} for="{row.id}-remarks">Remarks</label>
								<Input
									id="{row.id}-remarks"
									bind:value={row.remarks}
									maxlength={500}
									placeholder="Optional notes"
									class={field}
								/>
							</div>

							<BillingSection idPrefix={row.id} bind:billing={row.billing} />
						</div>
					</div>
				{/each}

				<button
					type="button"
					onclick={addRow}
					class="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:border-red-300 hover:bg-red-50/50 hover:text-red-700"
				>
					<PlusIcon class="h-4 w-4" />
					Add another
				</button>
			</div>

			<Dialog.Footer
				class="shrink-0 flex-row flex-wrap items-center justify-between gap-3 border-t border-gray-100 p-5"
			>
				<p class="text-xs text-gray-500">
					{rows.length}
					{rows.length === 1 ? 'order' : 'orders'} ·
					<span class="font-semibold text-gray-900">
						{totalQty.toLocaleString(undefined, { maximumFractionDigits: 2 })}
					</span>
					qty
				</p>
				<div class="flex gap-2 p-4">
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
						{saving ? 'Saving…' : `Save ${rows.length === 1 ? 'order' : `${rows.length} orders`}`}
					</Button>
				</div>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
