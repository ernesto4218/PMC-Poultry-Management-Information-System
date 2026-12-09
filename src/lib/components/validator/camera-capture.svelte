<!-- src/lib/components/camera-capture.svelte -->
<script module lang="ts">
	export type CapturedPhoto = {
		file: File;
		latitude: number;
		longitude: number;
		/** GPS accuracy in meters */
		accuracy: number;
		/** Reverse-geocoded address from Mapbox, null if unavailable */
		address: string | null;
		/** ISO timestamp of the capture */
		capturedAt: string;
	};
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { Dialog } from 'bits-ui';
	import { reverseGeocode } from '#lib/mapbox.ts';

	/** Called only when the user confirms with "Use photo". */
	let { onCapture }: { onCapture: (photo: CapturedPhoto) => void | Promise<void> } = $props();

	type Fix = { latitude: number; longitude: number; accuracy: number };

	// ---- Camera state ----
	let isOpen = $state(false);
	let starting = false;

	let fileInput: HTMLInputElement | undefined;
	let videoEl: HTMLVideoElement | undefined;
	let mediaStream: MediaStream | undefined;
	let facingMode: 'environment' | 'user' = 'environment';

	// ---- GPS state ----
	const GPS_OPTIONS: PositionOptions = {
		enableHighAccuracy: true,
		timeout: 15000,
		maximumAge: 0
	};

	let gps = $state<Fix | null>(null);
	let gpsError = $state<string | null>(null);
	let gpsWatchId: number | undefined;

	function toFix(pos: GeolocationPosition): Fix {
		return {
			latitude: pos.coords.latitude,
			longitude: pos.coords.longitude,
			accuracy: pos.coords.accuracy
		};
	}

	function gpsErrorMessage(err: GeolocationPositionError): string {
		switch (err.code) {
			case err.PERMISSION_DENIED:
				return 'Location access is blocked. Allow location for this site and turn on GPS.';
			case err.POSITION_UNAVAILABLE:
				return 'GPS signal unavailable. Make sure GPS is turned on.';
			case err.TIMEOUT:
				return 'Still looking for a GPS signal…';
			default:
				return 'Could not get your location.';
		}
	}

	function startGps() {
		stopGps();
		gps = null;
		gpsError = null;

		if (!('geolocation' in navigator)) {
			gpsError = 'This device does not support GPS location.';
			return;
		}

		gpsWatchId = navigator.geolocation.watchPosition(
			(pos) => {
				gps = toFix(pos);
				gpsError = null;
			},
			(err) => {
				// Keep the last good fix on a plain timeout; clear it if GPS is off/denied
				if (err.code !== err.TIMEOUT || !gps) gps = null;
				gpsError = gpsErrorMessage(err);
			},
			GPS_OPTIONS
		);
	}

	function stopGps() {
		if (gpsWatchId !== undefined) navigator.geolocation.clearWatch(gpsWatchId);
		gpsWatchId = undefined;
	}

	function getPosition(): Promise<GeolocationPosition> {
		return new Promise((resolve, reject) =>
			navigator.geolocation.getCurrentPosition(resolve, reject, GPS_OPTIONS)
		);
	}

	// ---- Preview state (exactly one captured image at a time) ----
	type Preview = {
		file: File;
		url: string;
		fix: Fix;
		capturedAt: string;
		address: string | null;
		geocoding: boolean;
	};

	let preview = $state<Preview | null>(null);
	let geocodeAbort: AbortController | undefined;

	function showPreview(file: File, fix: Fix) {
		discardPreview();

		const url = URL.createObjectURL(file);
		preview = {
			file,
			url,
			fix,
			capturedAt: new Date().toISOString(),
			address: null,
			geocoding: true
		};

		// Look up the address with Mapbox in the background
		const controller = new AbortController();
		geocodeAbort = controller;

		reverseGeocode(fix.latitude, fix.longitude, controller.signal)
			.then((address) => {
				if (preview?.url === url) preview.address = address;
			})
			.catch((err) => {
				if (err?.name === 'AbortError') return;
				console.error('Reverse geocoding failed:', err);
			})
			.finally(() => {
				if (preview?.url === url) preview.geocoding = false;
			});
	}

	function discardPreview() {
		geocodeAbort?.abort();
		geocodeAbort = undefined;
		if (preview) URL.revokeObjectURL(preview.url);
		preview = null;
	}

	async function usePhoto() {
		if (!preview || preview.geocoding) return;
		const photo: CapturedPhoto = {
			file: preview.file,
			latitude: preview.fix.latitude,
			longitude: preview.fix.longitude,
			accuracy: preview.fix.accuracy,
			address: preview.address,
			capturedAt: preview.capturedAt
		};
		discardPreview();
		await onCapture(photo);
	}

	function retake() {
		discardPreview();
		open();
	}

	// ---- Stream handling ----
	function stopStream() {
		mediaStream?.getTracks().forEach((t) => t.stop());
		mediaStream = undefined;
		if (videoEl) videoEl.srcObject = null;
	}

	async function startStream() {
		stopStream();

		const stream = await navigator.mediaDevices.getUserMedia({
			video: {
				facingMode: { ideal: facingMode },
				width: { ideal: 1920 },
				height: { ideal: 1080 }
			},
			audio: false
		});

		// Modal was closed while the permission prompt / camera was starting
		if (!isOpen) {
			stream.getTracks().forEach((t) => t.stop());
			return;
		}

		mediaStream = stream;
		await tick();
		if (videoEl) {
			videoEl.srcObject = stream;
			await videoEl.play();
		}
	}

	/** Open the camera. Call from a user gesture (click/tap). */
	export async function open() {
		if (starting || isOpen) return;
		starting = true;

		try {
			if (!navigator.mediaDevices?.getUserMedia) {
				throw new Error('getUserMedia not supported');
			}
			isOpen = true; // render <video> first
			startGps(); // begin looking for a GPS fix right away
			await tick(); // wait for bind:this to populate videoEl
			await startStream();
		} catch (err) {
			console.error('Camera access failed:', err);
			close();
			toast.error('Could not access the camera. Opening file picker instead.');
			fileInput?.click();
		} finally {
			starting = false;
		}
	}

	export function close() {
		isOpen = false;
		stopStream();
		stopGps();
		gps = null;
		gpsError = null;
	}

	async function flip() {
		facingMode = facingMode === 'environment' ? 'user' : 'environment';
		try {
			await startStream();
		} catch (err) {
			console.error('Failed to flip camera:', err);
			toast.error('Could not switch camera.');
		}
	}

	let capturing = false;

	async function capture() {
		if (capturing) return; // ignore double taps

		// Snapshot the GPS fix at the moment of capture; no GPS = no photo
		const fix = gps;
		if (!fix) {
			toast.error(gpsError ?? 'Waiting for GPS. You can’t take a photo without a location.');
			return;
		}

		const video = videoEl;
		if (!video || !mediaStream || !video.videoWidth || !video.videoHeight) {
			toast.error('Camera is not ready yet. Try again.');
			return;
		}
		capturing = true;

		try {
			// Grab the current frame instantly
			const canvas = document.createElement('canvas');
			canvas.width = video.videoWidth;
			canvas.height = video.videoHeight;
			const ctx = canvas.getContext('2d');
			if (!ctx) throw new Error('2d context unavailable');
			ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

			// Frame is saved, so turn the camera off right away
			close();

			const blob = await new Promise<Blob | null>((resolve) =>
				canvas.toBlob(resolve, 'image/jpeg', 0.92)
			);
			if (!blob) throw new Error('toBlob returned null');

			showPreview(new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' }), fix);
		} catch (err) {
			console.error('Capture failed:', err);
			toast.error('Failed to capture photo.');
		} finally {
			capturing = false;
		}
	}

	// File-picker fallback: still requires a GPS fix before the preview opens
	async function handleFileChange(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;

		if (!('geolocation' in navigator)) {
			toast.error('This device does not support GPS location.');
			return;
		}

		try {
			const pos = await getPosition();
			showPreview(file, toFix(pos));
		} catch (err) {
			toast.error(
				err instanceof GeolocationPositionError
					? gpsErrorMessage(err)
					: 'Could not get your location.'
			);
		}
	}

	// Cleanup on unmount
	$effect(() => {
		return () => {
			stopStream();
			stopGps();
			geocodeAbort?.abort();
			if (preview) URL.revokeObjectURL(preview.url);
		};
	});
</script>

<!-- Hidden file input (fallback) — kept in layout, NOT display:none -->
<input
	bind:this={fileInput}
	type="file"
	accept="image/*"
	capture="environment"
	class="pointer-events-none absolute h-0 w-0 opacity-0"
	tabindex="-1"
	aria-hidden="true"
	onchange={handleFileChange}
/>

<!-- Camera modal -->
{#if isOpen}
	<div
		class="fixed inset-0 z-[60] flex flex-col bg-black"
		role="dialog"
		aria-modal="true"
		aria-label="Camera"
	>
		<!-- GPS status (top-left) -->
		<div
			class="absolute top-4 left-4 z-10 max-w-[70%] rounded-full px-3 py-2 text-xs font-medium text-white backdrop-blur {gps
				? 'bg-green-600/70'
				: 'bg-red-600/70'}"
			role="status"
		>
			{#if gps}
				GPS ready · ±{Math.round(gps.accuracy)} m
			{:else}
				{gpsError ?? 'Getting GPS location…'}
			{/if}
		</div>

		<!-- Close button (top-right) -->
		<button
			type="button"
			onclick={close}
			class="absolute top-4 right-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur"
			aria-label="Close camera"
		>
			✕
		</button>

		<!-- Live preview -->
		<video bind:this={videoEl} autoplay playsinline muted class="h-full w-full flex-1 object-cover"
		></video>

		<!-- Controls -->
		<div
			class="absolute inset-x-0 bottom-0 flex items-center justify-between gap-6 bg-gradient-to-t from-black/70 to-transparent px-8 pt-10 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
		>
			<!-- spacer to keep shutter centered -->
			<div class="w-16"></div>

			<!-- Shutter (disabled until GPS fix) -->
			<button
				type="button"
				onclick={capture}
				disabled={!gps}
				class="flex size-20 items-center justify-center rounded-full bg-white/25 ring-4 ring-white/40 backdrop-blur transition active:scale-95 disabled:opacity-40"
				aria-label="Capture photo"
			>
				<div class="size-14 rounded-full bg-white"></div>
			</button>

			<!-- Flip camera -->
			<button
				type="button"
				onclick={flip}
				class="flex w-16 items-center justify-center rounded-full bg-white/15 py-3 text-sm font-medium text-white backdrop-blur"
				aria-label="Flip camera"
			>
				Flip
			</button>
		</div>
	</div>
{/if}

<!-- Preview dialog (opens after capture) -->
<Dialog.Root
	open={preview !== null}
	onOpenChange={(o) => {
		if (!o) discardPreview();
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-[70] bg-black/70 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in"
		/>
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-[70] flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-2xl bg-white p-4 shadow-2xl outline-none"
		>
			<Dialog.Title class="text-base font-semibold text-gray-900">Review photo</Dialog.Title>
			<Dialog.Description class="sr-only">
				Review the captured photo and its location. Retake it or use it.
			</Dialog.Description>

			{#if preview}
				<img
					src={preview.url}
					alt="Captured preview"
					class="min-h-0 w-full flex-1 rounded-xl bg-gray-100 object-contain"
				/>

				<!-- Location details -->
				<div class="space-y-1 rounded-xl bg-gray-50 p-3 text-sm">
					<p class="font-mono text-xs text-gray-700">
						{preview.fix.latitude.toFixed(6)}, {preview.fix.longitude.toFixed(6)}
						<span class="text-gray-400">(±{Math.round(preview.fix.accuracy)} m)</span>
					</p>
					<p class="text-gray-900">
						{#if preview.geocoding}
							<span class="text-gray-500">Getting address…</span>
						{:else if preview.address}
							{preview.address}
						{:else}
							<span class="text-gray-500">Address unavailable</span>
						{/if}
					</p>
				</div>
			{/if}

			<div class="flex gap-3">
				<button
					type="button"
					onclick={retake}
					class="flex-1 rounded-xl bg-gray-100 py-3 text-sm font-medium text-gray-800 active:bg-gray-200"
				>
					Retake
				</button>
				<button
					type="button"
					onclick={usePhoto}
					disabled={preview?.geocoding}
					class="flex-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white active:bg-red-700 disabled:opacity-50"
				>
					Upload Photo
				</button>
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
