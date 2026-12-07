<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { getPlanner } from './planner.svelte.ts';
	import { Backpack } from '@lucide/svelte';

	let {
		open = $bindable(false),
		formId,
		saving = false
	}: { open?: boolean; formId: string; saving?: boolean } = $props();

	const planner = getPlanner();

	const truck = $derived(planner.data.trucks.find((t) => t.id === planner.selectedTruck));
	const driver = $derived(planner.data.drivers.find((d) => d.id === planner.driverId));

	const lines = $derived(
		planner.groups
			.map((g) => ({
				type: g.type,
				qty: planner.quantities[g.type] ?? 0,
				net: g.totalNet,
				warehouse: planner.data.warehouseByFeed[g.type] ?? 0
			}))
			.filter((l) => l.qty > 0)
	);

	const utilization = $derived(
		planner.capacity > 0 ? Math.round((planner.total / planner.capacity) * 100) : 0
	);

	const warnings = $derived(
		[...(planner.warnings as { bad: boolean; text: string }[])].sort(
			(a, b) => Number(b.bad) - Number(a.bad)
		)
	);
	const badWarnings = $derived(warnings.filter((w) => w.bad));
	const notes = $derived(warnings.filter((w) => !w.bad));

	const formattedDate = $derived.by(() => {
		const d = new Date(planner.deliveryDate + 'T00:00:00');
		return isNaN(d.getTime())
			? planner.deliveryDate
			: d.toLocaleDateString('en-PH', {
					weekday: 'short',
					month: 'short',
					day: 'numeric',
					year: 'numeric'
				});
	});

	// ASSUMPTION: planner.allocation maps row id -> qty (Map, object, or array of { id, qty })
	const rowById = $derived(new Map(planner.data.rows.map((r) => [r.id, r])));

	const farmBreakdown = $derived.by(() => {
		const a: any = planner.allocation;
		const entries: [string, any][] =
			a instanceof Map
				? [...a.entries()]
				: Array.isArray(a)
					? a.map((x) => [x.rowId ?? x.id, x])
					: Object.entries(a ?? {});

		const byFarm = new Map<
			string,
			{ feedType: string; feedName: string; batchNumber: string | number; qty: number }[]
		>();

		for (const [id, v] of entries) {
			const qty = typeof v === 'number' ? v : Number(v?.qty ?? v?.ordered ?? v?.quantity ?? 0) || 0;
			const row = rowById.get(id);
			if (!row || qty <= 0) continue;
			const list = byFarm.get(row.farmName) ?? [];
			list.push({
				feedType: row.feedType,
				feedName: row.feedName,
				batchNumber: row.batchNumber,
				qty
			});
			byFarm.set(row.farmName, list);
		}

		const order = planner.data.feedOrder;
		return [...byFarm.entries()].map(([farmName, items]) => ({
			farmName,
			total: items.reduce((s, i) => s + i.qty, 0),
			items: items.sort((x, y) => order.indexOf(x.feedType) - order.indexOf(y.feedType))
		}));
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
		<Dialog.Header class="space-y-1 border-b px-6 py-4 text-left">
			<Dialog.Title class="text-lg">Review order</Dialog.Title>
			<Dialog.Description>
				Approving reserves the truck and counts these quantities as ordered.
			</Dialog.Description>
		</Dialog.Header>

		<div class="flex-1 space-y-6 overflow-y-auto px-6 py-5">
			{#if badWarnings.length > 0}
				<div
					class="rounded-md border border-red-600/30 bg-red-600/5 p-3 text-sm text-red-700 dark:text-red-400"
					role="alert"
				>
					<p class="mb-1 font-semibold">Check before approving</p>
					<ul class="list-disc space-y-0.5 pl-5">
						{#each badWarnings as w, i (i)}
							<li>{w.text}</li>
						{/each}
					</ul>
				</div>
			{/if}

			<!-- Delivery details -->
			<dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
				<div>
					<dt class="text-xs text-muted-foreground">Truck</dt>
					<dd class="font-medium break-words">{planner.selectedTruck}</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">Trucker</dt>
					<dd class="font-medium break-words">{truck?.trucker ?? 'N/A'}</dd>
				</div>
				<div>
					<dt class="text-xs text-muted-foreground">Driver</dt>
					<dd class="font-medium break-words">
						{#if driver}
							{driver.name}
						{:else}
							<span class="text-red-700">Not selected</span>
						{/if}
					</dd>
				</div>

				<div>
					<dt class="text-xs text-muted-foreground">Delivery date</dt>
					<dd class="font-medium break-words">{formattedDate}</dd>
				</div>
				{#if planner.supplierName}
					<div>
						<dt class="text-xs text-muted-foreground">Supplier</dt>
						<dd class="font-medium break-words">{planner.supplierName}</dd>
					</div>
				{/if}
			</dl>

			<!-- Load -->
			<div>
				<div class="flex items-baseline justify-between gap-4">
					<p class="text-sm">
						<span class="text-2xl font-bold tabular-nums">{planner.total.toLocaleString()}</span>
						<span class="text-muted-foreground">sacks</span>
					</p>
					<p class="text-right text-xs text-muted-foreground">
						{utilization}% of {planner.capacity.toLocaleString()} ·
						{planner.remaining.toLocaleString()} left
					</p>
				</div>
				<div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
					<div
						class="h-full rounded-full bg-red-600"
						style="width: {Math.min(100, utilization)}%"
					></div>
				</div>
			</div>

			<!-- By feed type -->
			<section>
				<h3 class="mb-2 text-sm font-semibold">By feed type</h3>
				<div class="overflow-x-auto rounded-md border">
					<table class="w-full text-sm">
						<thead class="bg-muted/50 text-xs text-muted-foreground">
							<tr>
								<th class="px-3 py-2 text-left font-medium">Feed</th>
								<th class="px-3 py-2 text-right font-medium">Warehouse</th>
								<th class="px-3 py-2 text-right font-medium">Net need</th>
								<th class="px-3 py-2 text-right font-medium">Ordering</th>
							</tr>
						</thead>
						<tbody class="divide-y">
							{#each lines as l (l.type)}
								<tr>
									<td class="px-3 py-2 font-medium">{l.type}</td>
									<td class="px-3 py-2 text-right text-muted-foreground tabular-nums">
										{l.warehouse.toLocaleString()}
									</td>
									<td class="px-3 py-2 text-right text-muted-foreground tabular-nums">
										{l.net.toLocaleString()}
									</td>
									<td class="px-3 py-2 text-right font-semibold tabular-nums">
										{l.qty.toLocaleString()}
									</td>
								</tr>
							{/each}
						</tbody>
						<tfoot class="border-t bg-muted/30 font-semibold">
							<tr>
								<td class="px-3 py-2" colspan="3">Total</td>
								<td
									class="flex flex-row items-center justify-end gap-1 px-3 py-2 text-right tabular-nums"
									>{planner.total.toLocaleString()} <Backpack class="size-4" /></td
								>
							</tr>
						</tfoot>
					</table>
				</div>
			</section>

			<!-- Farms -->
			{#if farmBreakdown.length > 0}
				<section>
					<h3 class="mb-2 text-sm font-semibold">
						Farms in this delivery
						<span class="font-normal text-muted-foreground">({farmBreakdown.length})</span>
					</h3>
					<div class="divide-y rounded-md border">
						{#each farmBreakdown as f (f.farmName)}
							<div class="p-3">
								<div class="flex items-start justify-between gap-4">
									<span class="text-sm font-semibold break-words">{f.farmName}</span>
									<span
										class="flex shrink-0 flex-row items-center gap-1 text-sm font-semibold tabular-nums"
									>
										{f.total.toLocaleString()}
										<Backpack class="size-4" />
									</span>
								</div>
								<ul class="mt-1.5 space-y-1">
									{#each f.items as item, i (i)}
										<li class="flex items-start justify-between gap-4 text-xs">
											<span class="break-words text-muted-foreground">
												<span class="font-medium text-foreground">{item.feedType}</span>
												· {item.feedName} · Batch {item.batchNumber}
											</span>
											<span class="shrink-0 font-medium tabular-nums">
												{item.qty.toLocaleString()}
											</span>
										</li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				</section>
			{/if}

			{#if planner.priorityRows.length > 0}
				<p class="text-xs text-muted-foreground">
					{planner.priorityRows.length} prioritized line{planner.priorityRows.length === 1
						? ''
						: 's'}
					applied.
				</p>
			{/if}

			{#if notes.length > 0}
				<details class="text-xs text-muted-foreground">
					<summary class="cursor-pointer font-medium">
						{notes.length} note{notes.length === 1 ? '' : 's'}
					</summary>
					<ul class="mt-1 list-disc space-y-0.5 pl-5">
						{#each notes as w, i (i)}
							<li>{w.text}</li>
						{/each}
					</ul>
				</details>
			{/if}
		</div>

		<div
			class="flex flex-col-reverse gap-2 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-end"
		>
			<Button variant="outline" onclick={() => (open = false)} disabled={saving}>Back</Button>
			<Button
				type="submit"
				form={formId}
				name="intent"
				value="approve"
				class="bg-red-600 text-white hover:bg-red-700"
				disabled={saving || !planner.canApprove}
			>
				{#if saving}
					Approving…
				{:else if badWarnings.length > 0}
					Approve anyway
				{:else}
					Confirm &amp; approve
				{/if}
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
