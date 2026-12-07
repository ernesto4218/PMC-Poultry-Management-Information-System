<script lang="ts">
	import { formatNumber } from '#lib/utils/format.ts';

	let {
		batch,
		farm,
		volume = 0,
		birdcount = 0
	}: {
		batch: any;
		farm: any;
		volume?: number;
		birdcount?: number;
	} = $props();

	$effect(() => {
		console.log(batch);
	});
</script>

<header class="flex w-full items-center justify-between gap-3 border-b border-stone-300 pb-1.5">
	<!-- Company -->
	<div class="flex min-w-0 items-center gap-2">
		<img
			src="/company_logo.png"
			alt="Puting Manok Corporation logo"
			class="size-9 shrink-0 object-contain"
		/>

		<div class="min-w-0 leading-tight">
			<p class="text-[11px] font-bold tracking-wide text-stone-900">PUTING MANOK CORPORATION</p>
			<p class="text-[8px] tracking-widest text-stone-600 uppercase">Poultry Department</p>
			<p class="truncate text-[7px] text-stone-500">
				National Road, Brgy. Culo, Purok Society One, Molave, Zamboanga del Sur
			</p>
		</div>
	</div>

	<!-- Batch Information -->
	<div class="flex shrink-0 flex-col items-end gap-0.5 text-[8px] leading-tight text-stone-600">
		<p>
			<span class="font-semibold text-stone-900">{farm?.name ?? '—'}</span>
			<span>· {farm?.code ?? '—'}</span>
			{#if farm?.type}
				<span>· {farm.type}</span>
			{/if}
		</p>

		<p>
			Batch
			<span class="font-mono font-semibold text-stone-900">
				{batch?.batchNumber ?? '—'}
			</span>
			{#if batch?.dateSet}
				<span
					>· Set {new Date(batch.dateSet).toLocaleDateString('en-PH', {
						year: 'numeric',
						month: 'short',
						day: 'numeric'
					})}</span
				>
			{/if}
		</p>

		<p class="flex items-center gap-2 tabular-nums">
			<span>
				Vol <b class="font-semibold text-stone-900">{formatNumber(volume)}</b>
			</span>
			<span class="text-stone-300">|</span>
			<span>
				Birds <b class="font-semibold text-stone-900">{formatNumber(birdcount)}</b>
			</span>
		</p>

		{#if farm?.address}
			<p class="max-w-[280px] truncate text-[7px] text-stone-500">
				{farm.address}
			</p>
		{/if}
	</div>
</header>
