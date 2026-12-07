<script lang="ts">
	// @ts-nocheck
	import { formatNumber, formatDateShort, toTitle } from '#lib/utils/format.ts';
	import TypeBadge from './type-badge.svelte';

	let { batch, farm }: { batch: any; farm: any } = $props();
</script>

{#snippet field(label: string, value: string, mono = false)}
	<div class="min-w-0">
		<dt class="text-[9px] font-semibold tracking-wider text-stone-700 uppercase">{label}</dt>
		<dd
			class="truncate text-xs text-stone-800 {mono ? 'font-mono text-[11px] text-stone-600' : ''}"
			title={value}
		>
			{value || '—'}
		</dd>
	</div>
{/snippet}

<section
	aria-labelledby="batch-details-title"
	class="overflow-hidden rounded-lg border border-stone-200 bg-white"
>
	<!-- ===================== HEADER ===================== -->
	<div
		class="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2"
	>
		<div class="flex min-w-0 items-center gap-2">
			<h2 id="batch-details-title" class="truncate text-xs font-semibold text-stone-900">
				{batch.batchNumber}
			</h2>
			<TypeBadge type={farm.type} />
		</div>

		<div class="flex items-center gap-3 text-xs tabular-nums">
			<span class="text-stone-500">
				<span class="text-[10px] tracking-wider uppercase">Volume</span>
				<span class="ml-1 font-semibold text-stone-900">{formatNumber(batch.volume)}</span>
			</span>
			<span class="h-3 w-px bg-stone-200"></span>
			<span class="text-stone-500">
				<span class="text-[10px] tracking-wider uppercase">Date set</span>
				<span class="ml-1 font-semibold text-stone-900">{formatDateShort(batch.dateSet)}</span>
			</span>
		</div>
	</div>

	<!-- ===================== DETAILS ===================== -->
	<dl class="grid grid-cols-2 gap-x-6 gap-y-2.5 px-3 py-2.5 sm:grid-cols-3 lg:grid-cols-4">
		{@render field('Farm', `${farm.name} (${farm.code})`)}
		{@render field('Address', toTitle(farm.address))}
		{@render field('Batch ID', String(batch.id), true)}
		{@render field('Farm ID', String(farm.id), true)}
	</dl>
</section>
