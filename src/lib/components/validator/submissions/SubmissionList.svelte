<script lang="ts">
	import { goto } from '$app/navigation';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import SubmissionListItem from './SubmissionListItem.svelte';
	import EmptyState from './EmptyState.svelte';

	let {
		items,
		status,
		selectedId,
		q = $bindable(),
		isAdmin,
		ownerLabel,
		fmt,
		linkFn
	}: {
		items: any[];
		status: string;
		selectedId?: string;
		q: string;
		isAdmin: boolean;
		ownerLabel: (o: any) => string;
		fmt: (d: any) => string;
		linkFn: (opts?: any) => string;
	} = $props();

	const TABS = [
		{ value: 'all', label: 'All' },
		{ value: 'draft', label: 'Drafts' },
		{ value: 'submitted', label: 'Submitted' }
	];
</script>

<div class="mb-3 space-y-3">
	<Tabs.Root value={status} onValueChange={(v) => goto(linkFn({ status: v }))}>
		<Tabs.List class="w-full rounded-full bg-muted p-1">
			{#each TABS as tab}
				<Tabs.Trigger
					value={tab.value}
					class="flex-1 rounded-full text-sm font-medium data-[state=active]:bg-red-600 data-[state=active]:text-white data-[state=active]:shadow-sm"
				>
					{tab.label}
				</Tabs.Trigger>
			{/each}
		</Tabs.List>
	</Tabs.Root>

	<Input
		type="search"
		bind:value={q}
		placeholder={isAdmin ? 'Search farm, user or address' : 'Search farm or address'}
		aria-label="Search submissions"
		class="h-11  motion-preset-slide-up rounded-lg bg-white"
	/>
</div>

{#if items.length === 0}
	<EmptyState {q} />
{:else}
	<ul class="space-y-2">
		{#each items as item (item.id)}
			<li>
				<SubmissionListItem
					{item}
					href={linkFn({ id: item.id })}
					active={selectedId === item.id}
					{isAdmin}
					{ownerLabel}
					{fmt}
				/>
			</li>
		{/each}
	</ul>
{/if}
