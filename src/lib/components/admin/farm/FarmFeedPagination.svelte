<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedPagination.svelte -->
<script lang="ts">
	import { ChevronLeftIcon, ChevronRightIcon } from '@lucide/svelte';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';

	let {
		pageSizeRaw = $bindable('10'),
		currentPage,
		totalPages,
		pageSize,
		filteredCount,
		totalCount,
		onpage
	}: {
		pageSizeRaw: string;
		currentPage: number;
		totalPages: number;
		pageSize: number;
		filteredCount: number;
		totalCount: number;
		onpage: (page: number) => void;
	} = $props();
</script>

<div
	class="flex flex-col gap-3 border-t border-gray-100 bg-stone-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
>
	<div class="flex flex-wrap items-center gap-4 text-xs text-gray-500">
		<span>
			Showing
			<span class="font-semibold text-gray-700">
				{filteredCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}
			</span>
			–
			<span class="font-semibold text-gray-700">
				{Math.min(currentPage * pageSize, filteredCount)}
			</span>
			of
			<span class="font-semibold text-gray-700">{filteredCount}</span>
			{filteredCount === 1 ? 'farm' : 'farms'}
			{#if filteredCount !== totalCount}
				<span class="text-gray-400">(filtered from {totalCount})</span>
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
			onclick={() => onpage(currentPage - 1)}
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
			onclick={() => onpage(currentPage + 1)}
			aria-label="Next page"
		>
			<ChevronRightIcon class="h-4 w-4" />
		</Button>
	</div>
</div>
