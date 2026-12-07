<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import * as Table from '#lib/components/ui/table/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { truckStatuses, type Truck } from '#lib/types/trucks.ts';
	import type { Driver } from '#lib/types/drivers.ts';
	import type { TruckAssignment } from '#lib/server/services/trucks.services.ts';
	import {
		PlusIcon,
		SearchIcon,
		PencilIcon,
		Trash2Icon,
		InboxIcon,
		XIcon,
		ChevronLeftIcon,
		ChevronRightIcon,
		TruckIcon,
		UserIcon,
		WrenchIcon,
		CircleCheckIcon,
		GaugeIcon,
		ListIcon,
		LayoutGridIcon,
		ArrowUpDownIcon,
		ArrowUpIcon,
		ArrowDownIcon,
		BuildingIcon,
		RouteIcon
	} from '@lucide/svelte';
	import TruckFormDialog from '#lib/components/trucks/TruckFormDialog.svelte';
	import DeleteTruckDialog from '#lib/components/trucks/DeleteTruckDialog.svelte';
	import TruckTripsDrawer from '#lib/components/trucks/TruckTripsDrawer.svelte';
	import TruckersTab from '#lib/components/trucks/TruckersTab.svelte';

	// ---- Types -------------------------------------------------------------
	type SortKey = 'plate' | 'trucker' | 'capacity' | 'status';
	type TaskFilter = 'all' | 'ontrip' | 'loading' | 'available';
	type TruckStatus = Truck['status'];
	type SaveResponse = { truck: Truck; error?: string };
	type ErrorResponse = { error?: string };

	type TruckerRow = {
		id: string;
		name: string;
		contactPerson: string;
		phone: string;
		address: string;
		notes: string;
		truckCount: number;
	};

	type Props = {
		data: {
			trucks: TruckAssignment[];
			drivers: Driver[];
			truckers?: TruckerRow[];
		};
	};

	let { data }: Props = $props();

	// ---- Tabs -------------------------------------------------------------
	let activeTab = $state<'trucks' | 'truckers'>('trucks');

	// svelte-ignore state_referenced_locally
	let rows = $state<TruckAssignment[]>(data.trucks ?? []);
	const drivers = $derived(data.drivers ?? []);
	const truckersList = $derived<TruckerRow[]>(data.truckers ?? []);

	// Filters are plain strings because <Select.Root type="single" bind:value> works with strings.
	let search = $state('');
	let statusFilter = $state<string>('all');
	let driverFilter = $state<string>('all'); // 'all' | 'unassigned' | driver id
	let truckerFilter = $state<string>('all'); // 'all' | 'none' | trucker name
	let taskFilterValue = $state<string>('all');
	let viewMode = $state<'table' | 'grid'>('table');
	let sortValue = $state<string>('plate-asc');

	// Narrowed view of the task filter for comparisons.
	const taskFilter = $derived(taskFilterValue as TaskFilter);

	const sortKey = $derived(sortValue.split('-')[0] as SortKey);
	const sortDir = $derived<'asc' | 'desc'>(sortValue.endsWith('-asc') ? 'asc' : 'desc');

	let pageSizeRaw = $state<string>('10');
	let page = $state(1);
	const pageSize = $derived(Number(pageSizeRaw));

	let formOpen = $state(false);
	let editingTruck = $state<Truck | null>(null);
	let deleteOpen = $state(false);
	let deleteTarget = $state<Truck | null>(null);

	// ---- Trip history drawer ----------------------------------------------
	let tripsOpen = $state(false);
	let tripsTruck = $state<TruckAssignment | null>(null);

	function openTrips(t: TruckAssignment) {
		tripsTruck = t;
		tripsOpen = true;
	}

	// IDs are normalized with String() so this works whether ids are strings or numbers.
	const driverNameById = $derived(new Map(drivers.map((d) => [String(d.id), d.name])));

	function driverName(id: string | number | null | undefined): string | null {
		if (id === null || id === undefined || id === '') return null;
		return driverNameById.get(String(id)) ?? null;
	}

	/** Union of trucker names from the dedicated table and any already on trucks. */
	const truckerNames = $derived.by(() => {
		const fromTable = truckersList.map((t) => t.name);
		const fromRows = rows.map((t) => t.trucker).filter((v): v is string => !!v);
		return [...new Set([...fromTable, ...fromRows])].sort((a, b) => a.localeCompare(b));
	});

	// ---- Status styling --------------------------------------------------
	const statusStyles: Record<TruckStatus, string> = {
		Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
		Maintenance: 'bg-amber-50 text-amber-700 ring-amber-200',
		Inactive: 'bg-gray-100 text-gray-600 ring-gray-200'
	};
	const fallbackStatusStyle = 'bg-gray-100 text-gray-600 ring-gray-200';
	function statusBadgeClass(status: TruckStatus) {
		return statusStyles[status] ?? fallbackStatusStyle;
	}
	const statusBarColors: Record<TruckStatus, string> = {
		Active: 'bg-emerald-500',
		Maintenance: 'bg-amber-500',
		Inactive: 'bg-gray-400'
	};
	function statusBarClass(status: TruckStatus) {
		return statusBarColors[status] ?? 'bg-gray-400';
	}

	// ---- Current task ------------------------------------------------------
	const isOnTrip = (t: TruckAssignment) =>
		t.status === 'Active' && t.currentTask?.status === 'dispatched';
	const isLoading = (t: TruckAssignment) =>
		t.status === 'Active' && t.currentTask?.status === 'draft';
	const isAvailable = (t: TruckAssignment) => t.status === 'Active' && !t.currentTask;

	function taskPill(t: TruckAssignment): { label: string; cls: string } | null {
		if (isOnTrip(t)) return { label: 'On trip', cls: 'bg-sky-50 text-sky-700 ring-sky-200' };
		if (isLoading(t)) return { label: 'Loading', cls: 'bg-amber-50 text-amber-700 ring-amber-200' };
		if (isAvailable(t))
			return { label: 'Available', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
		return null;
	}

	// ---- KPIs ------------------------------------------------------------
	const statusCounts = $derived.by(() => {
		const m: Partial<Record<TruckStatus, number>> = {};
		for (const t of rows) {
			if (t.status) m[t.status] = (m[t.status] ?? 0) + 1;
		}
		return m;
	});
	const activeCount = $derived(statusCounts['Active'] ?? 0);
	const maintenanceCount = $derived(statusCounts['Maintenance'] ?? 0);
	const assignedCount = $derived(rows.filter((t) => t.driverId).length);
	const onTripCount = $derived(rows.filter(isOnTrip).length);
	const availableCount = $derived(rows.filter(isAvailable).length);
	const noTruckerCount = $derived(rows.filter((t) => !t.trucker).length);

	// ---- Filtering + sorting + pagination --------------------------------
	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		const result = rows.filter((r) => {
			const matchesSearch =
				!q ||
				[
					r.plateNumber,
					r.trucker,
					driverName(r.driverId),
					r.currentTask?.tripCode,
					...(r.currentTask?.farms ?? [])
				]
					.filter(Boolean)
					.some((v) => String(v).toLowerCase().includes(q));
			if (!matchesSearch) return false;
			if (statusFilter !== 'all' && r.status !== statusFilter) return false;
			if (driverFilter === 'unassigned' && r.driverId) return false;
			if (
				driverFilter !== 'all' &&
				driverFilter !== 'unassigned' &&
				String(r.driverId ?? '') !== driverFilter
			)
				return false;
			if (truckerFilter === 'none' && r.trucker) return false;
			if (truckerFilter !== 'all' && truckerFilter !== 'none' && r.trucker !== truckerFilter)
				return false;
			if (taskFilter === 'ontrip' && !isOnTrip(r)) return false;
			if (taskFilter === 'loading' && !isLoading(r)) return false;
			if (taskFilter === 'available' && !isAvailable(r)) return false;
			return true;
		});

		result.sort((a, b) => {
			let cmp = 0;
			switch (sortKey) {
				case 'plate':
					cmp = (a.plateNumber ?? '').localeCompare(b.plateNumber ?? '');
					break;
				case 'trucker': {
					// trucks without a trucker always sink to the bottom
					if (!a.trucker && !b.trucker) return 0;
					if (!a.trucker) return 1;
					if (!b.trucker) return -1;
					cmp = a.trucker.localeCompare(b.trucker);
					break;
				}
				case 'capacity':
					cmp = (a.capacity ?? 0) - (b.capacity ?? 0);
					break;
				case 'status':
					cmp = (a.status ?? '').localeCompare(b.status ?? '');
					break;
			}
			return sortDir === 'asc' ? cmp : -cmp;
		});
		return result;
	});

	const totalPages = $derived(Math.max(1, Math.ceil(filtered.length / pageSize)));
	const currentPage = $derived(Math.min(page, totalPages));
	const paginated = $derived(filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize));

	$effect(() => {
		void search;
		void statusFilter;
		void driverFilter;
		void truckerFilter;
		void taskFilterValue;
		void pageSizeRaw;
		void sortValue;
		page = 1;
	});

	const hasFilters = $derived(
		search.trim() !== '' ||
			statusFilter !== 'all' ||
			driverFilter !== 'all' ||
			truckerFilter !== 'all' ||
			taskFilterValue !== 'all'
	);

	// ---- Sorting helpers -------------------------------------------------
	function toggleSort(key: SortKey) {
		if (sortKey === key) sortValue = `${key}-${sortDir === 'asc' ? 'desc' : 'asc'}`;
		else {
			const dir = key === 'capacity' ? 'desc' : 'asc';
			sortValue = `${key}-${dir}`;
		}
	}
	const sortLabels: Record<string, string> = {
		'plate-asc': 'Plate (A–Z)',
		'plate-desc': 'Plate (Z–A)',
		'trucker-asc': 'Trucker (A–Z)',
		'trucker-desc': 'Trucker (Z–A)',
		'capacity-desc': 'Largest capacity',
		'capacity-asc': 'Smallest capacity',
		'status-asc': 'Status (A–Z)',
		'status-desc': 'Status (Z–A)'
	};
	function ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
		if (sortKey !== key) return 'none';
		return sortDir === 'asc' ? 'ascending' : 'descending';
	}

	// ---- Actions ---------------------------------------------------------
	function openAdd() {
		editingTruck = null;
		formOpen = true;
	}
	function openEdit(t: TruckAssignment) {
		editingTruck = t;
		formOpen = true;
	}
	function goToPage(p: number) {
		page = Math.max(1, Math.min(p, totalPages));
	}
	function clearFilters() {
		search = '';
		statusFilter = 'all';
		driverFilter = 'all';
		truckerFilter = 'all';
		taskFilterValue = 'all';
	}

	async function handleSave(t: Truck) {
		const isEdit = rows.some((r) => r.id === t.id);
		const res = await fetch('/api/trucks', {
			method: isEdit ? 'PUT' : 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(t)
		});
		const result: SaveResponse = await res.json();
		if (!res.ok) throw new Error(result.error || 'Failed to save the truck.');
		const saved: Truck = result.truck;

		// Keep the live task info on edits; a brand-new truck has no task yet.
		const newRow: TruckAssignment = {
			...saved,
			driverName: null,
			driverPhone: null,
			currentTask: null,
			openTrips: 0
		};
		rows = isEdit
			? rows.map((r) => (r.id === saved.id ? { ...r, ...saved } : r))
			: [...rows, newRow];

		// Auto-register a new trucker name if one was typed in.
		if (saved.trucker?.trim()) {
			await fetch('/api/truckers/ensure', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: saved.trucker.trim() })
			}).catch(() => {});
		}

		// Refresh server data so the Truckers tab reflects the new name.
		await invalidateAll();
		toast.success(`${isEdit ? 'Updated' : 'Added'} ${saved.plateNumber}`);
	}

	function askDelete(t: TruckAssignment) {
		deleteTarget = t;
		deleteOpen = true;
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		const removed = deleteTarget;
		try {
			const res = await fetch(`/api/trucks/delete/${removed.id}`, { method: 'DELETE' });
			const result: ErrorResponse = await res.json();
			if (!res.ok) throw new Error(result.error || 'Failed to delete the truck.');
			rows = rows.filter((r) => r.id !== removed.id);
			deleteOpen = false;
			toast.success(`Deleted ${removed.plateNumber}`);
		} catch (err: unknown) {
			toast.error(err instanceof Error ? err.message : 'Could not delete the truck.');
		}
	}

	const inputCls = 'focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-0';
	const thCls = 'text-xs font-semibold tracking-wide text-gray-500 uppercase';
	const pillCls =
		'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset';
</script>

<svelte:head>
	<title>Trucks | Puting Manok Corporation</title>
</svelte:head>

{#snippet sortIcon(key: SortKey)}
	{#if sortKey === key}
		{#if sortDir === 'asc'}
			<ArrowUpIcon class="h-3 w-3 text-red-700" />
		{:else}
			<ArrowDownIcon class="h-3 w-3 text-red-700" />
		{/if}
	{:else}
		<ArrowUpDownIcon class="h-3 w-3 opacity-40" />
	{/if}
{/snippet}

{#snippet taskCell(t: TruckAssignment)}
	{@const pill = taskPill(t)}
	{#if t.currentTask}
		<div class="flex flex-wrap items-center gap-2">
			{#if pill}
				<span class="{pillCls} {pill.cls}">
					{pill.label}
				</span>
			{/if}
			<Badge variant="secondary" class="font-mono">{t.currentTask.tripCode}</Badge>
			<span class="font-mono text-xs text-gray-500">
				{t.currentTask.totalBags.toLocaleString()} bags
			</span>
		</div>
		{#if t.currentTask.farms.length}
			<p class="mt-1 line-clamp-1 text-xs text-gray-500" title={t.currentTask.farms.join(', ')}>
				To {t.currentTask.farms.join(', ')}
			</p>
		{/if}
		{#if t.openTrips > 1}
			<p class="mt-0.5 text-[11px] text-gray-400">+{t.openTrips - 1} more open</p>
		{/if}
	{:else if pill}
		<span class="{pillCls} {pill.cls}">
			{pill.label}
		</span>
	{:else}
		<span class="text-xs text-gray-400">—</span>
	{/if}
{/snippet}

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- HEADER -->
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Logistics</p>
				<h1 class="mt-1 text-3xl font-bold tracking-tight text-gray-900">
					{activeTab === 'trucks' ? 'Trucks' : 'Truckers'}
				</h1>
				<p class="mt-1 text-sm text-gray-500">
					{activeTab === 'trucks'
						? 'Manage delivery trucks, their truckers and drivers, and what each truck is doing now.'
						: 'Manage the trucking companies that operate your trucks.'}
				</p>
			</div>
			{#if activeTab === 'trucks'}
				<div class="flex items-center gap-2">
					<div class="flex rounded-lg border border-gray-200 bg-white p-1">
						<button
							type="button"
							onclick={() => (viewMode = 'table')}
							class="flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors {viewMode ===
							'table'
								? 'bg-stone-100 text-gray-900'
								: 'text-gray-500 hover:text-gray-700'}"
							aria-label="Table view"
						>
							<ListIcon class="h-3.5 w-3.5" /> Table
						</button>
						<button
							type="button"
							onclick={() => (viewMode = 'grid')}
							class="flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors {viewMode ===
							'grid'
								? 'bg-stone-100 text-gray-900'
								: 'text-gray-500 hover:text-gray-700'}"
							aria-label="Grid view"
						>
							<LayoutGridIcon class="h-3.5 w-3.5" /> Grid
						</button>
					</div>
					<Button
						onclick={openAdd}
						class="h-10 rounded-lg bg-red-700 px-4 font-semibold text-white shadow-sm shadow-red-900/20 hover:bg-red-600 active:scale-[0.98]"
					>
						<PlusIcon class="mr-2 h-4 w-4" /> Add Truck
					</Button>
				</div>
			{/if}
		</div>

		<!-- TABS -->
		<div class="flex gap-1 border-b border-gray-200">
			<button
				type="button"
				onclick={() => (activeTab = 'trucks')}
				class="relative flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold transition-colors {activeTab ===
				'trucks'
					? 'text-red-700'
					: 'text-gray-500 hover:text-gray-700'}"
			>
				<TruckIcon class="h-4 w-4" />
				Trucks
				<span class="text-xs font-normal text-gray-400">({rows.length})</span>
				{#if activeTab === 'trucks'}
					<span class="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-red-700"></span>
				{/if}
			</button>
			<button
				type="button"
				onclick={() => (activeTab = 'truckers')}
				class="relative flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold transition-colors {activeTab ===
				'truckers'
					? 'text-red-700'
					: 'text-gray-500 hover:text-gray-700'}"
			>
				<BuildingIcon class="h-4 w-4" />
				Truckers
				<span class="text-xs font-normal text-gray-400">({truckersList.length})</span>
				{#if activeTab === 'truckers'}
					<span class="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-red-700"></span>
				{/if}
			</button>
		</div>

		{#if activeTab === 'trucks'}
			<!-- KPI CARDS -->
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
					<div class="flex items-start justify-between">
						<div>
							<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">
								Total Trucks
							</p>
							<p class="mt-2 text-3xl font-bold text-gray-900">{rows.length}</p>
						</div>
						<div class="rounded-lg bg-red-50 p-2 text-red-700">
							<TruckIcon class="h-5 w-5" />
						</div>
					</div>
					<p class="mt-2 text-xs text-gray-500">
						{assignedCount} with a driver
						{#if noTruckerCount > 0}
							· <span class="font-medium text-red-700">{noTruckerCount} without a trucker</span>
						{/if}
					</p>
				</div>
				<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
					<div class="flex items-start justify-between">
						<div>
							<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">Active</p>
							<p class="mt-2 text-3xl font-bold text-gray-900">{activeCount}</p>
						</div>
						<div class="rounded-lg bg-emerald-50 p-2 text-emerald-700">
							<CircleCheckIcon class="h-5 w-5" />
						</div>
					</div>
					<p class="mt-2 text-xs text-gray-500">
						<span class="font-medium text-sky-700">{onTripCount} on trip</span>
						· {availableCount} available
					</p>
				</div>
				<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
					<div class="flex items-start justify-between">
						<div>
							<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">
								Maintenance
							</p>
							<p class="mt-2 text-3xl font-bold text-gray-900">{maintenanceCount}</p>
						</div>
						<div class="rounded-lg bg-amber-50 p-2 text-amber-700">
							<WrenchIcon class="h-5 w-5" />
						</div>
					</div>
					<p class="mt-2 text-xs text-gray-500">Currently out of service</p>
				</div>
				<div class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
					<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">By Status</p>
					<div class="mt-3 space-y-2">
						{#each truckStatuses as s (s)}
							{@const count = statusCounts[s] ?? 0}
							{@const pct = rows.length ? (count / rows.length) * 100 : 0}
							<div class="flex items-center gap-2">
								<span class="w-24 shrink-0 font-mono text-[10px] font-semibold text-gray-600">
									{s}
								</span>
								<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100">
									<div
										class="h-full rounded-full transition-all duration-300 {statusBarClass(s)}"
										style="width: {pct}%"
									></div>
								</div>
								<span class="w-6 shrink-0 text-right text-xs font-semibold text-gray-700">
									{count}
								</span>
							</div>
						{/each}
					</div>
				</div>
			</div>

			<!-- CONTENT CARD -->
			<div class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
				<div class="border-b border-gray-100 p-4">
					<div class="flex flex-wrap items-center gap-2">
						<div class="relative min-w-[220px] flex-1 sm:max-w-xs">
							<SearchIcon
								class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
							/>
							<Input
								bind:value={search}
								placeholder="Search plate, trucker, driver, trip or farm…"
								class="h-10 rounded-lg border-gray-300 pl-9 {inputCls}"
								aria-label="Search trucks"
							/>
						</div>

						<Select.Root type="single" bind:value={statusFilter}>
							<Select.Trigger
								class="h-10 w-[140px] rounded-lg border-gray-300 text-sm"
								aria-label="Filter by status"
							>
								{statusFilter === 'all' ? 'All statuses' : statusFilter}
							</Select.Trigger>
							<Select.Content>
								<Select.Item value="all">All statuses</Select.Item>
								{#each truckStatuses as s (s)}
									<Select.Item value={s}>{s}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>

						<Select.Root type="single" bind:value={taskFilterValue}>
							<Select.Trigger
								class="h-10 w-[140px] rounded-lg border-gray-300 text-sm"
								aria-label="Filter by current task"
							>
								{#if taskFilter === 'all'}
									Any task
								{:else if taskFilter === 'ontrip'}
									On trip
								{:else if taskFilter === 'loading'}
									Loading
								{:else}
									Available
								{/if}
							</Select.Trigger>
							<Select.Content>
								<Select.Item value="all">Any task</Select.Item>
								<Select.Item value="ontrip">On trip</Select.Item>
								<Select.Item value="loading">Loading</Select.Item>
								<Select.Item value="available">Available</Select.Item>
							</Select.Content>
						</Select.Root>

						<Select.Root type="single" bind:value={truckerFilter}>
							<Select.Trigger
								class="h-10 w-[160px] rounded-lg border-gray-300 text-sm"
								aria-label="Filter by trucker"
							>
								<span class="truncate">
									{#if truckerFilter === 'all'}
										All truckers
									{:else if truckerFilter === 'none'}
										No trucker
									{:else}
										{truckerFilter}
									{/if}
								</span>
							</Select.Trigger>
							<Select.Content>
								<Select.Item value="all">All truckers</Select.Item>
								<Select.Item value="none">No trucker</Select.Item>
								{#each truckerNames as name (name)}
									<Select.Item value={name}>{name}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>

						<Select.Root type="single" bind:value={driverFilter}>
							<Select.Trigger
								class="h-10 w-[160px] rounded-lg border-gray-300 text-sm"
								aria-label="Filter by driver"
							>
								<span class="truncate">
									{#if driverFilter === 'all'}
										All drivers
									{:else if driverFilter === 'unassigned'}
										Unassigned
									{:else}
										{driverName(driverFilter) ?? 'Driver'}
									{/if}
								</span>
							</Select.Trigger>
							<Select.Content>
								<Select.Item value="all">All drivers</Select.Item>
								<Select.Item value="unassigned">Unassigned</Select.Item>
								{#each drivers as d (d.id)}
									<Select.Item value={String(d.id)}>{d.name}</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>

						<Select.Root type="single" bind:value={sortValue}>
							<Select.Trigger
								class="h-10 w-[170px] rounded-lg border-gray-300 text-sm"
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
							<Button
								variant="ghost"
								class="h-10 text-gray-600 hover:text-red-700"
								onclick={clearFilters}
							>
								<XIcon class="mr-1 h-4 w-4" /> Clear
							</Button>
						{/if}
					</div>
				</div>

				{#if viewMode === 'table'}
					<Table.Root>
						<Table.Header class="bg-stone-50">
							<Table.Row class="hover:bg-transparent">
								<Table.Head class={thCls}>
									<button
										type="button"
										onclick={() => toggleSort('plate')}
										class="inline-flex items-center gap-1 hover:text-gray-700"
										aria-sort={ariaSort('plate')}
									>
										Truck {@render sortIcon('plate')}
									</button>
								</Table.Head>
								<Table.Head class={thCls}>
									<button
										type="button"
										onclick={() => toggleSort('trucker')}
										class="inline-flex items-center gap-1 hover:text-gray-700"
										aria-sort={ariaSort('trucker')}
									>
										Trucker {@render sortIcon('trucker')}
									</button>
								</Table.Head>
								<Table.Head class="{thCls} hidden md:table-cell">Driver</Table.Head>
								<Table.Head class={thCls}>Current task</Table.Head>
								<Table.Head class={thCls}>
									<button
										type="button"
										onclick={() => toggleSort('status')}
										class="inline-flex items-center gap-1 hover:text-gray-700"
										aria-sort={ariaSort('status')}
									>
										Status {@render sortIcon('status')}
									</button>
								</Table.Head>
								<Table.Head class="{thCls} hidden xl:table-cell">
									<button
										type="button"
										onclick={() => toggleSort('capacity')}
										class="inline-flex items-center gap-1 hover:text-gray-700"
										aria-sort={ariaSort('capacity')}
									>
										Capacity {@render sortIcon('capacity')}
									</button>
								</Table.Head>
								<Table.Head class="w-24"><span class="sr-only">Actions</span></Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each paginated as t (t.id)}
								{@const dName = driverName(t.driverId)}
								<Table.Row
									class="group cursor-pointer transition-colors hover:bg-amber-50/40"
									tabindex={0}
									onclick={() => openTrips(t)}
									onkeydown={(e: KeyboardEvent) => {
										if (e.key === 'Enter' || e.key === ' ') {
											e.preventDefault();
											openTrips(t);
										}
									}}
								>
									<Table.Cell>
										<div class="flex flex-col">
											<span class="font-semibold text-gray-900">{t.plateNumber}</span>
											{#if dName}
												<span class="mt-0.5 text-xs text-gray-500 md:hidden">
													{dName}
												</span>
											{/if}
											{#if t.notes}
												<span class="mt-1 text-xs text-gray-500">{t.notes}</span>
											{/if}
										</div>
									</Table.Cell>

									<Table.Cell class="text-sm text-gray-700">
										{#if t.trucker}
											<div class="flex items-center gap-1.5">
												<BuildingIcon class="h-3.5 w-3.5 text-gray-400" />
												{t.trucker}
											</div>
										{:else}
											<span class="text-xs text-gray-400">No trucker</span>
										{/if}
									</Table.Cell>

									<Table.Cell class="hidden text-sm text-gray-700 md:table-cell">
										{#if dName}
											<div class="flex items-center gap-1.5">
												<UserIcon class="h-3.5 w-3.5 text-gray-400" />
												{dName}
											</div>
										{:else}
											<span class="text-xs text-gray-400">Unassigned</span>
										{/if}
									</Table.Cell>

									<Table.Cell>
										{@render taskCell(t)}
									</Table.Cell>

									<Table.Cell>
										<span class="{pillCls} font-mono {statusBadgeClass(t.status)}">
											{t.status}
										</span>
									</Table.Cell>

									<Table.Cell class="hidden text-sm text-gray-700 xl:table-cell">
										<span class="inline-flex items-center gap-1">
											<GaugeIcon class="h-3.5 w-3.5 text-gray-400" />
											{(t.capacity ?? 0).toLocaleString()}
										</span>
									</Table.Cell>

									<Table.Cell>
										<div class="flex justify-end gap-1 opacity-60 group-hover:opacity-100">
											<Button
												variant="ghost"
												size="icon"
												class="h-8 w-8 text-gray-500 hover:bg-amber-100 hover:text-amber-800"
												aria-label="Edit {t.plateNumber}"
												onclick={(e: MouseEvent) => {
													e.stopPropagation();
													openEdit(t);
												}}
											>
												<PencilIcon class="h-4 w-4" />
											</Button>
											<Button
												variant="ghost"
												size="icon"
												class="h-8 w-8 text-gray-500 hover:bg-red-100 hover:text-red-700"
												aria-label="Delete {t.plateNumber}"
												onclick={(e: MouseEvent) => {
													e.stopPropagation();
													askDelete(t);
												}}
											>
												<Trash2Icon class="h-4 w-4" />
											</Button>
										</div>
									</Table.Cell>
								</Table.Row>
							{:else}
								<Table.Row class="hover:bg-transparent">
									<Table.Cell colspan={7} class="py-16">
										<div class="mx-auto flex max-w-sm flex-col items-center text-center">
											<div
												class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
											>
												<InboxIcon class="h-6 w-6" />
											</div>
											{#if hasFilters}
												<p class="font-semibold text-gray-900">No matching trucks</p>
												<p class="mt-1 text-sm text-gray-500">
													Try adjusting your search or filters.
												</p>
												<Button variant="outline" class="mt-4" onclick={clearFilters}>
													Clear filters
												</Button>
											{:else}
												<p class="font-semibold text-gray-900">No trucks yet</p>
												<p class="mt-1 text-sm text-gray-500">
													Add your first truck to get started.
												</p>
												<Button
													class="mt-4 bg-red-700 text-white hover:bg-red-600"
													onclick={openAdd}
												>
													<PlusIcon class="mr-2 h-4 w-4" /> Add Truck
												</Button>
											{/if}
										</div>
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				{:else}
					<div class="p-4">
						{#if paginated.length === 0}
							<div class="flex flex-col items-center py-16 text-center">
								<div
									class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
								>
									<InboxIcon class="h-6 w-6" />
								</div>
								{#if hasFilters}
									<p class="font-semibold text-gray-900">No matching trucks</p>
									<p class="mt-1 text-sm text-gray-500">Try adjusting your search or filters.</p>
									<Button variant="outline" class="mt-4" onclick={clearFilters}>
										Clear filters
									</Button>
								{:else}
									<p class="font-semibold text-gray-900">No trucks yet</p>
									<p class="mt-1 text-sm text-gray-500">Add your first truck to get started.</p>
									<Button class="mt-4 bg-red-700 text-white hover:bg-red-600" onclick={openAdd}>
										<PlusIcon class="mr-2 h-4 w-4" /> Add Truck
									</Button>
								{/if}
							</div>
						{:else}
							<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
								{#each paginated as t (t.id)}
									{@const dName = driverName(t.driverId)}
									<div
										class="group relative cursor-pointer rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
										role="button"
										tabindex={0}
										onclick={() => openTrips(t)}
										onkeydown={(e: KeyboardEvent) => {
											if (e.key === 'Enter' || e.key === ' ') {
												e.preventDefault();
												openTrips(t);
											}
										}}
									>
										<div class="flex items-start justify-between gap-2">
											<div class="min-w-0 flex-1">
												<div class="flex flex-wrap items-center gap-1.5">
													<span class="text-sm font-bold text-gray-900">{t.plateNumber}</span>
													<span
														class="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ring-1 ring-inset {statusBadgeClass(
															t.status
														)}"
													>
														{t.status}
													</span>
												</div>

												<p class="mt-1 flex items-center gap-1 text-xs text-gray-500">
													<BuildingIcon class="h-3 w-3 shrink-0" />
													{t.trucker || 'No trucker'}
												</p>
												<p class="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
													<UserIcon class="h-3 w-3 shrink-0" />
													{dName ?? 'Unassigned'}
												</p>
											</div>
											<div class="flex gap-0.5 opacity-60 group-hover:opacity-100">
												<Button
													variant="ghost"
													size="icon"
													class="h-7 w-7 text-gray-500 hover:bg-amber-100 hover:text-amber-800"
													aria-label="Edit {t.plateNumber}"
													onclick={(e: MouseEvent) => {
														e.stopPropagation();
														openEdit(t);
													}}
												>
													<PencilIcon class="h-3.5 w-3.5" />
												</Button>
												<Button
													variant="ghost"
													size="icon"
													class="h-7 w-7 text-gray-500 hover:bg-red-100 hover:text-red-700"
													aria-label="Delete {t.plateNumber}"
													onclick={(e: MouseEvent) => {
														e.stopPropagation();
														askDelete(t);
													}}
												>
													<Trash2Icon class="h-3.5 w-3.5" />
												</Button>
											</div>
										</div>

										<div class="mt-4 space-y-3 border-t border-gray-100 pt-3">
											<div>
												<p
													class="mb-1 flex items-center gap-1 text-[10px] font-semibold tracking-wider text-gray-400 uppercase"
												>
													<RouteIcon class="h-3 w-3" /> Current task
												</p>
												{@render taskCell(t)}
											</div>
											<div>
												<p class="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">
													Capacity
												</p>
												<p class="mt-0.5 text-sm font-bold text-gray-900">
													{(t.capacity ?? 0).toLocaleString()}
												</p>
											</div>
										</div>
									</div>
								{/each}
							</div>
						{/if}
					</div>
				{/if}

				<!-- Pagination -->
				{#if rows.length > 0}
					<div
						class="flex flex-col gap-3 border-t border-gray-100 bg-stone-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="flex flex-wrap items-center gap-4 text-xs text-gray-500">
							<span>
								Showing
								<span class="font-semibold text-gray-700">
									{filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
								</span>
								–
								<span class="font-semibold text-gray-700">
									{Math.min(currentPage * pageSize, filtered.length)}
								</span>
								of <span class="font-semibold text-gray-700">{filtered.length}</span>
								{filtered.length === 1 ? 'truck' : 'trucks'}
								{#if filtered.length !== rows.length}
									<span class="text-gray-400">(filtered from {rows.length})</span>
								{/if}
							</span>
							<div class="flex items-center gap-2">
								<span class="text-gray-400">Rows per page</span>
								<Select.Root type="single" bind:value={pageSizeRaw}>
									<Select.Trigger
										class="h-8 w-[72px] rounded-md border-gray-300 text-xs"
										aria-label="Rows per page"
									>
										{pageSizeRaw}
									</Select.Trigger>
									<Select.Content>
										<Select.Item value="10">10</Select.Item>
										<Select.Item value="15">15</Select.Item>
										<Select.Item value="20">20</Select.Item>
									</Select.Content>
								</Select.Root>
							</div>
						</div>
						<div class="flex items-center gap-2">
							<Button
								variant="outline"
								size="icon"
								class="h-8 w-8 rounded-md border-gray-300"
								disabled={currentPage <= 1}
								onclick={() => goToPage(currentPage - 1)}
								aria-label="Previous page"
							>
								<ChevronLeftIcon class="h-4 w-4" />
							</Button>
							<span class="min-w-[80px] text-center text-xs font-medium text-gray-700">
								Page {currentPage} of {totalPages}
							</span>
							<Button
								variant="outline"
								size="icon"
								class="h-8 w-8 rounded-md border-gray-300"
								disabled={currentPage >= totalPages}
								onclick={() => goToPage(currentPage + 1)}
								aria-label="Next page"
							>
								<ChevronRightIcon class="h-4 w-4" />
							</Button>
						</div>
					</div>
				{/if}
			</div>
		{:else}
			<TruckersTab truckers={truckersList} />
		{/if}
	</div>
</div>

<TruckFormDialog
	bind:open={formOpen}
	truck={editingTruck}
	{drivers}
	trucks={rows}
	{truckerNames}
	onsave={handleSave}
/>
<DeleteTruckDialog bind:open={deleteOpen} truck={deleteTarget} onconfirm={confirmDelete} />

<!-- Trip history side drawer -->
<TruckTripsDrawer bind:open={tripsOpen} truck={tripsTruck} />
