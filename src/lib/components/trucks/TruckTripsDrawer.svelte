<script lang="ts">
	import { fly, fade } from 'svelte/transition';
	import { XIcon, TruckIcon, RouteIcon } from '@lucide/svelte';
	import type { TruckAssignment, TruckTrip } from '#lib/server/services/trucks.services.ts';
	import TripHistoryItem from './TripHistoryItem.svelte';

	let { open = $bindable(false), truck = null }: { open: boolean; truck: TruckAssignment | null } =
		$props();

	let trips = $state<TruckTrip[]>([]);
	let loading = $state(false);
	let error = $state<string | null>(null);
	let statusFilter = $state<'all' | 'draft' | 'dispatched' | 'delivered' | 'cancelled'>('all');

	// Plain (non-reactive) guards: they must not re-trigger the effect
	let previousOpen = false;
	let lastLoadedId: string | null = null;

	const counts = $derived.by(() => {
		const c: Record<string, number> = {
			all: trips.length,
			draft: 0,
			dispatched: 0,
			delivered: 0,
			cancelled: 0
		};
		for (const t of trips) c[t.status] = (c[t.status] ?? 0) + 1;
		return c;
	});

	const filtered = $derived(
		statusFilter === 'all' ? trips : trips.filter((t) => t.status === statusFilter)
	);

	async function load(id: string) {
		loading = true;
		error = null;
		try {
			const res = await fetch(`/api/trucks/trips/${id}`);
			const data = await res.json();
			if (!res.ok) throw new Error(data.error ?? 'Failed to load trips');
			trips = data.trips ?? [];
		} catch (err: any) {
			error = err.message ?? 'Failed to load trips';
			trips = [];
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		const isOpen = open;
		const current = truck;

		if (isOpen && !previousOpen) {
			// Fresh open — reset everything
			trips = [];
			error = null;
			statusFilter = 'all';
			lastLoadedId = null;
		}
		previousOpen = isOpen;

		if (isOpen && current && lastLoadedId !== current.id) {
			lastLoadedId = current.id;
			load(current.id);
		}
	});

	function close() {
		open = false;
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && open) close();
	}

	const filterTabs = [
		{ key: 'all', label: 'All' },
		{ key: 'dispatched', label: 'On trip' },
		{ key: 'delivered', label: 'Delivered' },
		{ key: 'draft', label: 'Draft' },
		{ key: 'cancelled', label: 'Cancelled' }
	] as const;
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
	<div class="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Truck trip history">
		<!-- Backdrop -->
		<div
			class="absolute inset-0 bg-gray-900/40 backdrop-blur-[1px]"
			transition:fade={{ duration: 150 }}
			onclick={close}
			role="presentation"
		></div>

		<!-- Panel -->
		<aside
			class="absolute top-0 right-0 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
			transition:fly={{ x: 80, duration: 220 }}
		>
			<!-- Header -->
			<header class="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<div class="rounded-lg bg-red-50 p-1.5 text-red-700">
							<TruckIcon class="h-4 w-4" />
						</div>
						<h2 class="truncate text-lg font-bold text-gray-900">
							{truck?.plateNumber ?? 'Truck'}
						</h2>
					</div>
					<p class="mt-1.5 truncate text-sm text-gray-500">
						{#if truck?.trucker}{truck.trucker}{:else}No trucker{/if}
						{#if truck?.driverName}· {truck.driverName}{/if}
					</p>
				</div>
				<button
					type="button"
					onclick={close}
					class="rounded-lg p-2 text-gray-400 transition-colors hover:bg-stone-100 hover:text-gray-700"
					aria-label="Close"
				>
					<XIcon class="h-4 w-4" />
				</button>
			</header>

			<!-- Stats strip -->
			<div class="grid grid-cols-3 border-b border-gray-100 bg-stone-50/60">
				<div class="px-4 py-3 text-center">
					<p class="text-lg font-bold text-gray-900">{counts.all}</p>
					<p class="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">Total</p>
				</div>
				<div class="border-x border-gray-100 px-4 py-3 text-center">
					<p class="text-lg font-bold text-sky-700">{counts.dispatched}</p>
					<p class="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">On road</p>
				</div>
				<div class="px-4 py-3 text-center">
					<p class="text-lg font-bold text-emerald-700">{counts.delivered}</p>
					<p class="text-[11px] font-semibold tracking-wider text-gray-500 uppercase">Delivered</p>
				</div>
			</div>

			<!-- Filter tabs -->
			<div class="flex flex-wrap gap-1.5 border-b border-gray-100 px-4 py-3">
				{#each filterTabs as tab (tab.key)}
					<button
						type="button"
						onclick={() => (statusFilter = tab.key)}
						class="rounded-full px-3 py-1 text-xs font-semibold transition-colors {statusFilter ===
						tab.key
							? 'bg-red-700 text-white'
							: 'bg-stone-100 text-gray-600 hover:bg-stone-200'}"
					>
						{tab.label}
						<span class="ml-1 opacity-70">{counts[tab.key]}</span>
					</button>
				{/each}
			</div>

			<!-- Body -->
			<div class="flex-1 overflow-y-auto px-4 py-4">
				{#if loading}
					<div class="space-y-3">
						{#each [0, 1, 2] as _, i (i)}
							<div class="animate-pulse rounded-xl border border-gray-200 bg-white p-4">
								<div class="h-4 w-1/3 rounded bg-stone-200"></div>
								<div class="mt-2 h-3 w-1/2 rounded bg-stone-100"></div>
								<div class="mt-4 h-3 w-full rounded bg-stone-100"></div>
							</div>
						{/each}
					</div>
				{:else if error}
					<div class="flex flex-col items-center py-16 text-center">
						<p class="font-semibold text-gray-900">Couldn't load trips</p>
						<p class="mt-1 text-sm text-gray-500">{error}</p>
						{#if truck}
							<button
								type="button"
								class="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
								onclick={() => load(truck.id)}
							>
								Try again
							</button>
						{/if}
					</div>
				{:else if filtered.length === 0}
					<div class="flex flex-col items-center py-16 text-center">
						<div
							class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
						>
							<RouteIcon class="h-6 w-6" />
						</div>
						<p class="font-semibold text-gray-900">
							{statusFilter === 'all' ? 'No trips yet' : 'No trips in this status'}
						</p>
						<p class="mt-1 text-sm text-gray-500">
							{statusFilter === 'all'
								? 'Trips will appear here once this truck is dispatched.'
								: 'Try a different filter.'}
						</p>
					</div>
				{:else}
					<div class="space-y-3">
						{#each filtered as trip (trip.id)}
							<TripHistoryItem {trip} />
						{/each}
					</div>
				{/if}
			</div>

			<!-- Footer -->
			{#if !loading && !error && filtered.length > 0}
				<div class="border-t border-gray-100 bg-stone-50 px-6 py-3 text-xs text-gray-500">
					Showing <span class="font-semibold text-gray-700">{filtered.length}</span>
					{filtered.length === 1 ? 'trip' : 'trips'}
					{#if statusFilter !== 'all'}
						· <span class="text-gray-400">of {counts.all} total</span>
					{/if}
				</div>
			{/if}
		</aside>
	</div>
{/if}
