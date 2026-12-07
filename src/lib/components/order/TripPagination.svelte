<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { ChevronLeftIcon, ChevronRightIcon } from '@lucide/svelte';

	let {
		total,
		currentPage,
		totalPages,
		pageSize,
		pageSizeRaw = $bindable('10'),
		noun = 'trips',
		ongoto
	}: {
		total: number;
		currentPage: number;
		totalPages: number;
		pageSize: number;
		pageSizeRaw?: string;
		noun?: string;
		ongoto: (page: number) => void;
	} = $props();
</script>

<div
	class="flex flex-col gap-3 border-t border-gray-100 bg-stone-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
>
	<div class="flex flex-wrap items-center gap-4 text-xs text-gray-500">
		<span>
			Showing
			<span class="font-semibold text-gray-700">{(currentPage - 1) * pageSize + 1}</span>
			–
			<span class="font-semibold text-gray-700">{Math.min(currentPage * pageSize, total)}</span>
			of <span class="font-semibold text-gray-700">{total}</span>
			{noun}
			trips
		</span>
		<div class="flex items-center gap-2">
			<span class="text-gray-400">Rows per page</span>
			<Select.Root type="single" bind:value={pageSizeRaw}>
				<Select.Trigger
					class="h-8 w-[72px] rounded-md border-gray-300 bg-white text-xs"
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
			class="h-8 w-8 rounded-md border-gray-300 bg-white"
			disabled={currentPage <= 1}
			onclick={() => ongoto(currentPage - 1)}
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
			class="h-8 w-8 rounded-md border-gray-300 bg-white"
			disabled={currentPage >= totalPages}
			onclick={() => ongoto(currentPage + 1)}
			aria-label="Next page"
		>
			<ChevronRightIcon class="h-4 w-4" />
		</Button>
	</div>
</div>
