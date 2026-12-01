<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { SearchIcon, XIcon, ArrowUpIcon, ArrowDownIcon } from '@lucide/svelte';
	import type { TrackedDispatch } from '#lib/services/dispatch.service.ts';
	import {
		inputCls,
		sortLabels,
		statusLabel,
		type Focus,
		type TripStats
	} from '../dispatch-utils.ts';

	let {
		trips,
		stats,
		search = $bindable(''),
		statusFilter = $bindable('all'),
		focus = $bindable('all'),
		dateFilter = $bindable(''),
		sortValue = $bindable('date-desc'),
		hasFilters,
		onclear,
		shortcutEnabled = true
	}: {
		trips: TrackedDispatch[];
		stats: TripStats;
		search?: string;
		statusFilter?: string;
		focus?: Focus;
		dateFilter?: string;
		sortValue?: string;
		hasFilters: boolean;
		onclear: () => void;
		/** Turn the "/" focus-search shortcut off while a dialog is open. */
		shortcutEnabled?: boolean;
	} = $props();

	let searchEl = $state<HTMLInputElement | null>(null);

	const sortDir = $derived(sortValue.endsWith('-asc') ? 'asc' : 'desc');

	const statusTabs = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const t of trips) if (t.status) counts.set(t.status, (counts.get(t.status) ?? 0) + 1);
		return [
			{ value: 'all', label: 'All', count: trips.length },
			...[...counts].map(([value, count]) => ({ value, label: statusLabel(value), count }))
		];
	});

	const focusChips = $derived([
		{ value: 'all' as Focus, label: 'Everything', count: trips.length, tone: '' },
		{
			value: 'attention' as Focus,
			label: 'Needs attention',
			count: stats.attention,
			tone: 'amber'
		},
		{ value: 'over' as Focus, label: 'Over capacity', count: stats.over, tone: 'red' },
		{ value: 'awaiting' as Focus, label: 'Awaiting arrival', count: stats.awaiting, tone: 'sky' },
		{ value: 'pastdue' as Focus, label: 'Past due', count: stats.pastDue, tone: 'red' }
	]);

	const chipTone: Record<string, string> = {
		'': 'text-gray-500',
		amber: 'text-amber-700',
		red: 'text-red-700',
		sky: 'text-sky-700'
	};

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

<!-- Status tabs -->
<div class="overflow-hidden border-b border-gray-100 px-4 pt-3">
	<div class="flex w-fit gap-1">
		{#each statusTabs as tab (tab.value)}
			<button
				type="button"
				onclick={() => (statusFilter = tab.value)}
				aria-pressed={statusFilter === tab.value}
				class="relative flex h-10 items-center gap-2 px-3 text-sm font-semibold whitespace-nowrap capitalize transition-colors {statusFilter ===
				tab.value
					? 'text-gray-900'
					: 'text-gray-500 hover:text-gray-700'}"
			>
				{tab.label}
				<span class="rounded-full bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-500">
					{tab.count}
				</span>
				{#if statusFilter === tab.value}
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
				placeholder="Search plate, driver, farm, batch, DR # or invoice…"
				class="h-10 rounded-lg border-gray-300 bg-stone-50/60 pr-9 pl-9 {inputCls}"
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

		<Input
			type="date"
			bind:value={dateFilter}
			class="h-10 w-[160px] rounded-lg border-gray-300 text-sm {inputCls}"
			aria-label="Filter by dispatch date"
		/>

		<Select.Root type="single" bind:value={sortValue}>
			<Select.Trigger
				class="h-10 w-[180px] rounded-lg border-gray-300 text-sm"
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
		{#each focusChips as chip (chip.value)}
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
				<span
					class="font-mono text-[11px] {focus === chip.value
						? 'text-red-700'
						: chipTone[chip.tone]}"
				>
					{chip.count}
				</span>
			</button>
		{/each}
	</div>
</div>
