<script lang="ts">
	import * as Table from '#lib/components/ui/table/index.ts';
	import { ArrowUpIcon, ArrowDownIcon, ArrowUpDownIcon } from '@lucide/svelte';
	import { thCls, type SortDir, type SortKey } from '../dispatch-utils.ts';

	let {
		label,
		by,
		sortKey,
		sortDir,
		onsort,
		class: className = ''
	}: {
		label: string;
		by: SortKey;
		sortKey: SortKey;
		sortDir: SortDir;
		onsort: (key: SortKey) => void;
		class?: string;
	} = $props();

	const active = $derived(sortKey === by);
	const ariaSort = $derived(active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
</script>

<Table.Head class="{thCls} {className}" aria-sort={ariaSort}>
	<button
		type="button"
		onclick={() => onsort(by)}
		class="inline-flex items-center gap-1 hover:text-gray-700"
	>
		{label}
		{#if active}
			{#if sortDir === 'asc'}
				<ArrowUpIcon class="h-3 w-3 text-red-700" />
			{:else}
				<ArrowDownIcon class="h-3 w-3 text-red-700" />
			{/if}
		{:else}
			<ArrowUpDownIcon class="h-3 w-3 opacity-40" />
		{/if}
	</button>
</Table.Head>
