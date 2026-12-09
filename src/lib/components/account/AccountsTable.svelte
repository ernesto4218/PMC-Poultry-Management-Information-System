<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { type Account, isAdminRole } from '#lib/types/accounts.ts';
	import {
		PlusIcon,
		PencilIcon,
		Trash2Icon,
		InboxIcon,
		ShieldCheckIcon,
		MailCheckIcon,
		MailXIcon,
		ArrowUpIcon,
		ArrowDownIcon,
		ArrowUpDownIcon
	} from '@lucide/svelte';

	type SortKey = 'name' | 'email' | 'role' | 'created';

	type Props = {
		paginated: Account[];
		thCls: string;
		sortKey: SortKey;
		sortDir: 'asc' | 'desc';
		currentUserId: string;
		hasFilters: boolean;
		onedit: (a: Account) => void;
		ondelete: (a: Account) => void;
		ontogglesort: (k: SortKey) => void;
		onclearsort: () => void;
		onClearFilters: () => void;
		onAdd: () => void;
		ariaSort: (k: SortKey) => 'ascending' | 'descending' | 'none';
		sortIcon: (k: SortKey) => boolean;
	};

	let {
		paginated,
		thCls,
		sortKey,
		sortDir,
		currentUserId,
		hasFilters,
		onedit,
		ondelete,
		ontogglesort,
		onClearFilters,
		onAdd,
		ariaSort,
		sortIcon
	}: Props = $props();

	const roleStyles: Record<string, string> = {
		Admin: 'bg-red-50 text-red-700 ring-red-200',
		Manager: 'bg-amber-50 text-amber-700 ring-amber-200',
		User: 'bg-blue-50 text-blue-700 ring-blue-200'
	};
	function roleClass(r: string) {
		return roleStyles[r] ?? 'bg-gray-100 text-gray-600 ring-gray-200';
	}

	function fmtDate(d: Date | string) {
		return new Date(d).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}
</script>

{#snippet sortIconSnippet(key: SortKey)}
	{#if sortKey === key}
		{#if sortDir === 'asc'}
			<ArrowUpIcon class="h-3 w-3" />
		{:else}
			<ArrowDownIcon class="h-3 w-3" />
		{/if}
	{:else}
		<ArrowUpDownIcon class="h-3 w-3 opacity-40" />
	{/if}
{/snippet}

<Table.Root>
	<Table.Header class="bg-stone-50">
		<Table.Row class="hover:bg-transparent">
			<Table.Head class={thCls}>
				<button
					type="button"
					onclick={() => ontogglesort('name')}
					class="inline-flex items-center gap-1 hover:text-gray-700"
					aria-sort={ariaSort('name')}
				>
					Account {@render sortIconSnippet('name')}
				</button>
			</Table.Head>
			<Table.Head class={thCls}>
				<button
					type="button"
					onclick={() => ontogglesort('role')}
					class="inline-flex items-center gap-1 hover:text-gray-700"
					aria-sort={ariaSort('role')}
				>
					Role {@render sortIconSnippet('role')}
				</button>
			</Table.Head>
			<Table.Head class="{thCls} hidden md:table-cell">Email</Table.Head>
			<Table.Head class="{thCls} hidden lg:table-cell">Verified</Table.Head>
			<Table.Head class="{thCls} hidden lg:table-cell">Created</Table.Head>
			<Table.Head class="w-24"><span class="sr-only">Actions</span></Table.Head>
		</Table.Row>
	</Table.Header>
	<Table.Body>
		{#each paginated as a (a.id)}
			{@const isSelf = a.id === currentUserId}
			<Table.Row class="group transition-colors hover:bg-amber-50/40">
				<Table.Cell>
					<div class="flex items-center gap-2">
						<div
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-800"
						>
							{a.name.slice(0, 1).toUpperCase()}
						</div>
						<div class="flex min-w-0 flex-col">
							<span class="truncate font-semibold text-gray-900">
								{a.name}
								{#if isSelf}
									<span class="ml-1 text-[10px] font-medium text-gray-400">(you)</span>
								{/if}
							</span>
						</div>
					</div>
				</Table.Cell>
				<Table.Cell>
					<span
						class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-inset {roleClass(
							a.role
						)}"
					>
						{#if isAdminRole(a.role)}
							<ShieldCheckIcon class="h-3 w-3" />
						{/if}
						{a.role || 'User'}
					</span>
				</Table.Cell>
				<Table.Cell class="hidden text-sm text-gray-700 md:table-cell">{a.email}</Table.Cell>
				<Table.Cell class="hidden lg:table-cell">
					{#if a.emailVerified}
						<span class="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
							<MailCheckIcon class="h-3.5 w-3.5" /> Verified
						</span>
					{:else}
						<span class="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
							<MailXIcon class="h-3.5 w-3.5" /> Unverified
						</span>
					{/if}
				</Table.Cell>
				<Table.Cell class="hidden text-xs text-gray-500 lg:table-cell">
					{fmtDate(a.createdAt)}
				</Table.Cell>
				<Table.Cell>
					<div class="flex justify-end gap-1 opacity-60 group-hover:opacity-100">
						<Button
							variant="ghost"
							size="icon"
							class="h-8 w-8 text-gray-500 hover:bg-amber-100 hover:text-amber-800"
							aria-label="Edit {a.email}"
							onclick={() => onedit(a)}
						>
							<PencilIcon class="h-4 w-4" />
						</Button>
						<Button
							variant="ghost"
							size="icon"
							class="h-8 w-8 text-gray-500 hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
							aria-label="Delete {a.email}"
							disabled={isSelf}
							title={isSelf ? "You can't delete your own account." : 'Delete account'}
							onclick={() => ondelete(a)}
						>
							<Trash2Icon class="h-4 w-4" />
						</Button>
					</div>
				</Table.Cell>
			</Table.Row>
		{:else}
			<Table.Row class="hover:bg-transparent">
				<Table.Cell colspan={6} class="py-16">
					<div class="mx-auto flex max-w-sm flex-col items-center text-center">
						<div
							class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
						>
							<InboxIcon class="h-6 w-6" />
						</div>
						{#if hasFilters}
							<p class="font-semibold text-gray-900">No matching accounts</p>
							<p class="mt-1 text-sm text-gray-500">Try adjusting your search or filters.</p>
							<Button variant="outline" class="mt-4" onclick={onClearFilters}>Clear filters</Button>
						{:else}
							<p class="font-semibold text-gray-900">No accounts yet</p>
							<p class="mt-1 text-sm text-gray-500">Create the first account to get started.</p>
							<Button class="mt-4 bg-red-700 text-white hover:bg-red-600" onclick={onAdd}>
								<PlusIcon class="mr-2 h-4 w-4" /> Add Account
							</Button>
						{/if}
					</div>
				</Table.Cell>
			</Table.Row>
		{/each}
	</Table.Body>
</Table.Root>
