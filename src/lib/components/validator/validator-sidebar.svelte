<!-- src/lib/components/mobile-nav.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto, invalidateAll } from '$app/navigation';
	import { authClient } from '#lib/auth-client.ts';
	import { toast } from 'svelte-sonner';
	import { Dialog } from 'bits-ui';
	import CameraCapture, {
		type CapturedPhoto
	} from '#lib/components/validator/camera-capture.svelte';
	import {
		LogOut,
		LayoutDashboard,
		ChartNoAxesCombined,
		Camera,
		ChevronRight,
		UserCircle,
		FileText,
		SquareCheckBig
	} from '@lucide/svelte';
	import PhotoScanOverlay from '#lib/components/validator/photo-scan-overlay.svelte';

	type NavIcon = typeof LayoutDashboard;
	type NavItem = { title: string; url: string; icon: NavIcon; exact?: boolean };

	const navGroups: { label: string; items: NavItem[] }[] = [
		{
			label: 'Overview',
			items: [
				{ title: 'Dashboard', url: '/validator', icon: LayoutDashboard, exact: true },
				{ title: 'Submissions', url: '/validator/submissions', icon: SquareCheckBig },
				{ title: 'Account', url: '/validator/profile', icon: UserCircle },
				{ title: 'Reports', url: '/validator/reports', icon: FileText }
			]
		}
	];

	const allItems = navGroups.flatMap((g) => g.items);
	const mid = Math.ceil(allItems.length / 2);
	const leftItems = allItems.slice(0, mid); // 2 items
	const rightItems = allItems.slice(mid); // 2 items

	let { data } = $props();
	let user = $derived(data.session.user);
	let menuOpen = $state(false);

	// ---- Scan overlay state ----
	type Scan = {
		src: string;
		status: 'scanning' | 'success' | 'error';
		message: string;
		resultSrc?: string;
		reviewUrl?: string;
	};
	let scan = $state<Scan | null>(null);
	let redirectTimer: ReturnType<typeof setTimeout> | undefined;

	const MIN_SCAN_MS = 1500; // so the animation doesn't flash by on fast responses
	const AUTO_REDIRECT_MS = 3000;
	const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

	function clearRedirectTimer() {
		if (redirectTimer) {
			clearTimeout(redirectTimer);
			redirectTimer = undefined;
		}
	}

	function setScan(status: Scan['status'], message = '', resultSrc?: string, reviewUrl?: string) {
		if (scan) scan = { ...scan, status, message, resultSrc, reviewUrl };
	}

	function closeScan() {
		clearRedirectTimer();
		if (scan) URL.revokeObjectURL(scan.src);
		scan = null;
	}

	async function continueToReview() {
		const target = scan?.reviewUrl;
		console.log('target ', target);
		closeScan();
		if (target) {
			await goto(target);
		}
	}

	// ---- Camera (capture + preview + retake all live in camera-capture.svelte) ----
	let camera: ReturnType<typeof CameraCapture> | undefined;

	async function upload(p: CapturedPhoto) {
		if (scan?.status === 'scanning') return;

		closeScan();
		scan = { src: URL.createObjectURL(p.file), status: 'scanning', message: '' };

		const fd = new FormData();
		fd.set('file', p.file);
		fd.set('latitude', String(p.latitude));
		fd.set('longitude', String(p.longitude));
		fd.set('accuracy', String(p.accuracy));
		fd.set('address', p.address ?? '');
		fd.set('capturedAt', p.capturedAt);
		// fd.set('mode', 'color'); // default is 'color' on the server — only set if you add a UI toggle

		try {
			const [res] = await Promise.all([
				fetch('/api/validator/photos', { method: 'POST', body: fd }),
				wait(MIN_SCAN_MS)
			]);
			const body = await res.json().catch(() => null);

			console.log('Result Body ', body);

			if (!res.ok) {
				setScan('error', body?.message ?? body?.error ?? 'Upload failed. Try again.');
				return;
			}

			const hasChecklist =
				body?.extraction?.status === 'success' || body?.extraction?.status === 'partial_success';

			const reviewUrl =
				hasChecklist && body?.id ? `/validator/submissions?id=${body.draftId}` : undefined;

			setScan(
				'success',
				hasChecklist
					? body?.detected === false
						? 'No page edges found — opening review in 3s…'
						: 'Checklist extracted — opening review in 3s…'
					: body?.detected === false
						? 'No page edges found, so the whole photo was enhanced.'
						: 'Document scanned',
				body?.url,
				reviewUrl
			);

			if (reviewUrl) {
				clearRedirectTimer();
				redirectTimer = setTimeout(() => {
					void continueToReview();
				}, AUTO_REDIRECT_MS);
			}
		} catch {
			setScan('error', 'No connection. Check your internet and try again.');
		}
	}

	// ---- Long-press menu on the FAB ----
	let pressTimer: ReturnType<typeof setTimeout> | undefined;
	let didLongPress = false;

	function startPress() {
		didLongPress = false;
		pressTimer = setTimeout(() => {
			didLongPress = true;
			menuOpen = true;
		}, 450);
	}

	function endPress() {
		if (pressTimer) clearTimeout(pressTimer);
		pressTimer = undefined;
	}

	function handleFabClick(e: MouseEvent) {
		if (didLongPress) {
			e.preventDefault();
			didLongPress = false;
			return;
		}
		camera?.open();
	}

	function isActive(item: NavItem) {
		const p = page.url.pathname;
		return item.exact ? p === item.url : p === item.url || p.startsWith(item.url + '/');
	}

	async function handleSignOut() {
		const { error } = await authClient.signOut();
		if (error) {
			toast.error(error.message ?? 'Failed to sign out');
			return;
		}
		await invalidateAll();
		goto('/login');
	}
</script>

<!-- Camera + preview dialog + file-picker fallback -->
<CameraCapture bind:this={camera} onCapture={upload} />
{#if scan}
	<PhotoScanOverlay
		src={scan.src}
		resultSrc={scan.resultSrc}
		status={scan.status}
		message={scan.message}
		onclose={scan.status === 'success' && scan.reviewUrl ? continueToReview : closeScan}
	/>
	{#if scan.status === 'success' && scan.reviewUrl}
		<div class="fixed inset-x-0 bottom-8 z-[60] flex justify-center px-4">
			<button
				type="button"
				onclick={continueToReview}
				class="w-full max-w-sm rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-lg transition-transform active:scale-95"
			>
				Done — Open Review
			</button>
		</div>
	{/if}
{/if}

<!-- Mobile only bottom bar -->
<nav
	class="fixed right-0 bottom-0 left-0 z-40 md:hidden"
	style="padding-bottom: env(safe-area-inset-bottom);"
>
	<div class="relative mx-auto max-w-lg px-3">
		<div
			class="flex items-stretch rounded-t-2xl border-t border-gray-100 bg-white/95 px-1 pt-2 pb-2 shadow-[0_-4px_20px_-4px_rgba(0,0,0,0.08)] backdrop-blur"
		>
			{#snippet barItem(item: NavItem)}
				{@const Icon = item.icon}
				{@const active = isActive(item)}
				<a
					href={item.url}
					class="flex flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 transition-colors {active
						? 'text-red-600'
						: 'text-gray-500 active:text-red-600'}"
				>
					<Icon size={22} strokeWidth={active ? 2.5 : 2} />
					<span class="truncate text-[0.65rem] font-medium {active ? 'font-semibold' : ''}">
						{item.title}
					</span>
				</a>
			{/snippet}

			<!-- LEFT: 2 items -->
			<div class="flex flex-1 items-center justify-evenly">
				{#each leftItems as item (item.url)}
					{@render barItem(item)}
				{/each}
			</div>

			<!-- CENTER: Camera FAB -->
			<div class="relative w-16 shrink-0">
				<div class="absolute -top-6 left-1/2 z-10 -translate-x-1/2">
					<button
						type="button"
						onclick={handleFabClick}
						onpointerdown={startPress}
						onpointerup={endPress}
						onpointerleave={endPress}
						onpointercancel={endPress}
						oncontextmenu={(e) => e.preventDefault()}
						aria-label="Open camera"
						class="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-red-700 text-white shadow-lg ring-4 shadow-red-500/40 ring-white transition-transform active:scale-95"
					>
						<Camera size={26} strokeWidth={2.5} />
					</button>
				</div>
			</div>

			<!-- RIGHT: 2 items -->
			<div class="flex flex-1 items-center justify-evenly">
				{#each rightItems as item (item.url)}
					{@render barItem(item)}
				{/each}
			</div>
		</div>
	</div>
</nav>

<!-- Bottom sheet menu (opened by long-pressing the FAB) -->
<Dialog.Root bind:open={menuOpen}>
	<Dialog.Portal>
		<Dialog.Overlay
			class="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in"
		/>
		<Dialog.Content
			class="fixed right-0 bottom-0 left-0 z-50 rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom"
		>
			<Dialog.Title class="sr-only">Menu</Dialog.Title>
			<div class="mx-auto mb-3 h-1 w-12 rounded-full bg-gray-300"></div>

			<!-- User card -->
			<div class="mb-3 flex items-center gap-3 rounded-xl bg-amber-50/60 p-3">
				<div
					class="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-orange-500 font-bold text-white"
				>
					{user?.name?.charAt(0)?.toUpperCase() ?? 'A'}
				</div>
				<div class="min-w-0 flex-1">
					<p class="truncate text-sm font-semibold text-gray-900">{user?.name ?? 'User'}</p>
					<p class="truncate text-xs text-gray-500">{user?.email ?? ''}</p>
				</div>
			</div>

			<!-- Nav groups -->
			{#each navGroups as group}
				<p
					class="px-2 pt-2 pb-1 text-[0.65rem] font-bold tracking-widest text-amber-900/60 uppercase"
				>
					{group.label}
				</p>
				<ul class="mb-2">
					{#each group.items as item}
						{@const Icon = item.icon}
						{@const active = isActive(item)}
						<li>
							<button
								type="button"
								onclick={() => {
									menuOpen = false;
									goto(item.url);
								}}
								class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors {active
									? 'bg-red-50 font-semibold text-red-700'
									: 'text-gray-700 hover:bg-amber-50/60'}"
							>
								<Icon size={18} class={active ? 'text-red-600' : 'text-gray-400'} />
								<span class="flex-1 text-left">{item.title}</span>
								<ChevronRight size={16} class="text-gray-300" />
							</button>
						</li>
					{/each}
				</ul>
			{/each}

			<div class="my-2 h-px bg-gray-100"></div>

			<button
				type="button"
				onclick={handleSignOut}
				class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
			>
				<LogOut size={18} />
				<span class="flex-1 text-left">Log out</span>
			</button>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
