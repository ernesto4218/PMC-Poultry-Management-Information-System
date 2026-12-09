<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as Table from '#lib/components/ui/table/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { userRoles, type Account } from '#lib/types/accounts.ts';
	import {
		PlusIcon,
		SearchIcon,
		PencilIcon,
		Trash2Icon,
		InboxIcon,
		XIcon,
		ChevronLeftIcon,
		ChevronRightIcon,
		ShieldCheckIcon,
		MailCheckIcon,
		MailXIcon,
		UsersIcon,
		ListIcon,
		LayoutGridIcon,
		ArrowUpDownIcon,
		ArrowUpIcon,
		ArrowDownIcon
	} from '@lucide/svelte';
	import AccountFormDialog from '#lib/components/account/AccountFormDialog.svelte';
	import DeleteAccountDialog from '#lib/components/account/DeleteAccountDialog.svelte';
	import AccountStats from '#lib/components/account/AccountStats.svelte';
	import AccountsTable from '#lib/components/account/AccountsTable.svelte';
	import AccountsGrid from '#lib/components/account/AccountsGrid.svelte';

	type SortKey = 'name' | 'email' | 'role' | 'created';

	// @ts-ignore
	let { data } = $props<{ data: { accounts: Account[]; currentUserId: string } }>();

	let rows = $state<Account[]>(data.accounts ?? []);
	const currentUserId = data.currentUserId;

	let search = $state('');
	let roleFilter = $state('all');
	let verifiedFilter = $state<'all' | 'verified' | 'unverified'>('all');
	let viewMode = $state<'table' | 'grid'>('table');
	let sortValue = $state<string>('name-asc');

	const sortKey = $derived(sortValue.split('-')[0] as SortKey);
	const sortDir = $derived(sortValue.split('-')[1] === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc';

	let pageSizeRaw = $state('10');
	let page = $state(1);
	const pageSize = $derived(Number(pageSizeRaw));

	let formOpen = $state(false);
	let editingAccount = $state<Account | null>(null);
	let deleteOpen = $state(false);
	let deleteTarget = $state<Account | null>(null);

	// ---- Filters ----
	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		const result = rows.filter((r) => {
			const matchesSearch =
				!q || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q);
			if (!matchesSearch) return false;
			if (roleFilter !== 'all' && r.role !== roleFilter) return false;
			if (verifiedFilter === 'verified' && !r.emailVerified) return false;
			if (verifiedFilter === 'unverified' && r.emailVerified) return false;
			return true;
		});

		result.sort((a, b) => {
			let cmp = 0;
			switch (sortKey) {
				case 'name':
					cmp = a.name.localeCompare(b.name);
					break;
				case 'email':
					cmp = a.email.localeCompare(b.email);
					break;
				case 'role':
					cmp = (a.role ?? '').localeCompare(b.role ?? '');
					break;
				case 'created':
					cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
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
		void roleFilter;
		void verifiedFilter;
		void pageSizeRaw;
		void sortValue;
		page = 1;
	});

	const hasFilters = $derived(
		search.trim() !== '' || roleFilter !== 'all' || verifiedFilter !== 'all'
	);

	// ---- Sorting helpers ----
	function toggleSort(key: SortKey) {
		if (sortKey === key) sortValue = `${key}-${sortDir === 'asc' ? 'desc' : 'asc'}`;
		else sortValue = `${key}-asc`;
	}
	function sortLabel(v: string): string {
		const map: Record<string, string> = {
			'name-asc': 'Name (A–Z)',
			'name-desc': 'Name (Z–A)',
			'email-asc': 'Email (A–Z)',
			'email-desc': 'Email (Z–A)',
			'role-asc': 'Role (A–Z)',
			'role-desc': 'Role (Z–A)',
			'created-asc': 'Oldest first',
			'created-desc': 'Newest first'
		};
		return map[v] ?? v;
	}
	function ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
		if (sortKey !== key) return 'none';
		return sortDir === 'asc' ? 'ascending' : 'descending';
	}

	// ---- Actions ----
	function openAdd() {
		editingAccount = null;
		formOpen = true;
	}
	function openEdit(a: Account) {
		editingAccount = a;
		formOpen = true;
	}
	function goToPage(p: number) {
		page = Math.max(1, Math.min(p, totalPages));
	}
	function clearFilters() {
		search = '';
		roleFilter = 'all';
		verifiedFilter = 'all';
	}

	async function handleSave(payload: {
		mode: 'create' | 'edit';
		id?: string;
		name: string;
		email: string;
		password: string;
		role: string;
	}) {
		const isEdit = payload.mode === 'edit' && !!payload.id;
		const res = await fetch('/api/accounts', {
			method: isEdit ? 'PUT' : 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload)
		});
		const result = await res.json();
		if (!res.ok) throw new Error(result.error || 'Failed to save the account.');

		const saved: Account = result.account;
		rows = isEdit ? rows.map((r) => (r.id === saved.id ? saved : r)) : [...rows, saved];
		toast.success(`${isEdit ? 'Updated' : 'Created'} ${saved.email}`);
	}

	function askDelete(a: Account) {
		deleteTarget = a;
		deleteOpen = true;
	}

	async function confirmDelete() {
		if (!deleteTarget) return;
		const removed = deleteTarget;
		try {
			const res = await fetch(`/api/accounts/delete/${removed.id}`, { method: 'DELETE' });
			const result = await res.json();
			if (!res.ok) throw new Error(result.error || 'Failed to delete the account.');
			rows = rows.filter((r) => r.id !== removed.id);
			deleteOpen = false;
			toast.success(`Deleted ${removed.email}`);
		} catch (err: any) {
			toast.error(err.message || 'Could not delete the account.');
		}
	}

	const inputCls = 'focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-0';
	const thCls = 'text-xs font-semibold tracking-wide text-gray-500 uppercase';
</script>

<svelte:head>
	<title>Accounts | Puting Manok Corporation</title>
</svelte:head>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- HEADER -->
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">System</p>
				<h1 class="mt-1 text-3xl font-bold tracking-tight text-gray-900">Accounts</h1>
				<p class="mt-1 text-sm text-gray-500">
					Create accounts and assign roles. Credentials are managed by Admin.
				</p>
			</div>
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
					<PlusIcon class="mr-2 h-4 w-4" /> Add Account
				</Button>
			</div>
		</div>

		<!-- KPI CARDS -->
		<AccountStats {rows} />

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
							placeholder="Search name or email…"
							class="h-10 rounded-lg border-gray-300 pl-9 {inputCls}"
							aria-label="Search accounts"
						/>
					</div>

					<Select.Root type="single" bind:value={roleFilter}>
						<Select.Trigger class="h-10 w-[150px] rounded-lg border-gray-300 text-sm">
							{roleFilter === 'all' ? 'All roles' : roleFilter}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="all">All roles</Select.Item>
							{#each userRoles as r (r)}
								<Select.Item value={r}>{r}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>

					<Select.Root type="single" bind:value={verifiedFilter}>
						<Select.Trigger class="h-10 w-[160px] rounded-lg border-gray-300 text-sm">
							{#if verifiedFilter === 'all'}Any verification{:else if verifiedFilter === 'verified'}Verified{:else}Unverified{/if}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="all">Any verification</Select.Item>
							<Select.Item value="verified">Verified</Select.Item>
							<Select.Item value="unverified">Unverified</Select.Item>
						</Select.Content>
					</Select.Root>

					<Select.Root type="single" bind:value={sortValue}>
						<Select.Trigger class="h-10 w-[170px] rounded-lg border-gray-300 text-sm">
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
							<Select.Item value="name-asc">Name (A–Z)</Select.Item>
							<Select.Item value="name-desc">Name (Z–A)</Select.Item>
							<Select.Item value="email-asc">Email (A–Z)</Select.Item>
							<Select.Item value="email-desc">Email (Z–A)</Select.Item>
							<Select.Item value="role-asc">Role (A–Z)</Select.Item>
							<Select.Item value="role-desc">Role (Z–A)</Select.Item>
							<Select.Item value="created-desc">Newest first</Select.Item>
							<Select.Item value="created-asc">Oldest first</Select.Item>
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
				<AccountsTable
					{paginated}
					{thCls}
					{sortKey}
					{sortDir}
					{currentUserId}
					onedit={openEdit}
					ondelete={askDelete}
					ontogglesort={toggleSort}
					onclearsort={() => (sortValue = 'name-asc')}
					{ariaSort}
					sortIcon={(key) => sortKey === key && sortDir === 'asc'}
					{hasFilters}
					onClearFilters={clearFilters}
					onAdd={openAdd}
				/>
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
								<p class="font-semibold text-gray-900">No matching accounts</p>
								<p class="mt-1 text-sm text-gray-500">Try adjusting your search or filters.</p>
								<Button variant="outline" class="mt-4" onclick={clearFilters}>Clear filters</Button>
							{:else}
								<p class="font-semibold text-gray-900">No accounts yet</p>
								<p class="mt-1 text-sm text-gray-500">Create your first account to get started.</p>
								<Button class="mt-4 bg-red-700 text-white hover:bg-red-600" onclick={openAdd}>
									<PlusIcon class="mr-2 h-4 w-4" /> Add Account
								</Button>
							{/if}
						</div>
					{:else}
						<AccountsGrid {paginated} {currentUserId} onedit={openEdit} ondelete={askDelete} />
					{/if}
				</div>
			{/if}

			<!-- PAGINATION -->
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
							{filtered.length === 1 ? 'account' : 'accounts'}
							{#if filtered.length !== rows.length}
								<span class="text-gray-400">(filtered from {rows.length})</span>
							{/if}
						</span>
						<div class="flex items-center gap-2">
							<span class="text-gray-400">Rows per page</span>
							<Select.Root type="single" bind:value={pageSizeRaw}>
								<Select.Trigger class="h-8 w-[72px] rounded-md border-gray-300 text-xs">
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
	</div>
</div>

<AccountFormDialog
	bind:open={formOpen}
	account={editingAccount}
	accounts={rows}
	onsave={handleSave}
/>
<DeleteAccountDialog
	bind:open={deleteOpen}
	account={deleteTarget}
	{currentUserId}
	onconfirm={confirmDelete}
/>
