<script lang="ts">
	import { enhance } from '$app/forms';
	import { navigating, page } from '$app/state';
	import type { PageProps } from './$types';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { toast } from 'svelte-sonner';

	import SubmissionList from '#lib/components/validator/submissions/SubmissionList.svelte';
	import SubmissionDetail from '#lib/components/validator/submissions/SubmissionDetail.svelte';

	let { data }: PageProps = $props();

	// ---------- Config ----------
	const CHECK = '✓';
	const WRONG = '✗';

	const METRIC_KEYS = [
		'equipment',
		'environment',
		'chicken_health',
		'surroundings',
		'farm_cleanliness'
	] as const;

	// ---------- Formatting ----------
	const dateTime = new Intl.DateTimeFormat('en-PH', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: 'Asia/Manila'
	});
	const fmt = (d: Date | string | null | undefined) => (d ? dateTime.format(new Date(d)) : '');

	// ---------- Working copy ----------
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
		for (const key of METRIC_KEYS) {
			for (const row of copy[key] ?? []) row.pass = normalizeMark(row.pass);
		}
		return copy;
	}

	let loaded = data.selected;
	let draft = $state<any>(prepare(data.selected?.data));

	$effect(() => {
		const next = data.selected;
		if (next !== loaded) {
			loaded = next;
			draft = prepare(next?.data);
		}
	});

	const editing = $derived(data.mode === 'edit' && !!data.selected?.canEdit);
	let busy = $state(false);

	// ---------- List ----------
	let q = $state('');
	const items = $derived.by(() => {
		const term = q.trim().toLowerCase();
		if (!term) return data.items;
		return data.items.filter((i: any) =>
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

	// ---------- Toasts ----------
	const justSaved = $derived(page.url.searchParams.get('saved') === '1');
	let savedAnnounced = false;
	$effect(() => {
		if (justSaved && !savedAnnounced) {
			savedAnnounced = true;
			toast.success('Changes saved');
		} else if (!justSaved) {
			savedAnnounced = false;
		}
	});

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
</script>

<!-- Top loading bar -->
{#if navigating.to}
	<div class="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-red-600"></div>
{/if}

<div class="min-h-screen bg-muted/40">
	<div class="mx-auto max-w-6xl px-4 py-4 pb-10">
		<!-- App bar -->
		<header class="mb-4 flex items-center gap-3">
			<div
				class="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-white shadow-sm"
			>
				<svg
					class="size-5"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="M9 11l3 3L22 4" />
					<path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
				</svg>
			</div>
			<div class="min-w-0 flex-1">
				<h1 class="truncate text-xl font-bold">Submissions</h1>
				<p class="text-xs text-muted-foreground">
					{data.isAdmin ? 'Checklists from all users' : 'Your checklists'}
				</p>
			</div>
		</header>

		<div class="grid gap-4 lg:grid-cols-5">
			<!-- List -->
			<section class="lg:col-span-2 {data.selected ? 'hidden lg:block' : ''}">
				<SubmissionList
					{items}
					status={data.status}
					selectedId={data.selected?.id}
					bind:q
					isAdmin={data.isAdmin}
					{ownerLabel}
					{fmt}
					linkFn={link}
				/>
			</section>

			<!-- Detail -->
			<section class="lg:col-span-3 {data.selected ? '' : 'hidden lg:block'}">
				{#if !data.selected || !draft}
					{#if data.selected}
						<Card.Root class="rounded-2xl text-center">
							<Card.Header>
								<Card.Title>This submission has no checklist data</Card.Title>
								<Card.Description>Run extraction on its photo first.</Card.Description>
							</Card.Header>
							<Card.Content class="lg:hidden">
								<Button href={link()} variant="outline" class="h-11 w-full rounded-full">
									Back to list
								</Button>
							</Card.Content>
						</Card.Root>
					{:else}
						<Card.Root class="hidden rounded-2xl text-center lg:flex">
							<Card.Header>
								<Card.Title>Pick a submission</Card.Title>
								<Card.Description>Choose one from the list to view or edit it.</Card.Description>
							</Card.Header>
						</Card.Root>
					{/if}
				{:else}
					{@const sel = data.selected}
					<form
						method="POST"
						action="?/update"
						class="space-y-4"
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
						<SubmissionDetail {sel} {draft} {editing} {ownerLabel} {fmt} linkFn={link} {busy} />
					</form>
				{/if}
			</section>
		</div>
	</div>
</div>
