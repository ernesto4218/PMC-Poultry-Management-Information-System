<script lang="ts">
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { useSidebar } from '#lib/components/ui/sidebar/index.js';
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';

	import {
		ChevronsUpDown,
		ChevronDown,
		LogOut,
		User,
		ShieldQuestionMark,
		LayoutDashboard,
		ChartNoAxesCombined,
		Settings,
		Warehouse,
		MapPinHouseIcon,
		Birdhouse,
		BookCopy,
		Wallet,
		Package,
		PackageCheck,
		Truck,
		UserPlus,
		MapPin,
		Users,
		UserShield,
		UsersCollaborationIcon,
		Bird,
		Newspaper,
		Pill,
		SquareBookmark,
		MemoryStickIcon,
		ListOrdered,
		CpuIcon,
		ClipboardCheck,
		ShoppingBag
	} from '@lucide/svelte';
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { authClient } from '#lib/auth-client.ts';
	import { toast } from 'svelte-sonner';
	import { Collapsible } from 'bits-ui';

	type NavChild = { title: string; url: string; icon: typeof LayoutDashboard };
	type NavItem = {
		title: string;
		url: string;
		icon: typeof LayoutDashboard;
		children?: NavChild[];
		badge?: string;
	};
	type NavGroup = { label?: string; items: NavItem[] };

	const sidebar = useSidebar();
	// Icon-only rail on desktop (on mobile the sidebar is a full sheet)
	let isCollapsed = $derived(sidebar.state === 'collapsed' && !sidebar.isMobile);

	async function handleSignOut() {
		const { error } = await authClient.signOut();

		if (error) {
			toast.error(error.message ?? 'Failed to sign out');
			return;
		}

		await invalidateAll(); // clear any cached user/session data
		goto('/login');
	}

	/**
	 * Grouped by how people actually work:
	 * look at the numbers → run the farms → keep supply moving → move trucks → handle money.
	 */
	const mainGroups: NavGroup[] = [
		{
			items: [
				{ title: 'Dashboard', url: '/admin/dashboard', icon: LayoutDashboard },
				{ title: 'Analytics', url: '/admin/analytics', icon: ChartNoAxesCombined }
			]
		},
		{
			label: 'Production',
			items: [
				{ title: 'Farms', url: '/admin/farms', icon: Warehouse },
				{ title: 'Farm map', url: '/admin/farm-map', icon: MapPinHouseIcon },
				{
					title: 'Chick batching',
					url: '/admin/chick-batch',
					icon: Birdhouse,
					children: [
						{ title: 'Batches', url: '/admin/chick-batch', icon: Bird },
						{ title: 'Reports', url: '/admin/chick-batch/reports', icon: Newspaper }
					]
				},
				{
					title: 'Med guide',
					url: '/admin/med-guide',
					icon: BookCopy,
					children: [
						{ title: 'Medicine', url: '/admin/med-guide/medicine', icon: Pill },
						{ title: 'CCS', url: '/admin/med-guide/ccs', icon: SquareBookmark },
						{ title: 'CON', url: '/admin/med-guide/con', icon: SquareBookmark },
						{ title: 'Memory', url: '/admin/med-guide/memory', icon: MemoryStickIcon },
						{ title: 'Reports', url: '/admin/med-guide/med-reports', icon: Newspaper }
					]
				}
			]
		},
		{
			label: 'Supply',
			items: [
				{ title: 'Suppliers', url: '/admin/suppliers', icon: Package },
				{
					title: 'Feed planner',
					url: '/admin/planner',
					icon: PackageCheck,
					children: [
						{ title: 'Feed ordering', url: '/admin/planner/order', icon: ShoppingBag },
						{ title: 'Approved', url: '/admin/planner/approved', icon: PackageCheck }
					]
				}
			]
		},
		{
			label: 'Fleet',
			items: [
				{ title: 'Trucks', url: '/admin/trucks', icon: Truck },
				{ title: 'Drivers', url: '/admin/drivers', icon: UserPlus },
				{ title: 'GPS tracking', url: '/admin/gps-tracking', icon: MapPin, badge: 'Live' }
			]
		},
		{
			label: 'Finance',
			items: [
				{
					title: 'Budget placement',
					url: '/admin/budget-placement',
					icon: Wallet,
					children: [
						{ title: 'Particulars', url: '/admin/budget-placement/particulars', icon: ListOrdered },
						{ title: 'Generator', url: '/admin/budget-placement/generator', icon: CpuIcon },
						{ title: 'Approved', url: '/admin/budget-placement/approved', icon: ClipboardCheck },
						{ title: 'Memory', url: '/admin/budget-placement/memories', icon: MemoryStickIcon }
					]
				}
			]
		},
		{
			label: 'Administration',
			items: [
				{
					title: 'Team accounts',
					url: '/admin/accounts',
					icon: Users,
					children: [
						{ title: 'Accounts', url: '/admin/accounts', icon: Users },
						{ title: 'Validators', url: '/admin/accounts/validators', icon: UserShield },
						{ title: 'Managers', url: '/admin/accounts/managers', icon: UsersCollaborationIcon },
						{ title: 'Users', url: '/admin/accounts/users', icon: User }
					]
				},
				{ title: 'Settings', url: '/admin/settings', icon: Settings },
				{ title: 'Help & support', url: '/admin/support', icon: ShieldQuestionMark }
			]
		}
	];

	let { data } = $props();
	let user = $derived(data.session.user);

	/**
	 * Pick the single most-specific child that matches the current path.
	 * Prevents `/admin/chick-batch` from being highlighted when the user is
	 * actually on `/admin/chick-batch/reports`.
	 */
	function activeChildHref(pathname: string, children: NavChild[] | undefined): string | undefined {
		return children
			?.filter((c) => pathname === c.url || pathname.startsWith(c.url + '/'))
			?.sort((a, b) => b.url.length - a.url.length)[0]?.url;
	}

	const rowBase =
		'group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[0.8rem] transition-colors duration-150';
	const rowActive = 'bg-red-50 font-medium text-red-700';
	const rowIdle = 'text-gray-600 hover:bg-gray-100/80 hover:text-gray-900';
</script>

{#snippet activeBar()}
	<span class="absolute top-1/2 -left-2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-amber-500"
	></span>
{/snippet}

{#snippet navItem(nav: NavItem)}
	{@const isActive = page.url.pathname === nav.url || page.url.pathname.startsWith(nav.url + '/')}
	{@const Icon = nav.icon}
	<!-- One sub-item lights up at a time (collapsed flyout and expanded list share this) -->
	{@const activeChild = activeChildHref(page.url.pathname, nav.children)}

	{#if nav.children && isCollapsed}
		<!-- Collapsed rail: parent opens a flyout with its sub-links -->
		<Sidebar.MenuItem>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Sidebar.MenuButton
							{...props}
							{isActive}
							tooltipContent={nav.title}
							class="relative flex w-full items-center justify-center rounded-lg px-0 py-2 transition-colors {isActive
								? rowActive
								: rowIdle}"
						>
							{#if isActive}{@render activeBar()}{/if}
							<Icon
								size={18}
								class="shrink-0 {isActive
									? 'text-red-600'
									: 'text-gray-400 group-hover:text-gray-700'}"
							/>
						</Sidebar.MenuButton>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content side="right" align="start" class="w-48 border-gray-200 shadow-lg">
					<DropdownMenu.Label class="text-xs font-medium text-gray-500">
						{nav.title}
					</DropdownMenu.Label>
					<DropdownMenu.Separator />
					{#each nav.children as sub}
						{@const SubIcon = sub.icon}
						{@const subActive = activeChild === sub.url}
						<DropdownMenu.Item
							onSelect={() => goto(sub.url)}
							class="flex items-center gap-2 text-xs {subActive
								? 'bg-red-50 font-medium text-red-700'
								: 'text-gray-600'}"
						>
							<SubIcon size={15} class="shrink-0 {subActive ? 'text-red-600' : 'text-gray-400'}" />
							<span>{sub.title}</span>
						</DropdownMenu.Item>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</Sidebar.MenuItem>
	{:else if nav.children}
		<!-- Expanded: collapsible item with a guide line down its sub-links -->
		<Collapsible.Root open={isActive} class="group/collapsible">
			{#snippet child({ props })}
				<Sidebar.MenuItem {...props}>
					<Collapsible.Trigger>
						{#snippet child({ props: triggerProps })}
							<Sidebar.MenuButton {...triggerProps} {isActive} tooltipContent={nav.title}>
								{#snippet child({ props: buttonProps })}
									<button
										{...buttonProps}
										type="button"
										class="{rowBase} {isActive ? rowActive : rowIdle}"
									>
										{#if isActive}{@render activeBar()}{/if}
										<Icon
											size={18}
											class="shrink-0 {isActive
												? 'text-red-600'
												: 'text-gray-400 group-hover:text-gray-700'}"
										/>
										<span class="truncate">{nav.title}</span>
										<ChevronDown
											class="ms-auto size-3.5 shrink-0 text-gray-400 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180"
										/>
									</button>
								{/snippet}
							</Sidebar.MenuButton>
						{/snippet}
					</Collapsible.Trigger>

					<Collapsible.Content>
						<Sidebar.MenuSub class="mx-0 ms-[1.15rem] mt-0.5 gap-0.5 border-l border-gray-200 ps-2">
							{#each nav.children as sub}
								{@const subActive = activeChild === sub.url}
								{@const SubIcon = sub.icon}
								<Sidebar.MenuSubItem>
									<Sidebar.MenuSubButton isActive={subActive}>
										{#snippet child({ props })}
											<a
												href={sub.url}
												{...props}
												class="group relative flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[0.78rem] transition-colors {subActive
													? 'bg-red-50 font-medium text-red-700'
													: 'text-gray-500 hover:bg-gray-100/80 hover:text-gray-900'}"
											>
												{#if subActive}
													<span
														class="absolute top-1/2 -left-[0.55rem] h-4 w-px -translate-y-1/2 bg-red-500"
													></span>
												{/if}
												<SubIcon
													size={15}
													class="shrink-0 transition-colors {subActive
														? 'text-red-600'
														: 'text-gray-400 group-hover:text-gray-700'}"
												/>
												<span class="truncate">{sub.title}</span>
											</a>
										{/snippet}
									</Sidebar.MenuSubButton>
								</Sidebar.MenuSubItem>
							{/each}
						</Sidebar.MenuSub>
					</Collapsible.Content>
				</Sidebar.MenuItem>
			{/snippet}
		</Collapsible.Root>
	{:else}
		<!-- Regular nav item -->
		<Sidebar.MenuItem>
			<Sidebar.MenuButton {isActive} tooltipContent={nav.title}>
				{#snippet child({ props })}
					<a
						href={nav.url}
						{...props}
						class="{rowBase} group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 {isActive
							? rowActive
							: rowIdle}"
					>
						{#if isActive}{@render activeBar()}{/if}
						<Icon
							size={18}
							class="shrink-0 {isActive
								? 'text-red-600'
								: 'text-gray-400 group-hover:text-gray-700'}"
						/>
						<span class="truncate group-data-[collapsible=icon]:hidden">{nav.title}</span>
						{#if nav.badge}
							<span
								class="ms-auto flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[0.65rem] font-medium text-amber-700 group-data-[collapsible=icon]:hidden"
							>
								<span class="size-1.5 animate-pulse rounded-full bg-amber-500"></span>
								{nav.badge}
							</span>
						{/if}
					</a>
				{/snippet}
			</Sidebar.MenuButton>
		</Sidebar.MenuItem>
	{/if}
{/snippet}

{#snippet navGroup(group: NavGroup, first: boolean)}
	<Sidebar.Group class="px-0 py-0 {first ? '' : 'mt-4'}">
		{#if group.label}
			<Sidebar.GroupLabel
				class="mb-1 h-6 px-2.5 text-[0.7rem] font-medium tracking-normal text-gray-400 group-data-[collapsible=icon]:hidden"
			>
				{group.label}
			</Sidebar.GroupLabel>
			<!-- Thin divider stands in for the label on the icon rail -->
			<div
				class="mx-2 mb-2 hidden border-t border-gray-100 group-data-[collapsible=icon]:block"
			></div>
		{/if}
		<Sidebar.GroupContent>
			<Sidebar.Menu class="gap-0.5">
				{#each group.items as nav}
					{@render navItem(nav)}
				{/each}
			</Sidebar.Menu>
		</Sidebar.GroupContent>
	</Sidebar.Group>
{/snippet}

<Sidebar.Root collapsible="icon" class="border-r border-gray-100 bg-white text-gray-800">
	<div class="flex h-full flex-col bg-white">
		<!-- Brand / workspace -->
		<Sidebar.Header class="p-3 group-data-[collapsible=icon]:p-2">
			<div
				class="flex items-center gap-2.5 rounded-xl border border-gray-100 bg-gray-50/60 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0"
			>
				<div
					class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-red-700 shadow-sm shadow-red-500/25 group-data-[collapsible=icon]:size-8"
				>
					<img
						alt="Puting Manok Corporation logo"
						src="/company_logo.png"
						class="size-7 object-contain group-data-[collapsible=icon]:size-6"
					/>
				</div>
				<div class="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
					<div class="truncate text-sm leading-tight font-semibold text-gray-900">PMC PMIS</div>
					<div class="flex items-center gap-1.5 text-[0.7rem] text-gray-500">
						<span class="size-1.5 rounded-full bg-amber-500"></span>
						Administrator
						<span class="text-gray-300">/</span>
						<span title="Commit {__APP_COMMIT__}">v{__APP_VERSION__}</span>
					</div>
				</div>
			</div>
		</Sidebar.Header>

		<!-- Primary navigation -->
		<Sidebar.Content class="gap-0 px-3 py-2 pb-4">
			{#each mainGroups as group, i}
				{@render navGroup(group, i === 0)}
			{/each}
		</Sidebar.Content>

		<!-- Profile -->
		<Sidebar.Footer class="border-t border-gray-100 p-3 group-data-[collapsible=icon]:p-2">
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Sidebar.MenuButton
									{...props}
									size="lg"
									class="w-full rounded-lg p-2 transition-colors group-data-[collapsible=icon]:justify-center hover:bg-gray-100/80 data-[state=open]:bg-gray-100"
								>
									<div class="flex w-full flex-row items-center gap-2.5 overflow-hidden">
										<Avatar.Root class="h-8 w-8 shrink-0 ring-2 ring-amber-400/40">
											{#if user?.image}
												<Avatar.Image src={user.image} alt={user?.name ?? 'Avatar'} />
											{/if}
											<Avatar.Fallback
												class="bg-gradient-to-br from-red-600 to-orange-500 text-xs font-semibold text-white"
											>
												{user?.name?.charAt(0)?.toUpperCase() ?? 'A'}
											</Avatar.Fallback>
										</Avatar.Root>

										<div
											class="flex min-w-0 flex-1 flex-col items-start text-left group-data-[collapsible=icon]:hidden"
										>
											<p class="truncate text-xs font-medium text-gray-900">
												{user?.name ?? 'User'}
											</p>
											<p class="truncate text-[0.7rem] text-gray-500">
												{user?.email ?? 'user@putingmanok.com'}
											</p>
										</div>

										<ChevronsUpDown
											class="ml-auto size-4 shrink-0 text-gray-400 group-data-[collapsible=icon]:hidden"
										/>
									</div>
								</Sidebar.MenuButton>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content
							side={isCollapsed ? 'right' : 'top'}
							align="end"
							class="w-56 border-gray-200 shadow-lg"
						>
							<DropdownMenu.Group>
								<DropdownMenu.Item onSelect={() => goto('/admin/profile')}>
									<User class="size-4 text-gray-500" />
									<span class="text-xs font-medium text-gray-700">Profile</span>
								</DropdownMenu.Item>
							</DropdownMenu.Group>

							<DropdownMenu.Separator />

							<DropdownMenu.Group>
								<DropdownMenu.Item onSelect={handleSignOut}>
									<LogOut class="size-4 text-red-600" />
									<span class="text-xs font-medium text-red-600">Log out</span>
								</DropdownMenu.Item>
							</DropdownMenu.Group>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
	</div>

	<!-- Click/drag edge to toggle -->
	<Sidebar.Rail />
</Sidebar.Root>
