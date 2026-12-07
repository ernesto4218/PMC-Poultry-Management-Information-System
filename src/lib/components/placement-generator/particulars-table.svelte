<script lang="ts">
	import ClipboardList from '@lucide/svelte/icons/clipboard-list';
	import BlockTable from './BlockTable.svelte';
	import { formatNumber, formatPerChick } from '#lib/utils/format.ts';

	let {
		memory,
		particulars,
		vitamins = [],
		vitaminsCategory = null,
		dateSet,
		birdcount,
		loading = false,
		error = null
	}: {
		memory: any;
		particulars: any;
		vitamins?: any[];
		vitaminsCategory?: string | null;
		dateSet: string;
		birdcount: number;
		loading?: boolean;
		error?: string | null;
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

<section class="w-full overflow-hidden">
	<!-- ===================== CONTENT ===================== -->
	{#if emptyMessage}
		<p class="px-3 py-8 text-center text-xs text-stone-500">{emptyMessage}</p>
	{:else}
		<div class="flex flex-col gap-3 bg-stone-50/60">
			{#each visibleBlocks as block (block.key)}
				<div class="min-w-0 overflow-hidden rounded-lg border border-stone-200 bg-white">
					<BlockTable
						{block}
						{vitamins}
						{vitaminsCategory}
						{dateSet}
						{birdcount}
						midVolume={particulars.midVolume}
					/>
				</div>
			{/each}
		</div>
	{/if}
</section>
