<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import ValidatorSidebar from '#lib/components/validator/validator-sidebar.svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { authClient } from '#lib/auth-client.ts';
	import { toast } from 'svelte-sonner';
	import { Bell, User, LogOut } from '@lucide/svelte';

	let { children, data } = $props();

	//@ts-ignore
	let user = $derived(data.session.user);
	let initials = $derived(
		(user?.name ?? 'PMC')
			.split(' ')
			.map((n) => n[0])
			.slice(0, 2)
			.join('')
			.toUpperCase()
	);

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

<Sidebar.Provider class="h-dvh w-full overflow-hidden bg-white">
	<ValidatorSidebar {data} />

	<main class="flex h-full min-w-0 flex-1 flex-col">
		<header
			class="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-gray-100 bg-white/95 px-2 backdrop-blur sm:h-16 sm:gap-3 sm:px-4"
		>
			<Sidebar.Trigger class="shrink-0 text-black hover:bg-gray-100" />

			<div class="min-w-0 flex-1">
				<span class="block truncate text-sm font-semibold text-gray-900 sm:text-base">
					<span class="hidden md:inline">PMC Poultry Management Information System</span>
					<span class="md:hidden">PMC PMIS</span>
				</span>
			</div>

			<div class="flex shrink-0 items-center gap-2 sm:gap-3">
				<Button variant="outline" size="icon" class="relative" aria-label="Notifications">
					<Bell class="h-4 w-4" />
					<span
						class="absolute top-1 right-1 flex h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"
					></span>
				</Button>

				<!-- Avatar = identity menu (Profile + Logout) -->
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<button
								{...props}
								aria-label="Account menu"
								class="rounded-full focus-visible:outline-2 focus-visible:outline-red-500"
							>
								<Avatar.Root class="h-9 w-9 rounded-full border-2 border-blue-100">
									{#if user?.image}
										<Avatar.Image
											src={user.image}
											alt={user?.name ?? 'User'}
											class="rounded-full"
										/>
									{/if}
									<Avatar.Fallback class="bg-red-100 text-xs font-bold text-red-700">
										{initials}
									</Avatar.Fallback>
								</Avatar.Root>
							</button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-56 border-amber-100 shadow-lg">
						<DropdownMenu.Label>
							<div class="min-w-0">
								<p class="truncate text-sm font-semibold">{user?.name ?? 'User'}</p>
								<p class="truncate text-xs text-gray-500">{user?.email ?? ''}</p>
							</div>
						</DropdownMenu.Label>
						<DropdownMenu.Separator />
						<DropdownMenu.Item onSelect={() => goto('/validator/profile')}>
							<User class="size-4 text-gray-500" />
							<span class="text-xs">Profile</span>
						</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={handleSignOut} class="text-red-600">
							<LogOut class="size-4" />
							<span class="text-xs">Log out</span>
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>
		</header>

		<div class="flex-1 overflow-y-auto pb-24 md:pb-0">
			{@render children?.()}
		</div>
	</main>
</Sidebar.Provider>
