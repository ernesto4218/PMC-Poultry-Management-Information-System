<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { SearchIcon, XIcon, ArrowUpIcon, ArrowDownIcon } from '@lucide/svelte';

	export type Focus = 'all' | 'billing' | 'labor' | 'noTruck' | 'unscheduled';

	export const sortLabels: Record<string, string> = {
		'created-desc': 'Newest first',
		'created-asc': 'Oldest first',
		'order-desc': 'Order # high to low',
		'order-asc': 'Order # low to high',
		'pullOut-asc': 'Pull out: earliest',
		'pullOut-desc': 'Pull out: latest',
		'fSched-asc': 'F. Sched: earliest',
		'fSched-desc': 'F. Sched: latest',
		'qty-desc': 'Qty: high to low',
		'qty-asc': 'Qty: low to high',
		'supplier-asc': 'Supplier A–Z',
		'product-asc': 'Product A–Z',
		'trucker-asc': 'Trucker A–Z'
	};

	type Tab = { value: string; label: string; count: number };

	let {
		supplierTabs,
		products,
		truckers,
		counts,
		total,
		search = $bindable(''),
		supplierFilter = $bindable('all'),
		productFilter = $bindable('all'),
		truckerFilter = $bindable('all'),
		dateFilter = $bindable(''),
		focus = $bindable('all'),
		sortValue = $bindable('created-desc'),
		hasFilters,
		onclear,
		shortcutEnabled = true
	}: {
		supplierTabs: Tab[];
		products: string[];
		truckers: string[];
		counts: { billing: number; labor: number; noTruck: number; unscheduled: number };
		total: number;
		search?: string;
		supplierFilter?: string;
		productFilter?: string;
		truckerFilter?: string;
		dateFilter?: string;
		focus?: Focus;
		sortValue?: string;
		hasFilters: boolean;
		onclear: () => void;
		/** Turn the "/" shortcut off while a dialog is open. */
		shortcutEnabled?: boolean;
	} = $props();

	let searchEl = $state<HTMLInputElement | null>(null);

	const sortDir = $derived(sortValue.endsWith('-asc') ? 'asc' : 'desc');

	const chips = $derived([
		{ value: 'all' as Focus, label: 'Everything', count: total, tone: 'text-gray-500' },
		{
			value: 'billing' as Focus,
			label: 'Billing trucker',
			count: counts.billing,
			tone: 'text-amber-700'
		},
		{ value: 'labor' as Focus, label: 'Feeds labor', count: counts.labor, tone: 'text-sky-700' },
		{
			value: 'noTruck' as Focus,
			label: 'No truck assigned',
			count: counts.noTruck,
			tone: 'text-red-700'
		},
		{
			value: 'unscheduled' as Focus,
			label: 'No pull out date',
			count: counts.unscheduled,
			tone: 'text-red-700'
		}
	]);

	function onWindowKey(e: KeyboardEvent) {
		const el = e.target as HTMLElement | null;
		const typing =
			el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
		if (e.key === '/' && !typing && shortcutEnabled) {
			e.preventDefault();
			searchEl?.focus();
		}
	}
</script>

<svelte:window onkeydown={onWindowKey} />

<!-- Supplier tabs -->
<div class="overflow-x-auto border-b border-gray-100 px-4 pt-3">
	<div class="flex w-fit gap-1">
		{#each supplierTabs as tab (tab.value)}
			<button
				type="button"
				onclick={() => (supplierFilter = tab.value)}
				aria-pressed={supplierFilter === tab.value}
				class="relative flex h-10 items-center gap-2 px-3 text-sm font-semibold whitespace-nowrap transition-colors {supplierFilter ===
				tab.value
					? 'text-gray-900'
					: 'text-gray-500 hover:text-gray-700'}"
			>
				{tab.label}
				<span class="rounded-full bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-500">
					{tab.count}
				</span>
				{#if supplierFilter === tab.value}
					<span class="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-red-700"></span>
				{/if}
			</button>
		{/each}
	</div>
</div>

<!-- Filter bar -->
<div class="space-y-3 border-b border-gray-100 p-4">
	<div class="flex flex-wrap items-center gap-2">
		<div class="relative min-w-[220px] flex-1 sm:max-w-sm">
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
			/>
			<Input
				bind:ref={searchEl}
				bind:value={search}
				placeholder="Search order #, supplier, product, truck, driver…"
				class="h-10 rounded-lg border-gray-300 bg-stone-50/60 pr-9 pl-9 text-sm"
				aria-label="Search"
			/>
			{#if search}
				<button
					type="button"
					class="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-gray-400 hover:text-gray-700"
					onclick={() => (search = '')}
					aria-label="Clear search"
				>
					<XIcon class="h-4 w-4" />
				</button>
			{:else}
				<kbd
					class="pointer-events-none absolute top-1/2 right-2.5 hidden h-5 -translate-y-1/2 items-center rounded border border-gray-200 bg-white px-1.5 font-mono text-[10px] text-gray-400 sm:flex"
				>
					/
				</kbd>
			{/if}
		</div>

		<!-- Product -->
		<Select.Root type="single" bind:value={productFilter}>
			<Select.Trigger
				class="h-10 w-[180px] rounded-lg border-gray-300 text-sm"
				aria-label="Product"
			>
				<span class="truncate">{productFilter === 'all' ? 'All products' : productFilter}</span>
			</Select.Trigger>
			<Select.Content>
				<Select.Item value="all">All products</Select.Item>
				{#each products as p (p)}
					<Select.Item value={p}>{p}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>

		<!-- Trucker -->
		<Select.Root type="single" bind:value={truckerFilter}>
			<Select.Trigger
				class="h-10 w-[160px] rounded-lg border-gray-300 text-sm"
				aria-label="Trucker"
			>
				<span class="truncate">{truckerFilter === 'all' ? 'All truckers' : truckerFilter}</span>
			</Select.Trigger>
			<Select.Content>
				<Select.Item value="all">All truckers</Select.Item>
				{#each truckers as t (t)}
					<Select.Item value={t}>{t}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>

		<Input
			type="date"
			bind:value={dateFilter}
			class="h-10 w-[160px] rounded-lg border-gray-300 text-sm"
			aria-label="Filter by pull out date"
		/>

		<!-- Sort -->
		<Select.Root type="single" bind:value={sortValue}>
			<Select.Trigger
				class="h-10 w-[190px] rounded-lg border-gray-300 text-sm"
				aria-label="Sort order"
			>
				<span class="flex items-center gap-1.5">
					{#if sortDir === 'asc'}
						<ArrowUpIcon class="h-3.5 w-3.5 text-gray-500" />
					{:else}
						<ArrowDownIcon class="h-3.5 w-3.5 text-gray-500" />
					{/if}
					{sortLabels[sortValue] ?? sortValue}
				</span>
			</Select.Trigger>
			<Select.Content>
				{#each Object.entries(sortLabels) as [value, label] (value)}
					<Select.Item {value}>{label}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>

		{#if hasFilters}
			<Button variant="ghost" class="h-10 text-gray-600 hover:text-red-700" onclick={onclear}>
				<XIcon class="mr-1 h-4 w-4" />
				Reset
			</Button>
		{/if}
	</div>

	<!-- Quick filters -->
	<div class="flex flex-wrap items-center gap-2">
		{#each chips as chip (chip.value)}
			<button
				type="button"
				onclick={() => (focus = chip.value)}
				aria-pressed={focus === chip.value}
				class="inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors {focus ===
				chip.value
					? 'border-red-200 bg-red-50 text-red-800'
					: 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-stone-50'}"
			>
				{chip.label}
				<span class="font-mono text-[11px] {focus === chip.value ? 'text-red-700' : chip.tone}">
					{chip.count}
				</span>
			</button>
		{/each}
	</div>
</div>
