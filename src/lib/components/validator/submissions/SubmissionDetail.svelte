<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';

	import StatusBadge from './StatusBadge.svelte';
	import PhotoDialog from './PhotoDialog.svelte';
	import VisitDetailsCard from './VisitDetailsCard.svelte';
	import MetricSection from './MetricSection.svelte';
	import SegregationSection from './SegregationSection.svelte';
	import BuildingConcernsSection from './BuildingConcernsSection.svelte';
	import NotesSection from './NotesSection.svelte';

	let {
		sel,
		draft,
		editing,
		ownerLabel,
		fmt,
		linkFn,
		busy
	}: {
		sel: any;
		draft: any;
		editing: boolean;
		ownerLabel: (o: any) => string;
		fmt: (d: any) => string;
		linkFn: (opts?: any) => string;
		busy: boolean;
	} = $props();

	const METRIC_SECTIONS = [
		{ key: 'equipment', label: 'Equipment' },
		{ key: 'environment', label: 'Environment' },
		{ key: 'chicken_health', label: 'Chicken health' },
		{ key: 'surroundings', label: 'Surroundings' },
		{ key: 'farm_cleanliness', label: 'Farm cleanliness' }
	];
</script>

<!-- Mobile back -->
<Button
	href={linkFn()}
	variant="ghost"
	size="sm"
	class="mb-3 -ml-2 h-10 rounded-full text-red-600 hover:bg-red-50 hover:text-red-700 lg:hidden"
>
	<svg
		class="size-4"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2.5"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path d="M15 6l-6 6 6 6" />
	</svg>
	Back
</Button>

<!-- Header card -->
<Card.Root class="mb-4 motion-preset-slide-up gap-0 rounded-lg py-0">
	<Card.Content class="p-4">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="min-w-0 flex-1">
				<h2 class="truncate text-xl font-bold">{draft.header?.farm || 'Unnamed farm'}</h2>
				<p class="mt-0.5 text-sm text-muted-foreground">{ownerLabel(sel)}</p>
				<p class="mt-0.5 text-xs text-muted-foreground">
					{sel.address ?? 'No address'}. Photo taken {fmt(sel.capturedAt)}. Updated {fmt(
						sel.updatedAt
					)}.
				</p>
			</div>
			<div class="flex items-center gap-2">
				<StatusBadge status={sel.status} />
				{#if !editing && sel.canEdit}
					<Button
						href={linkFn({ id: sel.id, mode: 'edit' })}
						size="sm"
						class="h-9 rounded-full bg-red-600 px-4 hover:bg-red-700"
					>
						Edit
					</Button>
				{/if}
			</div>
		</div>
		<div class="mt-3">
			<PhotoDialog photoId={sel.photoId} />
		</div>
	</Card.Content>
</Card.Root>

<div class="space-y-4">
	<VisitDetailsCard header={draft.header} {editing} />

	{#each METRIC_SECTIONS as section}
		<MetricSection title={section.label} rows={draft[section.key] ?? []} {editing} />
	{/each}

	<SegregationSection rows={draft.segregation ?? []} {editing} />
	<BuildingConcernsSection concerns={draft.building_concerns} {editing} />
	<NotesSection bind:notes={draft.others} bind:actions={draft.actions} {editing} />
</div>

<!-- Sticky save bar -->
{#if editing}
	<div
		class="sticky bottom-3 z-10 mt-4 motion-preset-slide-up rounded-lg bg-background/95 shadow-lg backdrop-blur"
	>
		<div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
			<p class="hidden text-sm text-muted-foreground sm:block">Editing submission</p>
			<div class="flex w-full gap-2 sm:ml-auto sm:w-auto">
				<Button
					href={linkFn({ id: sel.id })}
					variant="outline"
					class="h-11 flex-1 rounded-full sm:flex-none"
				>
					Cancel
				</Button>
				<Button
					type="submit"
					disabled={busy}
					class="h-11 flex-1 rounded-full bg-red-600 px-6 font-semibold hover:bg-red-700 sm:flex-none"
				>
					{busy ? 'Saving…' : 'Save changes'}
				</Button>
			</div>
		</div>
	</div>
{/if}
