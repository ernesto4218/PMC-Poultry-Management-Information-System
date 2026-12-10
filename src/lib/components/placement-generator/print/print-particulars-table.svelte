<script lang="ts">
	import type { BlockDisplays } from '../particulars-table.svelte';
	import PrintBlockTable from './print-block-table.svelte';

	let {
		memory,
		particulars,
		vitamins = [],
		vitaminsCategory = null,
		dateSet = '',
		birdcount = 0,
		loading = false,
		error = null,
		blockDisplays = {}
	}: {
		memory?: any;
		particulars?: any;
		vitamins?: any[];
		vitaminsCategory?: string | null;
		dateSet?: string;
		birdcount?: number;
		loading?: boolean;
		error?: string | null;
		blockDisplays?: BlockDisplays;
	} = $props();

	const blocks = $derived(particulars?.blocks ?? []);
	const itemCount = $derived(memory?.items?.length ?? 0);

	const visibleBlocks = $derived(
		blocks.filter((b: any) => b.items.length > 0 || b.key === 'brooding')
	);

	const emptyMessage = $derived(
		loading && !memory
			? 'Loading particulars...'
			: error
				? error
				: !memory
					? 'No particulars memory linked.'
					: !itemCount || !blocks.length
						? 'This memory has no items yet.'
						: null
	);
</script>

<div class="flex w-full min-w-0 flex-col gap-2">
	{#if emptyMessage}
		<p class="px-3 py-8 text-center text-[9px] text-gray-500">{emptyMessage}</p>
	{:else}
		{#each visibleBlocks as block (block.key)}
			<PrintBlockTable
				{block}
				{vitamins}
				{vitaminsCategory}
				{dateSet}
				{birdcount}
				midVolume={particulars.midVolume}
				{blockDisplays}
			/>
		{/each}
	{/if}
</div>
