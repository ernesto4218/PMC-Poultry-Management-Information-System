<script lang="ts">
	import { CircleCheck, CircleX } from '@lucide/svelte';

	type ScanStatus = 'scanning' | 'success' | 'error';

	let {
		src,
		resultSrc,
		status,
		message = '',
		onclose,
		autoCloseMs = 1400
	}: {
		/** Object URL (or any image URL) of the photo being scanned */
		src: string;
		/** URL of the processed document, shown after a successful scan */
		resultSrc?: string;
		status: ScanStatus;
		/** Result text from the backend, shown on success / error */
		message?: string;
		/** Called when the overlay should go away */
		onclose: () => void;
		/** Success without a result image closes itself after this many ms. Errors always wait. */
		autoCloseMs?: number;
	} = $props();

	$effect(() => {
		if (status !== 'success' || resultSrc) return; // let the user inspect the scan
		const t = setTimeout(onclose, autoCloseMs);
		return () => clearTimeout(t);
	});

	const title = $derived(
		status === 'scanning'
			? 'Scanning photo…'
			: status === 'success'
				? 'Scan complete'
				: 'Scan failed'
	);
	const subtitle = $derived(status === 'scanning' ? 'Please keep this screen open.' : message);
</script>

<div
	class="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-6 bg-black/90 p-6 backdrop-blur-sm"
	role="dialog"
	aria-modal="true"
	aria-label="Photo scan"
>
	<!-- shrink-0 keeps the frame the exact size of the image so brackets sit on its real corners -->
	<div
		class="frame relative max-h-[65dvh] max-w-full shrink-0 overflow-hidden rounded-xl ring-2 transition-shadow duration-500
			{status === 'success'
			? 'shadow-[0_0_40px_-4px_rgba(34,197,94,0.6)] ring-green-500'
			: status === 'error'
				? 'shadow-[0_0_40px_-4px_rgba(239,68,68,0.6)] ring-red-500'
				: 'shadow-[0_0_40px_-8px_rgba(239,68,68,0.7)] ring-red-500/60'}"
	>
		{#key resultSrc ?? src}
			<img
				src={resultSrc ?? src}
				alt={resultSrc ? 'Scanned document' : 'Photo being scanned'}
				class="block max-h-[65dvh] w-auto max-w-full select-none {resultSrc ? 'bg-white' : ''}"
			/>
		{/key}

		<!-- Scanning effects only while scanning or on the raw photo -->
		{#if !resultSrc}
			<div class="grid-layer pointer-events-none absolute inset-0"></div>

			<span class="corner top-2 left-2 rounded-tl-lg border-t-2 border-l-2"></span>
			<span class="corner top-2 right-2 rounded-tr-lg border-t-2 border-r-2"></span>
			<span class="corner bottom-2 left-2 rounded-bl-lg border-b-2 border-l-2"></span>
			<span class="corner right-2 bottom-2 rounded-br-lg border-r-2 border-b-2"></span>
		{/if}

		{#if status === 'scanning'}
			<div class="pointer-events-none absolute inset-0 overflow-hidden">
				<div class="beam"></div>
			</div>
		{/if}

		<!-- Result tint: skipped when the scanned document is on screen -->
		{#if status === 'error' || (status === 'success' && !resultSrc)}
			<div
				class="pointer-events-none absolute inset-0 flex items-center justify-center {status ===
				'success'
					? 'bg-green-500/20'
					: 'bg-red-500/25'}"
			>
				{#if status === 'success'}
					<CircleCheck size={72} class="pop text-green-400 drop-shadow-lg" strokeWidth={1.75} />
				{:else}
					<CircleX size={72} class="pop text-red-400 drop-shadow-lg" strokeWidth={1.75} />
				{/if}
			</div>
		{/if}
	</div>

	<!-- Status -->
	<div class="text-center" role="status" aria-live="polite">
		<p class="text-lg font-semibold text-white">{title}</p>
		{#if subtitle}
			<p class="mt-1 max-w-xs text-base text-white/90">{subtitle}</p>
		{/if}
	</div>

	{#if status === 'error'}
		<button
			type="button"
			onclick={onclose}
			class="rounded-xl bg-white px-8 py-3 text-sm font-semibold text-gray-900 active:bg-gray-200"
		>
			Close
		</button>
	{:else if status === 'success'}
		<button
			type="button"
			onclick={onclose}
			class={resultSrc
				? 'rounded-xl bg-white px-8 py-3 text-sm font-semibold text-gray-900 active:bg-gray-200'
				: 'text-sm font-medium text-white/70 underline'}
		>
			Done
		</button>
	{/if}
</div>

<style>
	.grid-layer {
		background-image:
			linear-gradient(to right, rgb(255 255 255 / 0.12) 1px, transparent 1px),
			linear-gradient(to bottom, rgb(255 255 255 / 0.12) 1px, transparent 1px);
		background-size: 28px 28px;
		mix-blend-mode: overlay;
	}

	/* Red-tinted brackets with a glow so they read as part of the scanner, not stray white marks */
	.corner {
		position: absolute;
		width: 1.75rem;
		height: 1.75rem;
		border-color: rgb(254 202 202);
		filter: drop-shadow(0 0 4px rgb(239 68 68 / 0.8));
		pointer-events: none;
	}

	/* The beam is 30% of the photo's height; its trailing glow sits above the bright edge. */
	.beam {
		position: absolute;
		inset-inline: 0;
		top: 0;
		height: 30%;
		background: linear-gradient(to bottom, transparent, rgb(239 68 68 / 0.45));
		border-bottom: 2px solid rgb(254 202 202);
		box-shadow: 0 6px 18px 2px rgb(239 68 68 / 0.7);
		transform: translateY(-100%);
		animation: sweep 1.8s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
	}

	/* -100% (fully above) to 100% / 30% = 333% (fully below) of the beam's own height */
	@keyframes sweep {
		from {
			transform: translateY(-100%);
		}
		to {
			transform: translateY(333.33%);
		}
	}

	:global(.pop) {
		animation: pop 0.35s cubic-bezier(0.2, 1.4, 0.4, 1) both;
	}

	@keyframes pop {
		from {
			transform: scale(0.5);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	/* Slow the beam down instead of freezing it, so it still shows on devices with reduced motion */
	@media (prefers-reduced-motion: reduce) {
		.beam {
			animation-duration: 3.6s;
		}
		:global(.pop) {
			animation: none;
		}
	}
</style>
