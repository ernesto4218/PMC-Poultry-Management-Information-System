<!-- src/lib/components/validator/camera-capture.svelte -->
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

	/** Called only when the user confirms with "Upload Photo". */
	let { onCapture }: { onCapture: (photo: CapturedPhoto) => void | Promise<void> } = $props();

	type Fix = { latitude: number; longitude: number; accuracy: number };

	// ---- Camera state ----
	let isOpen = $state(false);
	let starting = $state(false);
	let capturing = $state(false);
	let cropToBox = $state(true);

	let fileInput: HTMLInputElement | undefined;
	let videoEl: HTMLVideoElement | undefined;
	let guideBoxEl: HTMLDivElement | undefined;
	let mediaStream: MediaStream | undefined;
	let facingMode = $state<'environment' | 'user'>('environment');

	// ---- GPS state ----
	const GPS_OPTIONS: PositionOptions = {
		enableHighAccuracy: true,
		timeout: 15000,
		maximumAge: 0
	};
	const GPS_PROMPT_WAIT_MS = 10000;

	let gps = $state<Fix | null>(null);
	let gpsError = $state<string | null>(null);
	let gpsDenied = $state(false);
	let gpsWatchId: number | undefined;

	let gpsSettled: Promise<void> = Promise.resolve();
	let settleGps: (() => void) | undefined;
	let permStatus: PermissionStatus | undefined;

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
		gpsSettled = new Promise<void>((resolve) => (settleGps = resolve));

		if (!('geolocation' in navigator)) {
			gpsError = 'This device does not support GPS location.';
			settleGps?.();
			return;
		}

		gpsWatchId = navigator.geolocation.watchPosition(
			(pos) => {
				gps = toFix(pos);
				gpsError = null;
				gpsDenied = false;
				settleGps?.();
			},
			(err) => {
				if (err.code !== err.TIMEOUT || !gps) gps = null;
				if (err.code === err.PERMISSION_DENIED) gpsDenied = true;
				gpsError = gpsErrorMessage(err);
				settleGps?.();
			},
			GPS_OPTIONS
		);
	}

	function stopGps() {
		if (gpsWatchId !== undefined) navigator.geolocation.clearWatch(gpsWatchId);
		gpsWatchId = undefined;
		settleGps?.();
	}

	function retryGps() {
		gpsDenied = false;
		startGps();
	}

	function getPosition(): Promise<GeolocationPosition> {
		return new Promise((resolve, reject) =>
			navigator.geolocation.getCurrentPosition(resolve, reject, GPS_OPTIONS)
		);
	}

	async function watchGeoPermission(): Promise<PermissionState | null> {
		unwatchGeoPermission();
		try {
			if (!navigator.permissions?.query) return null;
			const status = await navigator.permissions.query({ name: 'geolocation' });
			permStatus = status;
			gpsDenied = status.state === 'denied';
			status.onchange = () => {
				gpsDenied = status.state === 'denied';
				if (status.state === 'granted' && !gps) startGps();
			};
			return status.state;
		} catch {
			return null;
		}
	}

	function unwatchGeoPermission() {
		if (permStatus) permStatus.onchange = null;
		permStatus = undefined;
	}

	// ---- Preview state ----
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

	/**
	 * Computes the source crop rectangle in raw video pixel coordinates
	 * corresponding to `guideBoxEl` over an `object-cover` `videoEl`.
	 */
	function getBoxCropRect(
		video: HTMLVideoElement,
		box: HTMLElement
	): { sx: number; sy: number; sw: number; sh: number } | null {
		const vw = video.videoWidth;
		const vh = video.videoHeight;
		if (!vw || !vh) return null;

		const vRect = video.getBoundingClientRect();
		const bRect = box.getBoundingClientRect();
		if (!vRect.width || !vRect.height || !bRect.width || !bRect.height) return null;

		const scale = Math.max(vRect.width / vw, vRect.height / vh);
		const renderedW = vw * scale;
		const renderedH = vh * scale;
		const offsetX = vRect.left + (vRect.width - renderedW) * 0.5;
		const offsetY = vRect.top + (vRect.height - renderedH) * 0.5;

		const rawX = (bRect.left - offsetX) / scale;
		const rawY = (bRect.top - offsetY) / scale;
		const rawW = bRect.width / scale;
		const rawH = bRect.height / scale;

		const sx = Math.max(0, Math.min(vw - 1, Math.round(rawX)));
		const sy = Math.max(0, Math.min(vh - 1, Math.round(rawY)));
		const ex = Math.max(sx + 1, Math.min(vw, Math.round(rawX + rawW)));
		const ey = Math.max(sy + 1, Math.min(vh, Math.round(rawY + rawH)));

		return {
			sx,
			sy,
			sw: Math.max(1, ex - sx),
			sh: Math.max(1, ey - sy)
		};
	}

	/** Open the camera. Call from a user gesture (click/tap). */
	export async function open() {
		if (starting || isOpen) return;
		starting = true;

		try {
			if (!navigator.mediaDevices?.getUserMedia) {
				throw new Error('getUserMedia not supported');
			}

			isOpen = true;

			const permState = await watchGeoPermission();
			startGps();

			if (permState !== 'granted' && permState !== 'denied') {
				await Promise.race([
					gpsSettled,
					new Promise<void>((resolve) => setTimeout(resolve, GPS_PROMPT_WAIT_MS))
				]);
			}

			if (!isOpen) return;

			await tick();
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
		unwatchGeoPermission();
		gps = null;
		gpsError = null;
		gpsDenied = false;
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

	async function capture() {
		if (capturing) return;

		const fix = gps;
		if (!fix) {
			toast.error(
				gpsDenied
					? 'Location is blocked for this site. Enable it in your browser settings.'
					: (gpsError ?? 'Waiting for GPS. You can’t take a photo without a location.')
			);
			return;
		}

		const video = videoEl;
		if (!video || !mediaStream || !video.videoWidth || !video.videoHeight) {
			toast.error('Camera is not ready yet. Try again.');
			return;
		}

		capturing = true;
		try {
			const cropRect = cropToBox && guideBoxEl ? getBoxCropRect(video, guideBoxEl) : null;

			const canvas = document.createElement('canvas');
			if (cropRect) {
				canvas.width = cropRect.sw;
				canvas.height = cropRect.sh;
			} else {
				canvas.width = video.videoWidth;
				canvas.height = video.videoHeight;
			}

			const ctx = canvas.getContext('2d');
			if (!ctx) throw new Error('2d context unavailable');

			if (cropRect) {
				ctx.drawImage(
					video,
					cropRect.sx,
					cropRect.sy,
					cropRect.sw,
					cropRect.sh,
					0,
					0,
					canvas.width,
					canvas.height
				);
			} else {
				ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
			}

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

	async function normalizeToJpeg(file: File): Promise<File> {
		if (!file.size) throw new Error('Selected file is empty');
		if (file.type === 'image/jpeg') return file;

		const bitmap = await createImageBitmap(file);
		try {
			const maxSide = 2200;
			const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
			const canvas = document.createElement('canvas');
			canvas.width = Math.max(1, Math.round(bitmap.width * scale));
			canvas.height = Math.max(1, Math.round(bitmap.height * scale));

			const ctx = canvas.getContext('2d');
			if (!ctx) throw new Error('2d context unavailable');
			ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

			const blob = await new Promise<Blob | null>((resolve) =>
				canvas.toBlob(resolve, 'image/jpeg', 0.92)
			);
			if (!blob) throw new Error('Failed to convert image to JPEG');

			return new File([blob], `upload_${Date.now()}.jpg`, { type: 'image/jpeg' });
		} finally {
			bitmap.close();
		}
	}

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
			const [pos, jpegFile] = await Promise.all([getPosition(), normalizeToJpeg(file)]);
			showPreview(jpegFile, toFix(pos));
		} catch (err) {
			toast.error(
				err instanceof GeolocationPositionError
					? gpsErrorMessage(err)
					: err instanceof Error
						? err.message
						: 'Could not process the selected photo or location.'
			);
		}
	}

	// Cleanup on unmount
	$effect(() => {
		return () => {
			stopStream();
			stopGps();
			unwatchGeoPermission();
			geocodeAbort?.abort();
			if (preview) URL.revokeObjectURL(preview.url);
		};
	});
</script>

<!-- Hidden file input (fallback) -->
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
		<!-- Top status + Auto-crop toggle -->
		<div class="absolute top-4 right-16 left-4 z-20 flex flex-wrap items-center gap-2">
			<div
				class="pointer-events-none rounded-lg px-3 py-2 text-xs font-medium text-white backdrop-blur {gps
					? 'bg-green-600/75'
					: 'bg-red-600/75'}"
				role="status"
			>
				{#if gps}
					GPS ready · ±{Math.round(gps.accuracy)} m
				{:else}
					{gpsError ?? 'Getting GPS location…'}
				{/if}
			</div>

			<button
				type="button"
				onclick={() => (cropToBox = !cropToBox)}
				aria-pressed={cropToBox}
				class="rounded-lg px-3 py-2 text-xs font-medium backdrop-blur transition {cropToBox
					? 'bg-emerald-500/85 text-black'
					: 'bg-black/65 text-white/85'}"
			>
				{cropToBox ? 'Auto-crop: ON' : 'Auto-crop: OFF'}
			</button>
		</div>

		<!-- Close button -->
		<button
			type="button"
			onclick={close}
			class="absolute top-4 right-4 z-20 flex size-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur"
			aria-label="Close camera"
		>
			✕
		</button>

		<!-- Live preview -->
		<video bind:this={videoEl} autoplay playsinline muted class="h-full w-full flex-1 object-cover"
		></video>

		<!-- Paper alignment guide box overlay -->
		<div
			class="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-7 pt-16 pb-28"
			aria-hidden="true"
		>
			<div
				bind:this={guideBoxEl}
				class="relative flex aspect-[3/4] max-h-full w-full max-w-sm items-end justify-center rounded-2xl border border-dashed transition-colors {cropToBox
					? 'border-white/50 shadow-[0_0_0_9999px_rgba(0,0,0,0.38)]'
					: 'border-white/25'}"
			>
				<!-- Corner brackets -->
				<span
					class="absolute -top-0.5 -left-0.5 size-7 rounded-tl-2xl border-t-4 border-l-4 {cropToBox
						? 'border-emerald-400'
						: 'border-white/50'}"
				></span>
				<span
					class="absolute -top-0.5 -right-0.5 size-7 rounded-tr-2xl border-t-4 border-r-4 {cropToBox
						? 'border-emerald-400'
						: 'border-white/50'}"
				></span>
				<span
					class="absolute -bottom-0.5 -left-0.5 size-7 rounded-bl-2xl border-b-4 border-l-4 {cropToBox
						? 'border-emerald-400'
						: 'border-white/50'}"
				></span>
				<span
					class="absolute -right-0.5 -bottom-0.5 size-7 rounded-br-2xl border-r-4 border-b-4 {cropToBox
						? 'border-emerald-400'
						: 'border-white/50'}"
				></span>

				<!-- Helper prompt -->
				<div
					class="mb-3 rounded-full bg-black/75 px-3.5 py-1.5 text-center text-xs font-medium text-white backdrop-blur"
				>
					{cropToBox ? 'Fit the paper inside the box to auto-crop' : 'Full frame capture'}
				</div>
			</div>
		</div>

		<!-- GPS blocking message -->
		{#if !gps}
			<div
				class="absolute inset-x-4 top-20 z-20 space-y-3 rounded-xl bg-black/80 p-4 text-sm text-white backdrop-blur"
				role="alert"
			>
				{#if gpsDenied}
					<p class="font-semibold">Location is blocked</p>
					<p class="text-white/80">
						Photos need your location. Tap the lock/site-settings icon in your browser's address
						bar, set Location to “Allow”, then try again. Also make sure GPS is turned on in your
						device settings.
					</p>
				{:else}
					<p class="font-semibold">Waiting for location</p>
					<p class="text-white/80">
						{gpsError ?? 'Getting GPS location…'} You can’t take a photo until a location is found.
					</p>
				{/if}
				<button
					type="button"
					onclick={retryGps}
					class="rounded-lg bg-white/20 px-3 py-2 text-xs font-semibold active:bg-white/30"
				>
					Try again
				</button>
			</div>
		{/if}

		<!-- Controls -->
		<div
			class="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-6 bg-gradient-to-t from-black/75 to-transparent px-8 pt-10 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
		>
			<div class="w-16"></div>

			<button
				type="button"
				onclick={capture}
				disabled={!gps || capturing}
				aria-disabled={!gps || capturing}
				class="flex size-20 items-center justify-center rounded-full bg-white/25 ring-4 ring-white/40 backdrop-blur transition active:scale-95 disabled:opacity-40"
				aria-label={capturing ? 'Capturing photo' : 'Capture photo'}
			>
				<div class="size-14 rounded-full bg-white"></div>
			</button>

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

<!-- Preview dialog -->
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
