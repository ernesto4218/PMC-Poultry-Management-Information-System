<script lang="ts">
	import type { PageData } from './$types';
	import NewOrder, {
		type Supplier,
		type SupplierProduct
	} from '#lib/components/order/NewOrder.svelte';
	import OrdersTable from '#lib/components/order/OrdersTable.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { PlusIcon } from '@lucide/svelte';

	let { data }: { data: PageData } = $props();
	let dialogOpen = $state(false);

	// Group products under their supplier. Handles both nested and flat shapes.
	const suppliers = $derived.by<Supplier[]>(() => {
		const rawSuppliers = (data.suppliers ?? []) as Array<
			Omit<Supplier, 'products'> & { products?: SupplierProduct[] }
		>;
		const flatProducts = ((data as { products?: SupplierProduct[] }).products ??
			[]) as SupplierProduct[];

		const bySupplier = new Map<string, SupplierProduct[]>();
		for (const p of flatProducts) {
			if (p.active === 0) continue;
			const list = bySupplier.get(p.supplierId) ?? [];
			list.push(p);
			bySupplier.set(p.supplierId, list);
		}

		return rawSuppliers.map((s) => {
			const nested = s.products ?? [];
			const products = (nested.length > 0 ? nested : (bySupplier.get(s.id) ?? [])).filter(
				(p) => p.active !== 0
			);
			return { ...s, products };
		});
	});
</script>

<svelte:head>
	<title>Place Order | Puting Manok Corporation</title>
</svelte:head>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-[1400px] space-y-6">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Warehouse</p>
				<h1 class="mt-1 text-3xl font-bold tracking-tight text-gray-900">Place Order</h1>
				<p class="mt-1 max-w-xl text-sm text-gray-500">Place an order from supplier.</p>
			</div>

			<Button
				onclick={() => (dialogOpen = true)}
				class="self-start bg-red-700 font-semibold text-white hover:bg-red-600 sm:self-auto"
			>
				<PlusIcon class="mr-1.5 h-4 w-4" />
				New order
			</Button>
		</div>

		<OrdersTable
			orders={data.orders ?? []}
			{suppliers}
			truckers={data.truckers ?? []}
			trucks={data.trucks ?? []}
		/>
	</div>
</div>

<NewOrder
	bind:open={dialogOpen}
	{suppliers}
	truckers={data.truckers ?? []}
	trucks={data.trucks ?? []}
/>
