<script lang="ts">
	import Button from '#lib/components/ui/button/button.svelte';
	import Badge from '#lib/components/ui/badge/badge.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Download, Printer } from '@lucide/svelte';
	import { downloadElementAsPdf } from './download-pdf';
	import { fitToPage } from './print/fit-to-page';
	import PrintBatchDetails from './print/print-batch-details.svelte';
	import PrintParticularsTable from './print/print-particulars-table.svelte';
	import PrintFeedsSummary from './print/print-feeds-summary.svelte';
	import PrintNames from './print/print-names.svelte';
	import type { BlockDisplays } from './particulars-table.svelte';

	let {
		batch,
		farm,
		memory,
		memoryId,
		feeds,
		vitamins = [],
		vitaminsCategory = null,
		loading = false,
		error = null,
		blockDisplays = {},
		blockPerBirdGrand
	}: {
		batch: any;
		farm: any;
		memory?: any;
		memoryId?: string | number | null;
		feeds?: any;
		vitamins?: any[];
		vitaminsCategory?: string | null;
		loading?: boolean;
		error?: string | null;
		blockDisplays?: BlockDisplays;
		blockPerBirdGrand: number;
	} = $props();

	const volume = $derived(batch?.volume ?? 0);
	const birdcount = $derived(batch?.volume ?? 0);

	const canPrint = $derived(!!batch && !!farm && !!memoryId && !loading && !error);

	let downloading = $state(false);

	const printedAt = $derived(
		new Date().toLocaleString('en-PH', {
			timeZone: 'Asia/Manila',
			year: 'numeric',
			month: 'long',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit',
			hour12: true
		})
	);

	// Long bond paper, same size as the @page rule below.
	const PAGE_W = '8.5in';
	const PAGE_H = '12.98in';

	/**
	 * Builds an off-screen page that mirrors the print layout (see the @media print rules):
	 * a fixed 8.5 x 12.98in sheet with the report cloned inside it and scaled by the same
	 * --fit-w / --fit-scale values that fitToPage computed. The PDF is generated from this
	 * sheet instead of from the whole dialog, so it matches what the browser prints.
	 */
	function buildPdfStage(src: HTMLElement) {
		const stage = document.createElement('div');
		stage.id = 'pdf-stage';
		Object.assign(stage.style, {
			position: 'fixed',
			left: '0',
			top: '0',
			zIndex: '-1',
			width: PAGE_W,
			height: PAGE_H,
			overflow: 'hidden',
			background: '#fff',
			pointerEvents: 'none'
		});

		const clone = src.cloneNode(true) as HTMLElement;

		// Same as `#print-root [data-fit-content] *` in the print CSS
		clone.querySelectorAll<HTMLElement>('*').forEach((el) => {
			el.style.maxHeight = 'none';
			el.style.overflow = 'visible';
		});

		// Same as `#print-root [data-fit-content]` in the print CSS
		Object.assign(clone.style, {
			position: 'absolute',
			left: '50%',
			top: '0',
			maxHeight: 'none',
			overflow: 'visible',
			width: 'var(--fit-w, 8.5in)',
			transform: 'translateX(-50%) scale(var(--fit-scale, 1))',
			transformOrigin: 'top center'
		});

		stage.appendChild(clone);
		document.body.appendChild(stage);
		return stage;
	}

	async function downloadPdf() {
		const src = document.querySelector('#print-area [data-fit-content]') as HTMLElement | null;
		if (!src || !canPrint) return;

		downloading = true;
		const stage = buildPdfStage(src);

		try {
			// let layout settle before capturing
			await new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
			);

			await downloadElementAsPdf('pdf-stage', `${farm.code}-${batch.number ?? batch.id}.pdf`);
		} finally {
			stage.remove();
			downloading = false;
		}
	}

	function printReport() {
		window.print();
	}

	// Create a clean print copy of the report
	$effect(() => {
		function mount() {
			const src = document.querySelector('#print-area [data-fit-content]') as HTMLElement | null;

			if (!src) return;

			unmount();

			const root = document.createElement('div');
			root.id = 'print-root';

			root.appendChild(src.cloneNode(true));
			document.body.appendChild(root);

			document.documentElement.classList.add('printing');
		}

		function unmount() {
			document.getElementById('print-root')?.remove();
			document.documentElement.classList.remove('printing');
		}

		window.addEventListener('beforeprint', mount);
		window.addEventListener('afterprint', unmount);

		return () => {
			window.removeEventListener('beforeprint', mount);
			window.removeEventListener('afterprint', unmount);
			unmount();
		};
	});

	$effect(() => {
		console.log('blockDisplays from new print ', blockDisplays);
	});
</script>

<Dialog.Root>
	<Dialog.Trigger>
		<Button class="gap-2 bg-red-700 text-white hover:bg-red-800" disabled={!batch || !farm}>
			<Printer class="size-4" />
			Print
		</Button>
	</Dialog.Trigger>

	<Dialog.Content
		id="print-area"
		class="fixed inset-0 m-auto flex h-[92dvh] max-h-[92dvh] w-[60vw] max-w-none min-w-0 flex-col gap-0 overflow-hidden rounded-lg border bg-background p-0 shadow-xl sm:max-w-none"
	>
		{#if batch && farm}
			<!-- Scrollable Preview Area -->
			<div class="flex min-h-0 flex-1 items-start justify-center overflow-auto bg-gray-100 p-4">
				<!-- Actual Print Document -->
				<div
					data-fit-content
					use:fitToPage
					class="relative box-border flex min-h-[13in] w-[8.5in] shrink-0 flex-col gap-3 bg-white p-5 shadow-md [-webkit-print-color-adjust:exact] [print-color-adjust:exact]"
				>
					<!-- Header -->
					<PrintBatchDetails {batch} {farm} {volume} {birdcount} />

					<!-- Body -->
					{#if memoryId}
						<div class="flex min-w-0 flex-col gap-4">
							<!-- Particulars -->
							<div class="flex min-w-0 flex-1 flex-col">
								<PrintParticularsTable
									{memory}
									particulars={memory?.particulars}
									{vitamins}
									{vitaminsCategory}
									{birdcount}
									dateSet={batch.dateSet}
									{loading}
									{error}
									{blockDisplays}
								/>
							</div>

							<!-- Feeds Summary -->
							{#if feeds}
								<div class="flex shrink-0 flex-col">
									<PrintFeedsSummary
										{feeds}
										volume={feeds.volume ?? volume}
										type={farm.type}
										particulars={memory?.particulars}
										{blockPerBirdGrand}
										{blockDisplays}
									/>
								</div>
							{/if}

							<PrintNames />
						</div>
					{:else}
						<div class="flex-1"></div>
					{/if}

					<!-- Footer -->
					<div class="mt-auto flex flex-row items-center gap-2 pt-1">
						<Badge variant="secondary" class="text-[8px]">System Generated Report</Badge>

						<p class="text-[9px] text-black">
							Date printed: {printedAt}
						</p>

						{#if batch?.id}
							<p class="font-mono text-[7px] leading-none text-gray-500">
								Batch ID: {batch.id}
							</p>
						{/if}
					</div>
				</div>
			</div>

			<!-- Fixed Dialog Actions -->
			<div
				class="flex shrink-0 items-center justify-between gap-3 border-t bg-white px-4 py-3 print:hidden"
			>
				<p class="text-xs text-gray-500">Preview · Long Bond Paper (8.5 × 13 in)</p>

				<div class="flex items-center gap-2">
					<Button size="sm" variant="outline" class="gap-2" onclick={printReport}>
						<Printer class="size-4" />
						Print
					</Button>

					<Button
						size="sm"
						class="gap-2 bg-red-700 text-white hover:bg-red-800"
						onclick={downloadPdf}
						disabled={!canPrint || downloading}
					>
						<Download class="size-4" />
						{downloading ? 'Generating...' : 'Download PDF'}
					</Button>
				</div>
			</div>
		{:else}
			<div class="flex flex-1 items-center justify-center p-6">
				<div
					class="w-full rounded-lg border border-dashed border-amber-200 bg-amber-50/40 px-4 py-6 text-center"
				>
					<p class="text-sm font-semibold text-gray-900">No batch selected</p>

					<p class="mt-1 text-xs text-gray-600">
						Choose a chick batch above to generate its medication guide.
					</p>
				</div>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<style>
	@media print {
		@page {
			size: 8.5in 13in portrait;
			margin: 0;
		}

		:global(html.printing),
		:global(html.printing body) {
			margin: 0 !important;
			padding: 0 !important;
			width: 8.5in !important;
			height: 12.98in !important;
			overflow: hidden !important;
			background: #fff !important;
		}

		/* Hide everything except the print document */
		:global(html.printing body > *:not(#print-root)) {
			display: none !important;
		}

		:global(#print-root) {
			position: relative !important;
			width: 8.5in !important;
			height: 12.98in !important;
			overflow: hidden !important;
			background: #fff !important;
			break-inside: avoid !important;
		}

		/* Preserve background colors */
		:global(#print-root),
		:global(#print-root *) {
			-webkit-print-color-adjust: exact !important;
			print-color-adjust: exact !important;
		}

		:global(#print-root [data-fit-content]),
		:global(#print-root [data-fit-content] *) {
			max-height: none !important;
			overflow: visible !important;
		}

		:global(#print-root tr),
		:global(#print-root thead),
		:global(#print-root tfoot) {
			break-inside: avoid !important;
			page-break-inside: avoid !important;
		}

		/* Fit report to long bond paper */
		:global(#print-root [data-fit-content]) {
			position: absolute !important;
			left: 50% !important;
			top: 0 !important;
			width: var(--fit-w) !important;
			transform: translateX(-50%) scale(var(--fit-scale)) !important;
			transform-origin: top center !important;
		}
	}
</style>
