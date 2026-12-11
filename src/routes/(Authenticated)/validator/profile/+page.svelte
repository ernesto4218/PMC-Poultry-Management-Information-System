<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { PageData, ActionData } from './$types';

	import * as Card from '#lib/components/ui/card/index.ts';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';

	import {
		User,
		Mail,
		ShieldCheck,
		ShieldAlert,
		KeyRound,
		Monitor,
		Smartphone,
		LogOut,
		Trash2,
		Loader2,
		CheckCircle2,
		AlertCircle,
		Calendar,
		Link2,
		Upload,
		Crown,
		Laptop,
		TriangleAlert
	} from '@lucide/svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let loading = $state<string | null>(null);

	// avatar upload
	const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
	let avatarForm = $state<HTMLFormElement>();
	let fileInput = $state<HTMLInputElement>();
	let avatarError = $state('');

	function onPickAvatar(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		avatarError = '';
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			avatarError = 'Please choose an image file.';
			input.value = '';
			return;
		}
		if (file.size > MAX_AVATAR_BYTES) {
			avatarError = 'Image must be 2 MB or smaller.';
			input.value = '';
			return;
		}
		avatarForm?.requestSubmit();
	}

	let active = $state<'profile' | 'security' | 'sessions'>('profile');

	const nav = [
		{ id: 'profile', label: 'Profile', icon: User },
		{ id: 'security', label: 'Security', icon: KeyRound },
		{ id: 'sessions', label: 'Sessions', icon: Laptop }
	] as const;

	const titles: Record<typeof active, { title: string; desc: string }> = {
		profile: {
			title: 'Profile',
			desc: 'Manage your personal details and how you appear in the app.'
		},
		security: { title: 'Security', desc: 'Keep your account safe with a strong password.' },
		sessions: {
			title: 'Sessions',
			desc: 'Review and control the devices signed in to your account.'
		}
	};

	const initials = $derived(
		data.user.name
			.split(' ')
			.filter(Boolean)
			.slice(0, 2)
			.map((p) => p[0]?.toUpperCase())
			.join('') || 'U'
	);

	function fmt(date: string, withTime = false) {
		return new Date(date).toLocaleString(undefined, {
			dateStyle: 'medium',
			...(withTime ? { timeStyle: 'short' } : {})
		});
	}

	function parseUA(ua: string | null) {
		if (!ua) return { label: 'Unknown device', mobile: false };
		const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
		const browser = /Edg\//.test(ua)
			? 'Edge'
			: /OPR\//.test(ua)
				? 'Opera'
				: /Chrome\//.test(ua)
					? 'Chrome'
					: /Firefox\//.test(ua)
						? 'Firefox'
						: /Safari\//.test(ua)
							? 'Safari'
							: 'Browser';
		const os = /Windows/.test(ua)
			? 'Windows'
			: /Android/.test(ua)
				? 'Android'
				: /iPhone|iPad|iOS/.test(ua)
					? 'iOS'
					: /Mac OS X/.test(ua)
						? 'macOS'
						: /Linux/.test(ua)
							? 'Linux'
							: 'Unknown OS';
		return { label: `${browser} on ${os}`, mobile };
	}

	function providerLabel(id: string) {
		return id === 'credential' ? 'Email & password' : id.charAt(0).toUpperCase() + id.slice(1);
	}

	function run(actionName: string, opts: { reset?: boolean } = {}) {
		return () => {
			loading = actionName;
			return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
				await update({ reset: opts.reset ?? false });
				await invalidateAll();
				loading = null;
			};
		};
	}

	const msg = (action: string) => (form?.action === action ? form : null);
	const otherSessions = $derived(data.sessions.filter((s) => s.token !== data.currentSessionToken));

	const inputCls =
		'h-11 rounded-lg  bg-neutral-100 shadow-none focus-visible:ring-2 focus-visible:ring-red-500/40 dark:bg-neutral-800';
</script>

{#snippet feedback(action: string)}
	{@const f = msg(action)}
	{#if f?.message}
		<div
			class="flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium
			{f.success
				? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
				: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400'}"
			role="status"
		>
			{#if f.success}<CheckCircle2 class="size-4 shrink-0" />{:else}<AlertCircle
					class="size-4 shrink-0"
				/>{/if}
			{f.message}
		</div>
	{/if}
{/snippet}

<div class="theme min-h-screen bg-neutral-200 dark:bg-black">
	<div class="relative mx-auto min-h-screen w-full max-w-md bg-neutral-100 dark:bg-neutral-950">
		<!-- ambient red glow -->
		<div
			class="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-red-500/20 via-red-400/5 to-transparent"
		></div>

		<div class="relative px-4 pt-6 pb-32">
			<!-- top bar -->
			<header class="flex items-center justify-between">
				<div class="flex min-w-0 items-center gap-3">
					<Avatar.Root
						class="size-11 shrink-0 ring-2 ring-red-500/30 ring-offset-2 ring-offset-neutral-100 dark:ring-offset-neutral-950"
					>
						{#if data.user.image}<Avatar.Image src={data.user.image} alt={data.user.name} />{/if}
						<Avatar.Fallback class="bg-red-600 text-sm font-bold text-white">
							{initials}
						</Avatar.Fallback>
					</Avatar.Root>
					<div class="min-w-0">
						<p class="text-[0.65rem] font-bold tracking-[0.18em] text-red-600 uppercase">Account</p>
						<p class="truncate text-sm font-semibold">{data.user.name}</p>
					</div>
				</div>

				<form method="POST" action="?/signOut">
					<button
						type="submit"
						aria-label="Sign out"
						class="rounded-lg bg-white p-3 text-red-600 shadow-sm transition hover:bg-red-50 active:scale-95 dark:bg-neutral-900 dark:hover:bg-red-500/10"
					>
						<LogOut size={18} />
					</button>
				</form>
			</header>

			<nav
				class="mt-6 rounded-lg bg-white p-2 shadow-xl shadow-red-500/10 dark:bg-neutral-900 dark:shadow-black/40"
			>
				<div class="flex items-center gap-1">
					{#each nav as item (item.id)}
						{@const isActive = active === item.id}
						<button
							type="button"
							onclick={() => (active = item.id)}
							aria-current={isActive ? 'page' : undefined}
							class="flex flex-1 flex-row items-center justify-center gap-1 rounded-lg py-2 text-[10px] font-semibold transition-all duration-150 active:scale-95
						{isActive
								? 'bg-red-600 text-white shadow-md shadow-red-600/30'
								: 'text-neutral-500 hover:text-red-600 dark:text-neutral-400'}"
						>
							<item.icon size={20} class="shrink-0" />
							<span>{item.label}</span>
						</button>
					{/each}
				</div>
			</nav>

			<!-- page title -->
			<div class="mt-7">
				<h1 class="text-2xl font-bold tracking-tight">{titles[active].title}</h1>
				<p class="mt-1 text-sm text-muted-foreground">{titles[active].desc}</p>
			</div>

			<div class="mt-5 space-y-5">
				<!-- ============ PROFILE ============ -->
				{#if active === 'profile'}
					<!-- hero card -->
					<Card.Root
						class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg  bg-white py-0 shadow-sm dark:bg-neutral-900"
					>
						<div class="relative h-28 bg-gradient-to-br from-red-600 via-red-500 to-orange-400">
							<div
								class="absolute inset-0 opacity-40"
								style="background-image: radial-gradient(circle at 85% 0%, white, transparent 60%);"
							></div>
						</div>
						<div class="px-5 pb-5">
							<div class="-mt-10 flex items-end justify-between">
								<Avatar.Root class="size-20 ring-4 ring-white dark:ring-neutral-900">
									{#if data.user.image}<Avatar.Image
											src={data.user.image}
											alt={data.user.name}
										/>{/if}
									<Avatar.Fallback
										class="bg-gradient-to-br from-red-600 to-orange-500 text-xl font-semibold text-white"
									>
										{initials}
									</Avatar.Fallback>
								</Avatar.Root>
								<Badge
									class="mb-1 gap-1 rounded-lg  bg-red-50 px-2.5 py-1 text-red-700 dark:bg-red-500/15 dark:text-red-300"
								>
									<Crown class="size-3" />{data.user.role}
								</Badge>
							</div>
							<div class="mt-3">
								<h2 class="text-xl font-bold">{data.user.name}</h2>
								<p class="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
									<Mail class="size-3.5" />
									{data.user.email}
								</p>
							</div>
						</div>
					</Card.Root>

					<!-- stat tiles -->
					<div class="grid motion-preset-slide-up grid-cols-2 gap-3">
						<div class="rounded-lg bg-white p-4 shadow-sm dark:bg-neutral-900">
							<div
								class="mb-3 inline-flex rounded-lg bg-red-50 p-2 text-red-600 dark:bg-red-500/15 dark:text-red-400"
							>
								<Crown class="size-4" />
							</div>
							<p class="text-[0.7rem] text-muted-foreground">Role</p>
							<p class="text-sm font-semibold">{data.user.role}</p>
						</div>
						<div class="rounded-lg bg-white p-4 shadow-sm dark:bg-neutral-900">
							<div
								class="mb-3 inline-flex rounded-lg p-2 {data.user.emailVerified
									? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
									: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'}"
							>
								{#if data.user.emailVerified}<ShieldCheck class="size-4" />{:else}<ShieldAlert
										class="size-4"
									/>{/if}
							</div>
							<p class="text-[0.7rem] text-muted-foreground">Email status</p>
							<p class="text-sm font-semibold">
								{data.user.emailVerified ? 'Verified' : 'Unverified'}
							</p>
						</div>
						<div class="rounded-lg bg-white p-4 shadow-sm dark:bg-neutral-900">
							<div
								class="mb-3 inline-flex rounded-lg bg-orange-100 p-2 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"
							>
								<Calendar class="size-4" />
							</div>
							<p class="text-[0.7rem] text-muted-foreground">Member since</p>
							<p class="text-sm font-semibold">{fmt(data.user.createdAt)}</p>
						</div>
						<div class="rounded-lg bg-white p-4 shadow-sm dark:bg-neutral-900">
							<div
								class="mb-3 inline-flex rounded-lg bg-red-50 p-2 text-red-600 dark:bg-red-500/15 dark:text-red-400"
							>
								<Monitor class="size-4" />
							</div>
							<p class="text-[0.7rem] text-muted-foreground">Active sessions</p>
							<p class="text-sm font-semibold">{data.sessions.length}</p>
						</div>
					</div>

					<!-- profile photo -->
					<Card.Root
						class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg  bg-white py-0 shadow-sm dark:bg-neutral-900"
					>
						<Card.Header class="  px-5 pt-5 pb-3">
							<Card.Title class="text-base">Profile photo</Card.Title>
							<Card.Description>Shown on your profile and across the app.</Card.Description>
						</Card.Header>
						<Card.Content class="px-5 pt-0 pb-5">
							<div class="flex items-center gap-4">
								<Avatar.Root class="size-16 shrink-0 ring-2 ring-orange-400/60">
									{#if data.user.image}<Avatar.Image
											src={data.user.image}
											alt={data.user.name}
										/>{/if}
									<Avatar.Fallback
										class="bg-gradient-to-br from-red-600 to-orange-500 text-lg font-semibold text-white"
									>
										{initials}
									</Avatar.Fallback>
								</Avatar.Root>

								<div class="min-w-0 flex-1 space-y-2">
									<div class="flex flex-wrap items-center gap-2">
										<form
											bind:this={avatarForm}
											method="POST"
											action="?/uploadAvatar"
											enctype="multipart/form-data"
											use:enhance={run('uploadAvatar', { reset: true })}
										>
											<input
												bind:this={fileInput}
												type="file"
												name="avatar"
												accept="image/png,image/jpeg,image/webp,image/gif"
												class="sr-only"
												tabindex="-1"
												onchange={onPickAvatar}
											/>
											<Button
												type="button"
												class="rounded-lg p-2 text-xs"
												onclick={() => fileInput?.click()}
												disabled={loading === 'uploadAvatar'}
											>
												{#if loading === 'uploadAvatar'}<Loader2
														class="mr-2 size-2 animate-spin"
													/>{:else}<Upload class="mr-2 size-3" />{/if}
												Upload
											</Button>
										</form>

										{#if data.user.image}
											<form method="POST" action="?/removeAvatar" use:enhance={run('removeAvatar')}>
												<Button
													type="submit"
													variant="ghost"
													class=" rounded-lg bg-red-50 p-2 px-4 text-xs text-red-600 hover:bg-red-100 hover:text-red-700 dark:bg-red-500/15 dark:hover:bg-red-500/20"
													disabled={loading === 'removeAvatar'}
												>
													{#if loading === 'removeAvatar'}<Loader2
															class="mr-2 size-4 animate-spin"
														/>{/if}
													Remove
												</Button>
											</form>
										{/if}
									</div>
									<p class="text-[0.7rem] text-muted-foreground">
										PNG, JPG, WebP or GIF. Max 2 MB.
									</p>
								</div>
							</div>

							{#if avatarError || msg('uploadAvatar') || msg('removeAvatar')}
								<div class="mt-4 space-y-2">
									{#if avatarError}
										<div
											class="flex items-center gap-2 rounded-lg bg-red-100 px-3.5 py-2.5 text-sm font-medium text-red-700 dark:bg-red-500/15 dark:text-red-400"
											role="status"
										>
											<AlertCircle class="size-4 shrink-0" />
											{avatarError}
										</div>
									{/if}
									{@render feedback('uploadAvatar')}
									{@render feedback('removeAvatar')}
								</div>
							{/if}
						</Card.Content>
					</Card.Root>

					<!-- personal info (read-only) -->
					<Card.Root
						class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg  bg-white py-0 shadow-sm dark:bg-neutral-900"
					>
						<Card.Header class="  px-5 pt-5 pb-3">
							<Card.Title class="text-base">Personal information</Card.Title>
							<Card.Description>This is shown across the app.</Card.Description>
						</Card.Header>
						<Card.Content class="space-y-4 px-5 pt-0 pb-2">
							<div class="space-y-2">
								<Label for="name">Full name</Label>
								<Input id="name" class={inputCls} value={data.user.name} disabled />
							</div>
							<div class="space-y-2">
								<Label>Role</Label>
								<Input value={data.user.role} class={inputCls} disabled />
							</div>
						</Card.Content>
						<Card.Footer class="flex-col items-stretch gap-3   px-5 pt-3 pb-5">
							<p class="text-center text-[0.7rem] text-muted-foreground">
								Last updated {fmt(data.user.updatedAt, true)}
							</p>
						</Card.Footer>
					</Card.Root>

					<!-- email (read-only) -->
					<Card.Root
						class="gap-0 overflow-hidden rounded-lg  bg-white py-0 shadow-sm dark:bg-neutral-900"
					>
						<Card.Header class="  px-5 pt-5 pb-3">
							<Card.Title class="text-base">Email address</Card.Title>
							<Card.Description>Contact support to change your email address.</Card.Description>
						</Card.Header>
						<Card.Content class="space-y-2 px-5 pt-0 pb-5">
							<Label for="email">Email</Label>
							<Input id="email" type="email" class={inputCls} value={data.user.email} disabled />
						</Card.Content>
					</Card.Root>

					<!-- sign-in methods -->
					<Card.Root
						class="gap-0 overflow-hidden rounded-lg  bg-white py-0 shadow-sm dark:bg-neutral-900"
					>
						<Card.Header class="  px-5 pt-5 pb-3">
							<Card.Title class="text-base">Sign-in methods</Card.Title>
							<Card.Description>Ways you can access your account.</Card.Description>
						</Card.Header>
						<Card.Content class="space-y-2 px-5 pt-0 pb-5">
							{#each data.accounts as acc (acc.id)}
								<div
									class="flex items-center gap-3 rounded-lg bg-neutral-100 p-3 dark:bg-neutral-800"
								>
									<div
										class="rounded-lg bg-orange-100 p-2 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"
									>
										<Link2 class="size-4" />
									</div>
									<div class="min-w-0 flex-1">
										<p class="text-sm font-semibold">{providerLabel(acc.providerId)}</p>
										<p class="text-[0.7rem] text-muted-foreground">
											Added {fmt(acc.createdAt)}
										</p>
									</div>
									<Badge
										class="rounded-lg  bg-white text-xs font-medium text-neutral-600 shadow-xs dark:bg-neutral-900 dark:text-neutral-300"
									>
										Connected
									</Badge>
								</div>
							{/each}
						</Card.Content>
					</Card.Root>
				{/if}

				<!-- ============ SECURITY ============ -->
				{#if active === 'security'}
					<Card.Root
						class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg  bg-white py-0 shadow-sm dark:bg-neutral-900"
					>
						<form
							method="POST"
							action="?/changePassword"
							use:enhance={run('changePassword', { reset: true })}
						>
							<Card.Header class="  px-5 pt-5 pb-3">
								<Card.Title class="text-base">Change password</Card.Title>
								<Card.Description>Use at least 8 characters.</Card.Description>
							</Card.Header>
							<Card.Content class="space-y-4 px-5 pt-0 pb-2">
								<div class="space-y-2">
									<Label for="currentPassword">Current password</Label>
									<Input
										id="currentPassword"
										name="currentPassword"
										type="password"
										class={inputCls}
										autocomplete="current-password"
										required
									/>
								</div>
								<div class="space-y-2">
									<Label for="newPassword">New password</Label>
									<Input
										id="newPassword"
										name="newPassword"
										type="password"
										class={inputCls}
										autocomplete="new-password"
										minlength={8}
										required
									/>
								</div>
								<div class="space-y-2">
									<Label for="confirmPassword">Confirm new password</Label>
									<Input
										id="confirmPassword"
										name="confirmPassword"
										type="password"
										class={inputCls}
										autocomplete="new-password"
										minlength={8}
										required
									/>
								</div>
								<label
									class="flex items-center gap-3 rounded-lg bg-neutral-100 p-3.5 text-sm dark:bg-neutral-800"
								>
									<input
										type="checkbox"
										name="revokeOtherSessions"
										checked
										class="size-4 accent-red-600"
									/>
									Sign out of all other devices after changing
								</label>
								{@render feedback('changePassword')}
							</Card.Content>
							<Card.Footer class="  px-5 pt-3 pb-5">
								<Button
									type="submit"
									class="h-11 w-full rounded-lg"
									disabled={loading === 'changePassword'}
								>
									{#if loading === 'changePassword'}<Loader2
											class="mr-2 size-4 animate-spin"
										/>{/if}
									Update password
								</Button>
							</Card.Footer>
						</form>
					</Card.Root>
				{/if}

				<!-- ============ SESSIONS ============ -->
				{#if active === 'sessions'}
					<div class="flex motion-preset-slide-up items-center justify-between">
						<p class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
							{data.sessions.length} device{data.sessions.length === 1 ? '' : 's'}
						</p>
						{#if otherSessions.length > 0}
							<form
								method="POST"
								action="?/revokeOtherSessions"
								use:enhance={run('revokeOtherSessions')}
							>
								<Button
									type="submit"
									class="h-9 rounded-lg bg-red-50 px-3.5 text-xs font-semibold text-red-600 hover:bg-red-100 dark:bg-red-500/15 dark:hover:bg-red-500/20"
									disabled={loading === 'revokeOtherSessions'}
								>
									{#if loading === 'revokeOtherSessions'}<Loader2
											class="mr-2 size-3.5 animate-spin"
										/>{/if}
									Sign out others
								</Button>
							</form>
						{/if}
					</div>

					<div class="motion-preset-slide-up space-y-3">
						{#each data.sessions as s (s.id)}
							{@const ua = parseUA(s.userAgent)}
							{@const isCurrent = s.token === data.currentSessionToken}
							<div
								class="flex items-center gap-3 rounded-lg bg-white p-4 shadow-sm dark:bg-neutral-900"
							>
								<div
									class="rounded-lg p-2.5 {isCurrent
										? 'bg-gradient-to-br from-red-600 to-orange-500 text-white'
										: 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'}"
								>
									{#if ua.mobile}<Smartphone class="size-5" />{:else}<Monitor class="size-5" />{/if}
								</div>
								<div class="min-w-0 flex-1">
									<p class="flex flex-wrap items-center gap-2 text-sm font-semibold">
										{ua.label}
										{#if isCurrent}
											<Badge
												class="gap-1 rounded-lg  bg-red-50 text-[0.65rem] text-red-700 dark:bg-red-500/15 dark:text-red-300"
											>
												<span class="size-1.5 rounded-lg bg-red-500"></span> This device
											</Badge>
										{/if}
									</p>
									<p class="truncate text-[0.7rem] text-muted-foreground">
										{s.ipAddress ?? 'Unknown IP'} · {fmt(s.createdAt, true)}
									</p>
								</div>
								{#if !isCurrent}
									<form method="POST" action="?/revokeSession" use:enhance={run('revokeSession')}>
										<input type="hidden" name="token" value={s.token} />
										<Button
											type="submit"
											variant="ghost"
											size="icon"
											aria-label="Revoke session"
											class="rounded-lg bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 dark:bg-red-500/15 dark:hover:bg-red-500/20"
										>
											<Trash2 class="size-4" />
										</Button>
									</form>
								{/if}
							</div>
						{/each}
					</div>

					{#if msg('revokeSession') || msg('revokeOtherSessions')}
						<div class="space-y-2">
							{@render feedback('revokeSession')}
							{@render feedback('revokeOtherSessions')}
						</div>
					{/if}
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	/* Re-skins shadcn tokens (buttons, inputs, badges, focus rings) for this page only. */
	.theme {
		--primary: oklch(0.577 0.245 27.325); /* red-600 */
		--primary-foreground: oklch(0.985 0 0);
		--ring: oklch(0.577 0.245 27.325); /* red-600 */
		--accent: oklch(0.97 0.01 20);
		--accent-foreground: oklch(0.4 0.12 30);
	}
	:global(.dark) .theme {
		--primary: oklch(0.637 0.237 25.331); /* red-500 */
		--primary-foreground: oklch(0.985 0 0);
		--ring: oklch(0.637 0.237 25.331); /* red-500 */
		--accent: oklch(0.27 0.05 40);
		--accent-foreground: oklch(0.95 0.05 80);
	}
</style>
