<!-- src/lib/components/trucks/TruckersTab.svelte -->
<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import {
		PlusIcon,
		SearchIcon,
		PencilIcon,
		Trash2Icon,
		BuildingIcon,
		PhoneIcon,
		UserIcon,
		MapPinIcon
	} from '@lucide/svelte';
	import type { TruckerWithUsage } from '#lib/server/services/truckers.services.ts';
	import TruckerFormDialog from './TruckerFormDialog.svelte';
	import DeleteTruckerDialog from './DeleteTruckerDialog.svelte';

	let { truckers = [] }: { truckers?: TruckerWithUsage[] } = $props();

	let query = $state('');
	let formOpen = $state(false);
	let editing = $state<TruckerWithUsage | null>(null);
	let deleteOpen = $state(false);
	let deleteTarget = $state<TruckerWithUsage | null>(null);

	const filtered = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return truckers;
		return truckers.filter(
			(t) =>
				t.name.toLowerCase().includes(q) ||
				t.contactPerson.toLowerCase().includes(q) ||
				t.phone.toLowerCase().includes(q) ||
				t.address.toLowerCase().includes(q)
		);
	});

	function openAdd() {
		editing = null;
		formOpen = true;
	}
	function openEdit(t: TruckerWithUsage) {
		editing = t;
		formOpen = true;
	}
	function askDelete(t: TruckerWithUsage) {
		deleteTarget = t;
		deleteOpen = true;
	}
</script>

<div class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
	<div class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
		<div class="relative min-w-[220px] flex-1 sm:max-w-xs">
			<SearchIcon
				class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
			/>
			<Input
				bind:value={query}
				placeholder="Search truckers…"
				class="h-10 rounded-lg border-gray-300 pl-9"
			/>
		</div>
		<Button
			onclick={openAdd}
			class="h-10 rounded-lg bg-red-700 px-4 font-semibold text-white shadow-sm shadow-red-900/20 hover:bg-red-600 active:scale-[0.98]"
		>
			<PlusIcon class="mr-2 h-4 w-4" /> Add Trucker
		</Button>
	</div>

	{#if filtered.length === 0}
		<div class="flex flex-col items-center py-16 text-center">
			<div
				class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
			>
				<BuildingIcon class="h-6 w-6" />
			</div>
			{#if truckers.length === 0}
				<p class="font-semibold text-gray-900">No truckers yet</p>
				<p class="mt-1 text-sm text-gray-500">Add your first trucker to get started.</p>
				<Button onclick={openAdd} class="mt-4 bg-red-700 text-white hover:bg-red-600">
					<PlusIcon class="mr-2 h-4 w-4" /> Add Trucker
				</Button>
			{:else}
				<p class="font-semibold text-gray-900">No matching truckers</p>
				<p class="mt-1 text-sm text-gray-500">Try a different search.</p>
			{/if}
		</div>
	{:else}
		<ul class="divide-y divide-gray-100">
			{#each filtered as t (t.id)}
				<li class="group flex items-start justify-between gap-3 px-4 py-3 hover:bg-stone-50/60">
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="font-semibold text-gray-900">{t.name}</span>
							{#if t.truckCount > 0}
								<Badge variant="secondary" class="text-[10px]">
									{t.truckCount} truck{t.truckCount === 1 ? '' : 's'}
								</Badge>
							{:else}
								<Badge variant="outline" class="text-[10px] text-gray-500">Unused</Badge>
							{/if}
						</div>
						{#if t.contactPerson || t.phone || t.address}
							<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
								{#if t.contactPerson}
									<span class="inline-flex items-center gap-1">
										<UserIcon class="h-3 w-3" />{t.contactPerson}
									</span>
								{/if}
								{#if t.phone}
									<span class="inline-flex items-center gap-1">
										<PhoneIcon class="h-3 w-3" />{t.phone}
									</span>
								{/if}
								{#if t.address}
									<span class="inline-flex items-center gap-1 truncate">
										<MapPinIcon class="h-3 w-3 shrink-0" />{t.address}
									</span>
								{/if}
							</div>
						{/if}
						{#if t.notes}
							<p class="mt-1 text-xs text-gray-500">{t.notes}</p>
						{/if}
					</div>
					<div class="flex shrink-0 gap-1 opacity-60 group-hover:opacity-100">
						<Button
							variant="ghost"
							size="icon"
							class="h-8 w-8 text-gray-500 hover:bg-amber-100 hover:text-amber-800"
							onclick={() => openEdit(t)}
							aria-label="Edit {t.name}"
						>
							<PencilIcon class="h-4 w-4" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							class="h-8 w-8 text-gray-500 hover:bg-red-100 hover:text-red-700"
							onclick={() => askDelete(t)}
							aria-label="Delete {t.name}"
						>
							<Trash2Icon class="h-4 w-4" />
						</Button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<TruckerFormDialog bind:open={formOpen} trucker={editing} />
<DeleteTruckerDialog bind:open={deleteOpen} trucker={deleteTarget} />
