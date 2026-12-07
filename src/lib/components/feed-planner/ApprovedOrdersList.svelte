<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import PlanDetailsForm, { type PlanDetails } from './PlanDetailsForm.svelte';

	export type PlanFeed = {
		name: string;
		qty: number;
	};

	export type PlanFarm = {
		farmName: string;
		qty: number;
		feeds?: PlanFeed[];
	};

	export type PlanRecord = {
		id: string;
		planNumber: string;
		status: 'draft' | 'approved' | 'delivered' | 'cancelled';
		truck: string;
		deliveryDate: string;
		totalQty: number;
		farms: PlanFarm[];
		feeds?: PlanFeed[];
		details: PlanDetails;
	};

	type ConfirmAction = {
		type: 'receive' | 'cancel';
		plan: PlanRecord;
	};

	let { plans }: { plans: PlanRecord[] } = $props();

	let search = $state('');
	let statusFilter = $state<'all' | 'approved' | 'delivered' | 'cancelled'>('approved');
	let selectedTruck = $state('all');
	let deliveryDate = $state('');
	let minSacks = $state<number | null>(null);
	let expandedPlanIds = $state<Set<string>>(new Set());
	let dialogOpen = $state(false);
	let pendingConfirm = $state<ConfirmAction | null>(null);

	const trackedPlans = $derived(
		plans.filter(
			(p) => p.status === 'approved' || p.status === 'delivered' || p.status === 'cancelled'
		)
	);

	const truckOptions = $derived(
		[...new Set(trackedPlans.map((p) => p.truck))].sort((a, b) => a.localeCompare(b))
	);

	const parsedMinSacks = $derived.by(() => {
		if (minSacks === null || minSacks === undefined || String(minSacks).trim() === '') {
			return null;
		}
		const n = Number(minSacks);
		return Number.isFinite(n) ? n : null;
	});

	const filteredPlans = $derived.by(() => {
		const q = search.trim().toLowerCase();

		return trackedPlans.filter((p) => {
			if (statusFilter !== 'all' && p.status !== statusFilter) return false;
			if (selectedTruck !== 'all' && p.truck !== selectedTruck) return false;
			if (deliveryDate && p.deliveryDate !== deliveryDate) return false;
			if (parsedMinSacks !== null && p.totalQty < parsedMinSacks) return false;

			if (q) {
				const matchesOrder = p.planNumber.toLowerCase().includes(q);
				const matchesTruck = p.truck.toLowerCase().includes(q);
				const matchesFarm = p.farms.some(
					(f) =>
						f.farmName.toLowerCase().includes(q) ||
						(f.feeds ?? []).some((feed) => feed.name.toLowerCase().includes(q))
				);
				const matchesFeed = (p.feeds ?? []).some((f) => f.name.toLowerCase().includes(q));
				if (!matchesOrder && !matchesTruck && !matchesFarm && !matchesFeed) return false;
			}

			return true;
		});
	});

	const allVisibleExpanded = $derived(
		filteredPlans.length > 0 && filteredPlans.every((p) => expandedPlanIds.has(p.id))
	);

	const hasActiveFilters = $derived(
		Boolean(
			search.trim() ||
			statusFilter !== 'approved' ||
			selectedTruck !== 'all' ||
			deliveryDate ||
			parsedMinSacks !== null
		)
	);

	const totalSacks = $derived(filteredPlans.reduce((sum, p) => sum + p.totalQty, 0));

	function toggleDetails(planId: string) {
		const next = new Set(expandedPlanIds);
		if (next.has(planId)) {
			next.delete(planId);
		} else {
			next.add(planId);
		}
		expandedPlanIds = next;
	}

	function toggleExpandAll() {
		const next = new Set(expandedPlanIds);
		if (allVisibleExpanded) {
			for (const p of filteredPlans) {
				next.delete(p.id);
			}
		} else {
			for (const p of filteredPlans) {
				next.add(p.id);
			}
		}
		expandedPlanIds = next;
	}

	function handleRowKeydown(e: KeyboardEvent, planId: string) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			toggleDetails(planId);
		}
	}

	function openConfirm(e: MouseEvent, type: 'receive' | 'cancel', plan: PlanRecord) {
		e.stopPropagation();
		pendingConfirm = { type, plan };
		dialogOpen = true;
	}

	function closeConfirm() {
		dialogOpen = false;
		pendingConfirm = null;
	}

	function clearFilters() {
		search = '';
		statusFilter = 'approved';
		selectedTruck = 'all';
		deliveryDate = '';
		minSacks = null;
		expandedPlanIds = new Set();
	}
</script>

<section
	class="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs"
	aria-label="Approved and delivered orders"
>
	<!-- Red-Accented Top Header -->
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-2.5"
	>
		<div class="flex items-center gap-2.5">
			<h2 class="text-xs font-semibold tracking-tight text-stone-900">
				Approved &amp; delivered orders
			</h2>
			<span
				class="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums"
			>
				{#if hasActiveFilters}
					{filteredPlans.length} / {trackedPlans.length}
				{:else}
					{trackedPlans.length}
				{/if}
			</span>
		</div>

		<div class="flex items-center gap-2">
			{#if filteredPlans.length > 0}
				<button
					type="button"
					onclick={toggleExpandAll}
					class="rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors {allVisibleExpanded
						? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
						: 'border-stone-200 bg-white text-stone-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700'}"
				>
					{allVisibleExpanded ? 'Collapse all' : 'Expand all'}
				</button>
			{/if}

			<div
				class="flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50/70 px-2.5 py-0.5 text-xs"
			>
				<span class="text-[11px] text-red-700/80">Total load:</span>
				<span class="font-semibold text-red-700 tabular-nums">{totalSacks} sacks</span>
			</div>
		</div>
	</div>

	<!-- Filter Bar -->
	<div
		class="flex flex-wrap items-center gap-2 border-b border-stone-200/80 bg-stone-50/60 px-4 py-2 text-xs"
	>
		<input
			type="search"
			bind:value={search}
			placeholder="Search order, truck, farm, or feed..."
			aria-label="Search approved and delivered orders"
			class="h-7 min-w-48 flex-1 rounded-md border border-stone-200 bg-white px-2.5 text-xs placeholder:text-muted-foreground focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none"
		/>

		<select
			bind:value={statusFilter}
			aria-label="Filter by order status"
			class="h-7 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none"
		>
			<option value="all">All statuses</option>
			<option value="approved">Approved</option>
			<option value="delivered">Delivered</option>
			<option value="cancelled">Cancelled</option>
		</select>

		<select
			bind:value={selectedTruck}
			aria-label="Filter by truck"
			class="h-7 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none"
		>
			<option value="all">All trucks</option>
			{#each truckOptions as truck (truck)}
				<option value={truck}>{truck}</option>
			{/each}
		</select>

		<input
			type="date"
			bind:value={deliveryDate}
			aria-label="Filter by delivery date"
			class="h-7 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 tabular-nums focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none"
		/>

		<input
			type="number"
			min="0"
			step="1"
			bind:value={minSacks}
			placeholder="Min sacks"
			aria-label="Minimum sacks"
			class="h-7 w-24 rounded-md border border-stone-200 bg-white px-2.5 text-xs tabular-nums placeholder:text-muted-foreground focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none"
		/>

		{#if hasActiveFilters}
			<button
				type="button"
				onclick={clearFilters}
				class="h-7 rounded-md border border-red-200 bg-red-50 px-2.5 text-[11px] font-medium text-red-700 transition-colors hover:bg-red-100"
			>
				Reset
			</button>
		{/if}
	</div>

	{#if filteredPlans.length === 0}
		<div
			class="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center text-xs text-muted-foreground"
		>
			<span>
				{hasActiveFilters ? 'No orders match the current filters.' : 'No orders found.'}
			</span>
			{#if hasActiveFilters}
				<button
					type="button"
					onclick={clearFilters}
					class="font-medium text-red-600 underline underline-offset-2 hover:text-red-700"
				>
					Clear filters
				</button>
			{/if}
		</div>
	{:else}
		<div class="overflow-x-auto">
			<table class="w-full text-xs">
				<thead
					class="border-b border-stone-200 bg-stone-50/40 text-left text-[11px] text-muted-foreground"
				>
					<tr>
						<th class="px-2.5 py-2 font-medium">Delivery</th>
						<th class="px-4 py-2 font-medium">Order</th>
						<th class="px-2.5 py-2 font-medium">Status</th>
						<th class="px-2.5 py-2 font-medium">Truck</th>
						<th class="px-2.5 py-2 font-medium">Feeds</th>
						<th class="px-2.5 py-2 font-medium">Farms</th>
						<th class="px-2.5 py-2 text-right font-medium">Sacks</th>
						<th class="px-4 py-2 text-right font-medium">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each filteredPlans as p (p.id)}
						{@const isOpen = expandedPlanIds.has(p.id)}
						{@const isDelivered = p.status === 'delivered'}
						{@const isCancelled = p.status === 'cancelled'}
						{@const isActionable = p.status === 'approved'}
						{@const planFeeds = p.feeds ?? []}
						<tr
							role="button"
							tabindex={0}
							aria-expanded={isOpen}
							onclick={() => toggleDetails(p.id)}
							onkeydown={(e) => handleRowKeydown(e, p.id)}
							class="cursor-pointer border-b border-stone-100 transition-colors select-none last:border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600/30 {isOpen
								? 'bg-red-50/35'
								: isCancelled
									? 'bg-stone-50/40 text-stone-500 hover:bg-stone-50/80'
									: 'hover:bg-stone-50/80'}"
						>
							<td class="px-2.5 py-2 whitespace-nowrap text-stone-600 tabular-nums">
								{p.deliveryDate}
							</td>
							<td class="px-4 py-2 font-semibold whitespace-nowrap text-stone-900">
								<div class="flex items-center gap-2">
									<span
										class="h-1.5 w-1.5 rounded-full {isOpen
											? 'bg-red-600'
											: isDelivered
												? 'bg-emerald-500'
												: isCancelled
													? 'bg-red-300'
													: 'bg-amber-500'}"
									></span>
									<span class={isCancelled ? 'line-through decoration-red-400/70' : ''}>
										{p.planNumber}
									</span>
								</div>
							</td>
							<td class="px-2.5 py-2 whitespace-nowrap">
								{#if isDelivered}
									<span
										class="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
									>
										Delivered
									</span>
								{:else if isCancelled}
									<span
										class="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700"
									>
										Cancelled
									</span>
								{:else}
									<span
										class="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700"
									>
										Approved
									</span>
								{/if}
							</td>
							<td class="px-2.5 py-2 whitespace-nowrap">
								<span
									class="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-medium text-stone-700"
								>
									{p.truck}
								</span>
							</td>
							<td class="max-w-56 px-2.5 py-2">
								{#if planFeeds.length > 0}
									<div class="flex flex-wrap gap-1">
										{#each planFeeds as feed (feed.name)}
											<span
												class="inline-flex items-center gap-1 rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium text-stone-700 tabular-nums"
												title="{feed.name}: {feed.qty} sacks"
											>
												<span class="max-w-24 truncate">{feed.name}</span>
												<span class="font-semibold text-red-700">{feed.qty}</span>
											</span>
										{/each}
									</div>
								{:else}
									<span class="text-[11px] text-muted-foreground">—</span>
								{/if}
							</td>
							<td
								class="max-w-64 truncate px-2.5 py-2 text-muted-foreground"
								title={p.farms.map((f) => `${f.farmName} (${f.qty})`).join(', ')}
							>
								<span class="font-medium text-stone-700">{p.farms.length} farms</span>
								<span class="mx-1 text-stone-300">·</span>
								<span>{p.farms.map((f) => f.farmName).join(', ')}</span>
							</td>
							<td
								class="px-2.5 py-2 text-right font-semibold whitespace-nowrap text-stone-900 tabular-nums"
							>
								{p.totalQty}
							</td>
							<td class="px-4 py-2 whitespace-nowrap">
								<div class="flex items-center justify-end gap-1.5">
									{#if isActionable}
										<Button
											type="button"
											size="sm"
											variant="ghost"
											onclick={(e) => openConfirm(e, 'receive', p)}
											class="h-6 rounded-full px-2.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
										>
											Delivered
										</Button>

										<Button
											type="button"
											size="sm"
											variant="ghost"
											onclick={(e) => openConfirm(e, 'cancel', p)}
											class="h-6 rounded-full px-2.5 text-[11px] text-stone-500 hover:bg-red-50 hover:text-red-600"
										>
											Cancel
										</Button>
									{:else}
										<span class="text-[11px] text-muted-foreground">
											{isOpen ? 'Click to hide' : 'Click for farms'}
										</span>
									{/if}
								</div>
							</td>
						</tr>

						{#if isOpen}
							<tr class="border-b border-stone-200 bg-stone-50/60">
								<td colspan="8" class="px-4 py-2">
									<div class="p-3">
										<div
											class="mb-1.5 flex flex-wrap items-center justify-between gap-2 border-b py-2 text-[11px]"
										>
											<div class="flex flex-wrap items-center gap-1.5">
												<span class="font-semibold text-stone-800">
													{p.planNumber} · {p.truck}
												</span>
												{#each planFeeds as feed (feed.name)}
													<span
														class="rounded-full border border-red-100 bg-red-50/70 px-2 py-0.5 text-[10px] font-medium text-red-800 tabular-nums"
													>
														{feed.name}: {feed.qty}
													</span>
												{/each}
											</div>
											<span class="font-medium text-red-700 tabular-nums">
												{p.farms.length}
												{p.farms.length === 1 ? 'farm' : 'farms'} · {p.totalQty} sacks
											</span>
										</div>

										<div class="divide-y divide-stone-200 py-2">
											{#each p.farms as farm (farm.farmName)}
												{@const pct =
													p.totalQty > 0 ? Math.round((farm.qty / p.totalQty) * 100) : 0}
												{@const farmFeeds = farm.feeds ?? []}
												<div class="py-1.5 text-[11px] first:pt-0 last:pb-0">
													<div class="flex items-center gap-2.5">
														<span
															class="min-w-0 flex-1 truncate font-medium text-stone-800"
															title={farm.farmName}
														>
															{farm.farmName}
														</span>
														<div
															class="hidden h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-stone-200/80 sm:block"
														>
															<div
																class="h-full rounded-full bg-red-600"
																style="width: {pct}%"
															></div>
														</div>
														<span
															class="w-20 shrink-0 text-right font-semibold text-stone-900 tabular-nums"
														>
															{farm.qty}
															<span class="font-normal text-muted-foreground">({pct}%)</span>
														</span>
													</div>

													{#if farmFeeds.length > 0}
														<div class="mt-1 flex flex-wrap gap-1">
															{#each farmFeeds as feed (feed.name)}
																<span
																	class="inline-flex items-center gap-1 rounded border border-stone-200/80 bg-stone-50 px-1.5 py-0.5 text-[10px] text-stone-700 tabular-nums"
																>
																	<span>{feed.name}</span>
																	<span class="font-semibold text-red-700">{feed.qty} Sacks</span>
																</span>
															{/each}
														</div>
													{/if}
												</div>
											{/each}
										</div>

										<PlanDetailsForm planId={p.id} details={p.details} disabled={isCancelled} />
									</div>
								</td>
							</tr>
						{/if}
					{/each}
				</tbody>
				<tfoot>
					<tr class="border-t border-stone-200 bg-stone-50/80 font-semibold text-stone-800">
						<td class="px-4 py-2" colspan="6">
							{hasActiveFilters ? 'Filtered total' : 'Total'}
						</td>
						<td class="px-2.5 py-2 text-right text-red-700 tabular-nums">{totalSacks}</td>
						<td></td>
					</tr>
				</tfoot>
			</table>
		</div>
	{/if}
</section>

<Dialog.Root
	bind:open={dialogOpen}
	onOpenChange={(open) => {
		if (!open) pendingConfirm = null;
	}}
>
	<Dialog.Content class="z-50 sm:max-w-md">
		{#if pendingConfirm}
			{@const isCancel = pendingConfirm.type === 'cancel'}
			{@const targetPlan = pendingConfirm.plan}

			<Dialog.Header>
				<Dialog.Title class={isCancel ? 'text-red-700' : 'text-stone-900'}>
					{isCancel ? 'Cancel approved order?' : 'Mark order as delivered?'}
				</Dialog.Title>
				<Dialog.Description class="text-xs">
					{#if isCancel}
						This will cancel order <strong class="text-stone-800">{targetPlan.planNumber}</strong>
						for truck <strong class="text-stone-800">{targetPlan.truck}</strong>.
					{:else}
						Confirm delivery for order
						<strong class="text-stone-800">{targetPlan.planNumber}</strong> on truck
						<strong class="text-stone-800">{targetPlan.truck}</strong>.
					{/if}
				</Dialog.Description>
			</Dialog.Header>

			<div class="rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs">
				<div class="flex items-center justify-between text-muted-foreground">
					<span>Delivery date</span>
					<span class="font-medium text-stone-800 tabular-nums">{targetPlan.deliveryDate}</span>
				</div>
				<div class="mt-1 flex items-center justify-between text-muted-foreground">
					<span>Total sacks</span>
					<span class="font-semibold text-red-700 tabular-nums">{targetPlan.totalQty} sacks</span>
				</div>
				<div class="mt-1 flex items-center justify-between text-muted-foreground">
					<span>Farms</span>
					<span class="font-medium text-stone-800">{targetPlan.farms.length}</span>
				</div>
			</div>

			<Dialog.Footer class="gap-2 sm:justify-end">
				<Button type="button" variant="outline" size="sm" onclick={closeConfirm}>Keep order</Button>

				<form
					method="POST"
					action={isCancel ? '?/cancel' : '?/receive'}
					use:enhance={() => {
						return async ({ update }) => {
							closeConfirm();
							await update();
						};
					}}
				>
					<input type="hidden" name="planId" value={targetPlan.id} />
					<Button type="submit" size="sm" class="bg-red-600 text-white hover:bg-red-700">
						{isCancel ? 'Confirm cancel' : 'Confirm delivered'}
					</Button>
				</form>
			</Dialog.Footer>
		{/if}
	</Dialog.Content>
</Dialog.Root>
