<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedFilters.svelte -->
<script lang="ts">
	import { SearchIcon, XIcon, ArrowUpIcon, ArrowDownIcon, CalendarDaysIcon } from '@lucide/svelte';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { farmTypes } from '#lib/types/farms.ts';
	import type { PeriodId, StatusFilter } from '#lib/types/farm-feeds.ts';
	import { activePeriod, presetRange, sortLabel, sortOptions } from './farm-feeds-util.ts';

	let {
		search = $bindable(''),
		typeFilter = $bindable('all'),
		statusFilter = $bindable<StatusFilter>('all'),
		sortValue = $bindable('status-asc'),
		counts,
		from = null,
		to = null,
		hasFilters,
		onclear,
		onrange
	}: {
		search: string;
		typeFilter: string;
		statusFilter: StatusFilter;
		sortValue: string;
		counts: Record<StatusFilter, number>;
		from?: string | null;
		to?: string | null;
		hasFilters: boolean;
		onclear: () => void;
		onrange: (range: { from: string; to: string }) => void;
	} = $props();

	let searchEl = $state<HTMLInputElement | null>(null);
	let customOpen = $state(false);

	const sortDir = $derived(sortValue.endsWith('-asc') ? 'asc' : 'desc');
	const period = $derived(activePeriod(from, to));
	const showCustom = $derived(customOpen || period === 'custom');

	// Focus chips
	const focusChips = $derived([
		{
			value: 'all' as StatusFilter,
			label: 'All',
			count: counts.all,
			tone: ''
		},
		{
			value: 'needs-feed' as StatusFilter,
			label: 'Needs attention',
			count: counts['needs-feed'],
			tone: 'amber'
		},
		{
			value: 'on-the-way' as StatusFilter,
			label: 'Over capacity',
			count: counts['on-the-way'],
			tone: 'red'
		},
		{
			value: 'supplied' as StatusFilter,
			label: 'Awaiting arrival',
			count: counts.supplied,
			tone: 'sky'
		}
	]);

	const periods: { id: PeriodId; label: string }[] = [
		{ id: 'all', label: 'All time' },
		{ id: 'this-month', label: 'This month' },
		{ id: 'last-30', label: 'Last 30 days' },
		{ id: 'custom', label: 'Custom' }
	];

	function pickPeriod(id: PeriodId) {
		if (id === 'custom') {
			customOpen = !customOpen;
			return;
		}

		customOpen = false;

		if (id === 'all') {
			onrange({ from: '', to: '' });
		} else {
			onrange(presetRange(id));
		}
	}

	// Press "/" anywhere on the page to jump to search.
	function onKey(e: KeyboardEvent) {
		if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;

		const el = e.target as HTMLElement | null;

		if (el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)) {
			return;
		}

		e.preventDefault();
		searchEl?.focus();
	}

	const focusRing = 'focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none';

	const inputCls = 'focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-0';

	const chipBase = `inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${focusRing}`;

	const chipOn = 'border-gray-900 bg-gray-900 text-white';

	const chipOff = 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-stone-50';

	function getCountTone(tone: string, active: boolean) {
		if (active) return 'text-red-700';

		switch (tone) {
			case 'amber':
				return 'text-amber-700';
			case 'red':
				return 'text-red-700';
			case 'sky':
				return 'text-sky-700';
			default:
				return 'text-gray-500';
		}
	}
</script>

<svelte:window onkeydown={onKey} />

<div
	class="sticky top-0 z-10 space-y-3 rounded-t-xl border-b border-gray-100 bg-white/95 p-4 backdrop-blur supports-[backdrop-filter]:bg-white/85"
>
	<!-- Row 1: Search, farm type, sort -->
	<div class="flex flex-wrap items-center gap-2">
		<div class="relative min-w-[220px] flex-1 sm:max-w-sm">
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
			/>

			<Input
				bind:ref={searchEl}
				bind:value={search}
				placeholder="Search farm name or code"
				class="h-10 rounded-lg border-gray-300 pr-9 pl-9 {inputCls}"
				aria-label="Search farms"
			/>

			{#if search}
				<button
					type="button"
					class="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-gray-400 hover:text-gray-700 {focusRing}"
					aria-label="Clear search"
					onclick={() => (search = '')}
				>
					<XIcon class="h-4 w-4" />
				</button>
			{:else}
				<kbd
					class="pointer-events-none absolute top-1/2 right-2.5 hidden h-5 -translate-y-1/2 items-center rounded border border-gray-200 bg-stone-50 px-1.5 font-mono text-[10px] text-gray-400 sm:flex"
				>
					/
				</kbd>
			{/if}
		</div>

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

					{sortLabel(sortValue)}
				</span>
			</Select.Trigger>

			<Select.Content>
				{#each sortOptions as s (s)}
					<Select.Item value={s}>{sortLabel(s)}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>

		<!-- Clear filters -->
		{#if hasFilters}
			<Button variant="ghost" class="h-10 text-gray-600 hover:text-red-700" onclick={onclear}>
				<XIcon class="mr-1 h-4 w-4" />
				Clear filters
			</Button>
		{/if}
	</div>

	<!-- Row 2: Focus chips + period -->
	<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
		<div class="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by focus">
			{#each focusChips as chip (chip.value)}
				{@const active = statusFilter === chip.value}

				<button
					type="button"
					aria-pressed={active}
					onclick={() => (statusFilter = chip.value)}
					class="inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors {active
						? 'border-red-200 bg-red-50 text-red-800'
						: 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-stone-50'} {focusRing}"
				>
					{chip.label}

					<span class="font-mono text-[11px] {getCountTone(chip.tone, active)}">
						{chip.count}
					</span>
				</button>
			{/each}
		</div>

		<!-- Period filters -->
		<div class="hidden flex-wrap items-center gap-1.5" role="group" aria-label="Trip period">
			<CalendarDaysIcon class="h-4 w-4 text-gray-400" />

			{#each periods as p (p.id)}
				{@const active = p.id === 'custom' ? showCustom : !showCustom && period === p.id}

				<button
					type="button"
					aria-pressed={active}
					onclick={() => pickPeriod(p.id)}
					class="{chipBase} {active ? chipOn : chipOff}"
				>
					{p.label}
				</button>
			{/each}
		</div>
	</div>

	<!-- Custom date range -->
	{#if showCustom}
		<div class="flex flex-wrap items-center justify-end gap-2 text-xs text-gray-500">
			<span>Trips from</span>

			<Input
				type="date"
				value={from ?? ''}
				onchange={(e) => onrange({ from: e.currentTarget.value, to: to ?? '' })}
				class="h-9 w-[150px] rounded-lg border-gray-300 text-sm {inputCls}"
				aria-label="Trips from date"
			/>

			<span>to</span>

			<Input
				type="date"
				value={to ?? ''}
				onchange={(e) => onrange({ from: from ?? '', to: e.currentTarget.value })}
				class="h-9 w-[150px] rounded-lg border-gray-300 text-sm {inputCls}"
				aria-label="Trips to date"
			/>
		</div>
	{/if}
</div>
