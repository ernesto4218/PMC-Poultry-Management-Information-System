<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import type { PageProps } from './$types';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { toast } from 'svelte-sonner';

	let { data, form }: PageProps = $props();

	// ---------- Config ----------
	// Saved values for "Passed" / "Not passed" (same as the review page)
	const CHECK = '✓';
	const WRONG = '✗';

	const METRIC_SECTIONS = [
		{ key: 'equipment', label: 'Equipment' },
		{ key: 'environment', label: 'Environment' },
		{ key: 'chicken_health', label: 'Chicken health' },
		{ key: 'surroundings', label: 'Surroundings' },
		{ key: 'farm_cleanliness', label: 'Farm cleanliness' }
	];
	const HEADER_FIELDS = [
		{ name: 'farm', label: 'Farm' },
		{ name: 'chick_in_date', label: 'Chick-in date' },
		{ name: 'checklist_day', label: 'Checklist day' },
		{ name: 'validated_by', label: 'Validated by' },
		{ name: 'date_of_visit', label: 'Date of visit' }
	];
	const SEG_FIELDS = [
		{ name: 'weight', label: 'Weight', mode: 'decimal' },
		{ name: 'heads', label: 'Heads', mode: 'numeric' },
		{ name: 'perc_percent', label: 'Perc %', mode: 'decimal' },
		{ name: 'sampling', label: 'Sampling', mode: 'text', wide: true }
	];
	const TABS = [
		{ value: 'all', label: 'All' },
		{ value: 'draft', label: 'Drafts' },
		{ value: 'submitted', label: 'Submitted' }
	];

	// Fixed locale and time zone so server and browser print the same text
	const dateTime = new Intl.DateTimeFormat('en-PH', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: 'Asia/Manila'
	});
	const fmt = (d: Date | string | null | undefined) => (d ? dateTime.format(new Date(d)) : '');

	const cardRoot = 'gap-0 overflow-hidden py-0';
	const cardHead = 'border-b px-4 py-3 [.border-b]:pb-3';

	// ---------- Working copy of the selected checklist ----------
	function normalizeMark(v: unknown) {
		const s = String(v ?? '')
			.trim()
			.toLowerCase();
		if (['✓', '✔', '☑', 'check', 'checked', 'y', 'yes', 'pass', 'passed', 'true', '1'].includes(s))
			return CHECK;
		if (
			[
				'✗',
				'✘',
				'x',
				'❌',
				'wrong',
				'n',
				'no',
				'fail',
				'failed',
				'not passed',
				'false',
				'0'
			].includes(s)
		)
			return WRONG;
		return '';
	}

	function prepare(raw: any) {
		if (!raw) return null;
		const copy = structuredClone($state.snapshot(raw));
		copy.header ??= {};
		for (const { key } of METRIC_SECTIONS) {
			for (const row of copy[key] ?? []) row.pass = normalizeMark(row.pass);
		}
		return copy;
	}

	let loaded = data.selected;
	let draft = $state<any>(prepare(data.selected?.data));

	// Reset the working copy only when a different submission (or a fresh load) arrives
	$effect(() => {
		const next = data.selected;
		if (next !== loaded) {
			loaded = next;
			draft = prepare(next?.data);
		}
	});

	const editing = $derived(data.mode === 'edit' && !!data.selected?.canEdit);
	let busy = $state(false);

	function setMark(row: any, mark: string) {
		row.pass = row.pass === mark ? '' : mark; // tap again to clear
	}

	function notPassedIn(rows: any[] | undefined) {
		return (rows ?? []).filter((r) => r.pass === WRONG).length;
	}

	// ---------- List ----------
	let q = $state('');
	const items = $derived.by(() => {
		const term = q.trim().toLowerCase();
		if (!term) return data.items;
		return data.items.filter((i) =>
			[i.summary.farm, i.ownerName, i.ownerEmail, i.address, i.summary.checklistDay]
				.filter(Boolean)
				.join(' ')
				.toLowerCase()
				.includes(term)
		);
	});

	function link(opts: { id?: string; mode?: string; status?: string } = {}) {
		const sp = new URLSearchParams();
		const status = opts.status ?? data.status;
		if (status !== 'all') sp.set('status', status);
		if (opts.id) sp.set('id', opts.id);
		if (opts.mode) sp.set('mode', opts.mode);
		const qs = sp.toString();
		return qs ? `?${qs}` : '?';
	}

	const ownerLabel = (o: { ownerName?: string | null; ownerEmail?: string | null }) =>
		o.ownerName || o.ownerEmail || 'Unknown user';

	const justSaved = $derived(page.url.searchParams.get('saved') === '1');
	let showSkeleton = $state(false);
	let skeletonTimer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		if (navigating.to) {
			skeletonTimer = setTimeout(() => (showSkeleton = true), 120);
		} else {
			clearTimeout(skeletonTimer);
			showSkeleton = false;
		}
		return () => clearTimeout(skeletonTimer);
	});

	// Show a success toast once when arriving from a save
	let savedAnnounced = false;
	$effect(() => {
		if (justSaved && !savedAnnounced) {
			savedAnnounced = true;
			toast.success('Changes saved');
		} else if (!justSaved) {
			savedAnnounced = false;
		}
	});

	// Show server validation errors as a toast (deduped by signature)
	let lastErrorsSig = '';
	$effect(() => {
		const errs = data.selected?.errors ?? [];
		const sig = errs.map((e: any) => `${e.field}:${e.issue}`).join('|');
		if (errs.length > 0 && sig !== lastErrorsSig) {
			lastErrorsSig = sig;
			toast.error('Check these fields', {
				description: errs.map((e: any) => `${e.field}: ${e.issue}`).join(' • ')
			});
		} else if (errs.length === 0) {
			lastErrorsSig = '';
		}
	});

	const currentStatus = $derived(
		//@ts-ignore
		(navigating.to?.searchParams.get('status') ?? data.status) as typeof data.status
	);
</script>

<!-- Draft / Submitted pill -->
{#snippet statusBadge(status: string)}
	<Badge
		variant="secondary"
		class="shrink-0 {status === 'submitted'
			? 'bg-green-100 text-green-800'
			: 'bg-amber-100 text-amber-800'}"
	>
		{status === 'submitted' ? 'Submitted' : 'Draft'}
	</Badge>
{/snippet}

<!-- A text field that shows as an input when editing and as plain text when viewing -->
{#snippet field(
	obj: any,
	key: string,
	label: string,
	opts: { mode?: string; area?: boolean; cls?: string } = {}
)}
	<div class={opts.cls ?? ''}>
		{#if editing}
			<Label class="flex flex-col items-stretch gap-1.5">
				{label}
				{#if opts.area}
					<Textarea rows={3} bind:value={obj[key]} />
				{:else}
					<Input bind:value={obj[key]} inputmode={opts.mode as any} placeholder={label} />
				{/if}
			</Label>
		{:else}
			<p class="text-xs text-muted-foreground">{label}</p>
			<p class="text-sm whitespace-pre-wrap">{obj[key] || '—'}</p>
		{/if}
	</div>
{/snippet}

<!-- Passed / Not passed: buttons when editing, a badge when viewing -->
{#snippet mark(row: any)}
	{#if editing}
		<div class="flex shrink-0 gap-1.5" role="group" aria-label={row.metric}>
			<Button
				type="button"
				variant="outline"
				title="Passed"
				aria-label="Passed"
				aria-pressed={row.pass === CHECK}
				onclick={() => setMark(row, CHECK)}
				class="h-9 min-w-11 gap-1.5 px-2.5 {row.pass === CHECK
					? 'border-green-600 bg-green-600 text-white hover:bg-green-700 hover:text-white'
					: 'text-muted-foreground'}"
			>
				<svg
					class="size-5"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="3"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M5 12.5l4.5 4.5L19 7.5" />
				</svg>
				<span class="hidden text-xs font-semibold sm:inline">Passed</span>
			</Button>
			<Button
				type="button"
				variant="outline"
				title="Not passed"
				aria-label="Not passed"
				aria-pressed={row.pass === WRONG}
				onclick={() => setMark(row, WRONG)}
				class="h-9 min-w-11 gap-1.5 px-2.5 {row.pass === WRONG
					? 'border-red-600 bg-red-600 text-white hover:bg-red-700 hover:text-white'
					: 'text-muted-foreground'}"
			>
				<svg
					class="size-5"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="3"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M6 6l12 12M18 6L6 18" />
				</svg>
				<span class="hidden text-xs font-semibold sm:inline">Not passed</span>
			</Button>
		</div>
	{:else if row.pass === CHECK}
		<Badge variant="secondary" class="shrink-0 bg-green-100 text-green-800">Passed</Badge>
	{:else if row.pass === WRONG}
		<Badge variant="destructive" class="shrink-0">Not passed</Badge>
	{:else}
		<Badge variant="outline" class="shrink-0 text-muted-foreground">Not marked</Badge>
	{/if}
{/snippet}

<div class="min-h-screen bg-muted/40">
	<div class="mx-auto max-w-6xl px-4 py-6 pb-10">
		<!-- Page header -->
		<div class="mb-5 border-l-4 border-primary pl-3">
			<h1 class="text-2xl font-bold">Submissions</h1>
			<p class="mt-0.5 text-sm text-muted-foreground">
				{data.isAdmin ? 'Checklists from all users' : 'Your checklists'}
			</p>
		</div>

		<div class="grid gap-6 lg:grid-cols-5">
			<!-- ============ List ============ -->
			<section class="lg:col-span-2 {data.selected ? 'hidden lg:block' : ''}">
				<div class="mb-3 space-y-3">
					<Tabs.Root value={data.status} onValueChange={(v) => goto(link({ status: v }))}>
						<Tabs.List>
							{#each TABS as tab}
								<Tabs.Trigger value={tab.value} class="data-[state=active]:text-primary">
									{tab.label}
								</Tabs.Trigger>
							{/each}
						</Tabs.List>
					</Tabs.Root>

					<Input
						type="search"
						bind:value={q}
						placeholder={data.isAdmin ? 'Search farm, user or address' : 'Search farm or address'}
						aria-label="Search submissions"
					/>
				</div>

				{#if items.length === 0}
					<Card.Root class="text-center">
						<Card.Header>
							<Card.Title>{q ? 'No matches' : 'No submissions yet'}</Card.Title>
							<Card.Description>
								{q
									? 'Try a different farm, name or address.'
									: 'Scanned checklists will show up here once they are extracted.'}
							</Card.Description>
						</Card.Header>
					</Card.Root>
				{:else}
					<ul class="space-y-2">
						{#each items as item (item.id)}
							{@const active = data.selected?.id === item.id}
							<li>
								<a
									href={link({ id: item.id })}
									aria-current={active ? 'true' : undefined}
									class="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
								>
									<Card.Root
										class="gap-1 px-3 py-3 transition-colors {active
											? 'border-primary ring-1 ring-primary'
											: 'hover:border-foreground/30'}"
									>
										<div class="flex items-start justify-between gap-2">
											<p class="min-w-0 truncate font-semibold">
												{item.summary.farm ?? 'Unnamed farm'}
											</p>
											{@render statusBadge(item.status)}
										</div>

										{#if data.isAdmin}
											<p class="truncate text-sm text-muted-foreground">{ownerLabel(item)}</p>
										{/if}

										<p class="text-xs text-muted-foreground">
											{#if item.summary.dateOfVisit}Visited {item.summary.dateOfVisit}.
											{/if}Updated {fmt(item.updatedAt)}
										</p>

										<div class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium">
											<span class="text-green-700">{item.summary.passed} passed</span>
											<span
												class={item.summary.notPassed > 0
													? 'text-destructive'
													: 'text-muted-foreground'}
											>
												{item.summary.notPassed} not passed
											</span>
											{#if item.issues > 0}
												<span class="text-amber-700">{item.issues} to review</span>
											{/if}
										</div>
									</Card.Root>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</section>

			<!-- ============ Detail ============ -->
			<section class="lg:col-span-3 {data.selected ? '' : 'hidden lg:block'}">
				{#if !data.selected || !draft}
					{#if data.selected}
						<Card.Root class="text-center">
							<Card.Header>
								<Card.Title>This submission has no checklist data</Card.Title>
								<Card.Description>Run extraction on its photo first.</Card.Description>
							</Card.Header>
							<Card.Content class="lg:hidden">
								<Button href={link()} variant="outline">Back to list</Button>
							</Card.Content>
						</Card.Root>
					{:else}
						<Card.Root class="hidden text-center lg:flex">
							<Card.Header>
								<Card.Title>Pick a submission</Card.Title>
								<Card.Description>Choose one from the list to view or edit it.</Card.Description>
							</Card.Header>
						</Card.Root>
					{/if}
				{:else}
					{@const sel = data.selected}

					<Button
						href={link()}
						variant="ghost"
						size="sm"
						class="mb-3 -ml-2 text-primary hover:text-primary lg:hidden"
					>
						<svg
							class="size-4"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.5"
							stroke-linecap="round"
							stroke-linejoin="round"><path d="M15 6l-6 6 6 6" /></svg
						>
						Back to list
					</Button>

					<!-- Title -->
					<Card.Root class="mb-4 gap-0 py-0">
						<Card.Content class="p-4">
							<div class="flex flex-wrap items-start justify-between gap-3">
								<div class="min-w-0">
									<h2 class="truncate text-xl font-bold">{draft.header?.farm || 'Unnamed farm'}</h2>
									<p class="mt-0.5 text-sm text-muted-foreground">{ownerLabel(sel)}</p>
									<p class="mt-0.5 text-xs text-muted-foreground">
										{sel.address ?? 'No address'}. Photo taken {fmt(sel.capturedAt)}. Updated {fmt(
											sel.updatedAt
										)}.
									</p>
								</div>
								<div class="flex items-center gap-2">
									{@render statusBadge(sel.status)}
									{#if !editing && sel.canEdit}
										<Button href={link({ id: sel.id, mode: 'edit' })} size="sm">Edit</Button>
									{/if}
								</div>
							</div>

							<Dialog.Root>
								<Dialog.Trigger class="{buttonVariants({ variant: 'outline', size: 'sm' })} mt-3">
									View scanned photo
								</Dialog.Trigger>
								<Dialog.Content class="max-w-3xl">
									<Dialog.Header>
										<Dialog.Title>Scanned checklist</Dialog.Title>
										<Dialog.Description class="sr-only">
											The original scan for this submission
										</Dialog.Description>
									</Dialog.Header>
									<img
										src="/api/photos/{sel.photoId}/file"
										alt="Scanned checklist"
										loading="lazy"
										class="max-h-[75vh] w-full rounded-md border object-contain"
									/>
								</Dialog.Content>
							</Dialog.Root>
						</Card.Content>
					</Card.Root>

					<form
						method="POST"
						action="?/update"
						class="space-y-5"
						use:enhance={() => {
							busy = true;
							return async ({ update, result }) => {
								await update({ reset: false });
								busy = false;
								if (result.type === 'failure') {
									const errs = (result.data as any)?.errors ?? [];
									if (errs.length) {
										toast.error('Check these fields', {
											description: errs.map((e: any) => `${e.field}: ${e.issue}`).join(' • ')
										});
									}
								}
							};
						}}
					>
						<input type="hidden" name="id" value={sel.id} />
						<input type="hidden" name="data" value={JSON.stringify(draft)} />

						<!-- Visit details -->
						<Card.Root class={cardRoot}>
							<Card.Header class={cardHead}>
								<Card.Title class="text-base">Visit details</Card.Title>
							</Card.Header>
							<Card.Content class="p-4">
								<div class="grid gap-3 sm:grid-cols-2">
									{#each HEADER_FIELDS as f, i}
										{@render field(draft.header, f.name, f.label, {
											cls: i === HEADER_FIELDS.length - 1 ? 'sm:col-span-2' : ''
										})}
									{/each}
								</div>
							</Card.Content>
						</Card.Root>

						<!-- Metric sections -->
						{#each METRIC_SECTIONS as section}
							{@const rows = draft[section.key] ?? []}
							{@const bad = notPassedIn(rows)}
							<Card.Root class={cardRoot}>
								<Card.Header class={cardHead}>
									<Card.Title class="text-base">{section.label}</Card.Title>
									{#if bad > 0}
										<Card.Action>
											<Badge variant="destructive">{bad} not passed</Badge>
										</Card.Action>
									{/if}
								</Card.Header>
								<div class="divide-y">
									{#each rows as row}
										<div class="p-4 {row.pass === WRONG ? 'bg-red-50/60' : ''}">
											<div class="flex items-center justify-between gap-3">
												<p class="min-w-0 text-sm font-medium">{row.metric}</p>
												{@render mark(row)}
											</div>
											{#if editing}
												<Input
													bind:value={row.actual_remarks}
													placeholder="Actual or remarks"
													aria-label="Remarks for {row.metric}"
													class="mt-2"
												/>
											{:else if row.actual_remarks}
												<p class="mt-1 text-sm text-muted-foreground">{row.actual_remarks}</p>
											{/if}
										</div>
									{/each}
								</div>
							</Card.Root>
						{/each}

						<!-- Segregation -->
						<Card.Root class={cardRoot}>
							<Card.Header class={cardHead}>
								<Card.Title class="text-base">Segregation</Card.Title>
							</Card.Header>
							<Card.Content class="space-y-3 p-4">
								{#each draft.segregation ?? [] as row}
									<div class="rounded-lg border p-3">
										<p class="text-sm font-semibold text-primary">{row.size}</p>
										<div class="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
											{#each SEG_FIELDS as f}
												{@render field(row, f.name, f.label, {
													mode: f.mode,
													cls: f.wide ? 'col-span-2 sm:col-span-1' : ''
												})}
											{/each}
										</div>
									</div>
								{/each}
							</Card.Content>
						</Card.Root>

						<!-- Building concerns -->
						<Card.Root class={cardRoot}>
							<Card.Header class={cardHead}>
								<Card.Title class="text-base">Building concerns</Card.Title>
							</Card.Header>
							<Card.Content class="p-4">
								<div class="grid gap-3 md:grid-cols-2">
									{#each ['left_column', 'right_column'] as col}
										{#each draft.building_concerns?.[col] ?? [] as row}
											<div class="rounded-lg border p-3">
												<p class="mb-2 text-sm font-medium">{row.area_of_concern}</p>
												<div class="space-y-2">
													{@render field(row, 'concern_and_urgency', 'Concern and urgency')}
													{@render field(row, 'action', 'Action')}
												</div>
											</div>
										{/each}
									{/each}
								</div>
							</Card.Content>
						</Card.Root>

						<!-- Notes -->
						<Card.Root class={cardRoot}>
							<Card.Header class={cardHead}>
								<Card.Title class="text-base">Notes</Card.Title>
							</Card.Header>
							<Card.Content class="space-y-3 p-4">
								{@render field(draft, 'others', 'Others', { area: true })}
								{@render field(draft, 'actions', 'Actions', { area: true })}
							</Card.Content>
						</Card.Root>

						{#if editing}
							<div
								class="sticky bottom-3 z-10 rounded-xl border bg-background/95 shadow-lg backdrop-blur"
							>
								<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
									<div class="flex w-full gap-2 sm:ml-auto sm:w-auto">
										<Button
											href={link({ id: sel.id })}
											variant="outline"
											class="flex-1 sm:flex-none"
										>
											Cancel
										</Button>
										<Button type="submit" disabled={busy} class="flex-1 sm:flex-none">
											{busy ? 'Saving…' : 'Save changes'}
										</Button>
									</div>
								</div>
							</div>
						{/if}
					</form>
				{/if}
			</section>
		</div>
	</div>
</div>
