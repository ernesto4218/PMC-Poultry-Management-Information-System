<script lang="ts" module>
	export type { BlockDisplays } from './particulars-table.svelte';
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { invalidateAll, preloadData } from '$app/navigation';
	import { Lock, ShieldCheck, ShieldAlert, RefreshCw, Pencil } from '@lucide/svelte';
	import { PARTICULAR_CATEGORIES } from '#lib/types/particulars.ts';
	import { buildSummary } from '#lib/medication/medication.ts';
	import { farmGroupOf } from '#lib/types/medication-memory.ts';
	import type { MedicationSnapshot } from '#lib/types/standards/medications/items.ts';
	import type { BudgetPlacementSnapshot } from '#lib/types/budget-placement.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';

	import BatchSelector from './batch-selector.svelte';
	import BatchDetails from './batch-details.svelte';
	import ParticularsTable, { type BlockDisplays } from './particulars-table.svelte';
	import NewPrintDialog from './new-print-dialog.svelte';
	import FeedsSummaryB from './feeds_summary_b.svelte';
	import MedicationTable from '../admin/med-guide/medication-table.svelte';
	import BudgetApprovalFooter from './BudgetApprovalFooter.svelte';
	// adjust this path to where memory-editor.svelte lives
	import { toast } from 'svelte-sonner';
	import MemoryEditor from '../../../routes/(Authenticated)/admin/budget-placement/memories/[id]/memory-editor.svelte';

	let {
		data,
		onBlockDisplaysChange
	}: {
		data: any;
		onBlockDisplaysChange?: (d: BlockDisplays) => void;
	} = $props();

	let schedule = $state<MedicationSnapshot | null>(null);
	let qty = $state<Record<string, string>>({});
	let price = $state<Record<string, string>>({});
	let blockDisplays = $state<BlockDisplays>({});

	// --------------------------------------------------
	// BATCH SELECTION
	// --------------------------------------------------
	const batches = $derived(data?.batches ?? []);
	const groups = $derived.by(() => {
		const map = new Map();

		for (const batch of batches) {
			if (!map.has(batch.farmId)) {
				map.set(batch.farmId, { farm: batch.farm, batches: [] });
			}
			map.get(batch.farmId).batches.push(batch);
		}

		return [...map.values()]
			.sort((a, b) => a.farm.name.localeCompare(b.farm.name, undefined, { numeric: true }))
			.map((group) => ({
				...group,
				batches: group.batches.sort((a: any, b: any) => b.dateSet.localeCompare(a.dateSet))
			}));
	});

	let selectedBatchId = $state('');
	const selectedBatch = $derived(batches.find((b: any) => b.id === selectedBatchId) ?? null);
	const selectedFarm = $derived(selectedBatch?.farm ?? null);
	const group = $derived(selectedFarm ? farmGroupOf(selectedFarm.type) : null);

	const vitaminsSummary = $derived(
		//@ts-ignore
		buildSummary(schedule, selectedBatch?.volume ?? 0, qty, price)
	);

	const VITAMINS_CATEGORY = PARTICULAR_CATEGORIES.find((c) => /med|vit/i.test(String(c)));

	function select(id: string) {
		selectedBatchId = id;
		schedule = null;
		qty = {};
		blockDisplays = {}; // clear the previous batch's displays

		const batch = batches.find((b: any) => b.id === id);
		const farmGroup = batch ? farmGroupOf(batch.farm.type) : null;
		const columns = farmGroup ? (data.memory?.[farmGroup] ?? []) : [];

		price = Object.fromEntries(columns.map((c: any) => [c.id, c.price ? String(c.price) : '']));
	}

	// --------------------------------------------------
	// PARTICULARS MEMORY
	// --------------------------------------------------

	const selectedMemoryId = $derived(selectedBatch?.farm?.particular_id ?? null);

	const memoryCacheKey = $derived.by(() => {
		if (!selectedMemoryId) return null;
		const volume = selectedBatch?.volume ?? 0;
		const code = selectedFarm?.code ?? '';
		return `${selectedMemoryId}-${volume}-${code}`;
	});

	let memoryCache = $state<Record<string, any>>({});
	let loadingMemory = $state(false);
	let memoryError = $state<string | null>(null);

	// Guards against stale responses (batch switched, or refresh clicked twice)
	let memoryRequestId = 0;

	async function fetchMemory(force = false) {
		const id = selectedMemoryId;
		const key = memoryCacheKey;
		const requestId = ++memoryRequestId; // invalidates any in-flight request

		if (!id || !key) {
			loadingMemory = false;
			return;
		}
		if (!force && memoryCache[key]) {
			loadingMemory = false;
			return;
		}

		const volume = selectedBatch?.volume ?? 0;
		const code = selectedFarm?.code ?? '';
		const type = selectedFarm?.type ?? '';

		loadingMemory = true;
		memoryError = null;

		try {
			const r = await fetch(
				`/api/particular-memory/${id}?volume=${volume}&code=${encodeURIComponent(code)}&type=${encodeURIComponent(type)}`
			);
			if (!r.ok) {
				throw new Error(r.status === 404 ? 'Memory not found' : 'Failed to load memory');
			}
			const memory = await r.json();
			if (requestId === memoryRequestId) {
				memoryCache = { ...memoryCache, [key]: memory };
			}
		} catch (err) {
			if (requestId === memoryRequestId) {
				memoryError = err instanceof Error ? err.message : 'Failed to load memory';
			}
		} finally {
			if (requestId === memoryRequestId) loadingMemory = false;
		}
	}

	async function handleRefresh() {
		await fetchMemory(true);
		if (!memoryError) toast.success('Memory refreshed');
		else toast.error(memoryError);
	}

	// Auto-load when the batch / memory key changes (cached keys are skipped)
	$effect(() => {
		selectedMemoryId;
		memoryCacheKey;
		untrack(() => fetchMemory());
	});

	$effect(() => {
		onBlockDisplaysChange?.({ ...blockDisplays });
	});

	const selectedMemory = $derived(memoryCacheKey ? (memoryCache[memoryCacheKey] ?? null) : null);
	const memoryFeeds = $derived(selectedMemory?.particulars?.feeds ?? null);

	// --------------------------------------------------
	// MEMORY EDITOR DIALOG
	// --------------------------------------------------

	let editorOpen = $state(false);
	let editorData = $state<any>(null);
	let editorLoading = $state(false);

	async function openEditor() {
		if (!selectedMemoryId) return;
		editorLoading = true;
		try {
			// runs the memory page's +page.server.ts load without navigating
			const result = await preloadData(`/admin/budget-placement/memories/${selectedMemoryId}`);
			if (result.type === 'loaded' && result.status === 200) {
				editorData = result.data;
				editorOpen = true;
			} else {
				toast.error('Could not open the memory editor');
			}
		} catch {
			toast.error('Could not open the memory editor');
		} finally {
			editorLoading = false;
		}
	}

	function handleEditorOpenChange(open: boolean) {
		editorOpen = open;
	}

	// --------------------------------------------------
	// APPROVED SNAPSHOT (loaded when the batch is locked)
	// --------------------------------------------------

	const currentPlacement = $derived(selectedBatch?.budgetPlacement ?? null);
	const isAlreadyApproved = $derived(currentPlacement?.status === 'approved');

	const approvedAtFormatted = $derived(
		currentPlacement?.approvedAt ? new Date(currentPlacement.approvedAt).toLocaleString() : null
	);

	let approvedSnapshot = $state<any>(null);
	let loadingSnapshot = $state(false);
	let snapshotError = $state<string | null>(null);

	$effect(() => {
		if (!isAlreadyApproved || !selectedBatch?.id) {
			approvedSnapshot = null;
			snapshotError = null;
			return;
		}

		let cancelled = false;
		loadingSnapshot = true;
		snapshotError = null;

		fetch(`/api/budget-placement/${selectedBatch.id}/snapshot`)
			.then(async (r) => {
				if (cancelled) return null;
				if (!r.ok) {
					throw new Error(r.status === 404 ? 'Snapshot not found' : 'Failed to load snapshot');
				}
				return r.json();
			})
			.then((data) => {
				if (!cancelled) approvedSnapshot = data;
			})
			.catch((err) => {
				if (!cancelled) snapshotError = err.message;
			})
			.finally(() => {
				if (!cancelled) loadingSnapshot = false;
			});

		return () => {
			cancelled = true;
		};
	});

	// --------------------------------------------------
	// TOTALS (same calculation as the approved page)
	// --------------------------------------------------

	// Sum helpers over a { [blockKey]: Display } map
	const sumPerBird = (d: Record<string, any> | null | undefined) =>
		Object.values(d ?? {}).reduce((s, x: any) => s + (Number(x?.perBird?.grand) || 0), 0);

	const sumGrand = (d: Record<string, any> | null | undefined) =>
		Object.values(d ?? {}).reduce((s, x: any) => s + (Number(x?.grand) || 0), 0);

	// Vitamins side (fallback only)
	const vitaminsRows = $derived((vitaminsSummary?.rows ?? []) as Array<{ amount?: number }>);
	const vitaminsGrand = $derived(vitaminsRows.reduce((s, v) => s + (Number(v.amount) || 0), 0));
	const vitaminsPerBird = $derived(
		(selectedBatch?.volume ?? 0) > 0 ? vitaminsGrand / selectedBatch.volume : 0
	);

	// Particulars side (fallback only)
	const particularsGrand = $derived.by(() => {
		const blocks = (selectedMemory?.particulars as any)?.blocks ?? [];
		return blocks.reduce((s: number, b: any) => s + (Number(b.grand) || 0), 0);
	});

	const particularsPerBird = $derived(
		Number((selectedMemory?.particulars as any)?.overallPerBird) || 0
	);

	const particularsByCategory = $derived.by(() => {
		const map: Record<string, number> = {};
		const blocks = (selectedMemory?.particulars as any)?.blocks ?? [];
		for (const block of blocks) {
			for (const [cat, amt] of Object.entries(block.totals ?? {})) {
				map[cat] = (map[cat] ?? 0) + (Number(amt) || 0);
			}
		}
		return map;
	});

	// Live: block sums once the table has reported, old formula only before that
	const hasDisplays = $derived(Object.keys(blockDisplays).length > 0);

	const combinedGrand = $derived(
		hasDisplays ? sumGrand(blockDisplays) : particularsGrand + vitaminsGrand
	);
	const combinedPerBird = $derived(
		hasDisplays ? sumPerBird(blockDisplays) : particularsPerBird + vitaminsPerBird
	);
	const combinedByCategory = $derived.by(() => {
		const map = { ...particularsByCategory };
		if (VITAMINS_CATEGORY && vitaminsGrand) {
			map[VITAMINS_CATEGORY] = (map[VITAMINS_CATEGORY] ?? 0) + vitaminsGrand;
		}
		return map;
	});

	// Shown: sum of the frozen snapshot blockDisplays when approved, live otherwise
	const snapData = $derived(approvedSnapshot?.snapshot ?? null);
	const snapHasDisplays = $derived(Object.keys(snapData?.blockDisplays ?? {}).length > 0);

	// Same fallback the approved page uses: saved displays, else the live ones
	const feedsBlockDisplays = $derived(snapHasDisplays ? snapData.blockDisplays : blockDisplays);

	const shownPerBird = $derived(
		isAlreadyApproved
			? snapHasDisplays
				? sumPerBird(snapData.blockDisplays)
				: hasDisplays
					? sumPerBird(blockDisplays)
					: (snapData?.totals?.perBirdGrand ?? 0)
			: combinedPerBird
	);
	const shownGrand = $derived(
		isAlreadyApproved
			? snapHasDisplays
				? sumGrand(snapData.blockDisplays)
				: hasDisplays
					? sumGrand(blockDisplays)
					: (snapData?.totals?.grand ?? 0)
			: combinedGrand
	);

	// --------------------------------------------------
	// APPROVAL
	// --------------------------------------------------

	let approving = $state(false);
	let approveError = $state<string | null>(null);

	const canApprove = $derived(
		!!selectedBatch &&
			!!selectedFarm &&
			!!selectedMemory?.items?.length &&
			!!schedule &&
			!isAlreadyApproved
	);

	async function handleApprove() {
		if (!selectedBatch || !selectedFarm || !schedule) return;

		approving = true;
		approveError = null;

		const snapshot: BudgetPlacementSnapshot = $state.snapshot({
			schemaVersion: 1,
			approvedAt: new Date().toISOString(),

			batchId: selectedBatch.id,
			farmId: selectedFarm.id,
			memoryId: selectedMemoryId,
			memoryCacheKey,

			batch: selectedBatch,
			farm: selectedFarm,
			farmGroup: group,
			volume: selectedBatch.volume ?? 0,
			dateSet: selectedBatch.dateSet,

			memory: selectedMemory,
			particulars: selectedMemory?.particulars ?? null,
			feeds: memoryFeeds,

			vitamins: vitaminsRows as any,
			vitaminsCategory: VITAMINS_CATEGORY ?? null,

			medication: {
				schedule,
				qty: { ...qty },
				price: { ...price },
				columns: group ? (data.memory?.[group] ?? []) : []
			},

			totals: {
				grand: combinedGrand,
				perBirdGrand: combinedPerBird,
				byCategory: combinedByCategory
			},

			blockDisplays: $state.snapshot(blockDisplays)
		});

		try {
			const res = await fetch(`/api/budget-placement/${selectedBatch.id}/approved`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(snapshot)
			});

			if (res.status === 409) {
				toast.error('This budget was already approved.');
				await invalidateAll();
				return;
			}

			if (!res.ok) {
				const message = await res.text().catch(() => '');
				throw new Error(message || 'Failed to approve budget placement');
			}

			toast.success('Budget Approved!');
			await invalidateAll();
		} catch (err) {
			const message = err instanceof Error ? err.message : 'Something went wrong';
			approveError = message;
			toast.error(message);
		} finally {
			approving = false;
		}
	}
</script>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- HEADER -->
		<header
			class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-stone-200 pb-3"
		>
			<!-- Title -->
			<div class="min-w-0">
				<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
					<h1 class="text-xl font-bold tracking-tight text-gray-900">Budget Placement Generator</h1>

					{#if isAlreadyApproved}
						<span
							class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 uppercase"
						>
							<Lock class="size-3" />
							Locked
						</span>
					{:else if selectedBatch}
						<span
							class="inline-flex items-center gap-1 rounded-full bg-stone-200/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-stone-600 uppercase"
						>
							<ShieldAlert class="size-3" />
							Draft
						</span>
					{/if}
				</div>

				<p class="mt-0.5 truncate text-xs text-gray-500">
					<span class="font-semibold tracking-wider text-red-700 uppercase">Budget & Finance</span>
					<span class="hidden sm:inline">· Generate a monthly budget of each farm</span>
				</p>
			</div>

			<!-- Actions -->
			<div class="flex flex-wrap items-center gap-1.5">
				<BatchSelector {groups} {selectedBatch} {selectedFarm} onSelect={select} />

				{#if selectedBatch && selectedMemoryId && !isAlreadyApproved}
					<button
						type="button"
						onclick={openEditor}
						disabled={editorLoading}
						title="Edit memory items"
						aria-label="Edit memory items"
						class="inline-flex size-9 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
					>
						{#if editorLoading}
							<RefreshCw class="size-4 animate-spin" />
						{:else}
							<Pencil class="size-4" />
						{/if}
					</button>

					<button
						type="button"
						onclick={handleRefresh}
						disabled={loadingMemory}
						title="Refresh with the latest values"
						aria-label="Refresh memory"
						class="inline-flex size-9 items-center justify-center rounded-md border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
					>
						<RefreshCw class="size-4 {loadingMemory ? 'animate-spin' : ''}" />
					</button>
				{/if}

				{#if selectedBatch && selectedFarm && selectedMemory?.items?.length}
					<NewPrintDialog
						batch={selectedBatch}
						farm={selectedFarm}
						memory={snapData?.memory ?? selectedMemory}
						memoryId={selectedMemoryId}
						feeds={snapData?.feeds ?? memoryFeeds}
						vitamins={snapData?.vitamins ?? vitaminsSummary.rows}
						vitaminsCategory={snapData?.vitaminsCategory ?? VITAMINS_CATEGORY}
						loading={loadingMemory}
						error={memoryError}
						blockDisplays={feedsBlockDisplays}
						blockPerBirdGrand={shownPerBird}
					/>
				{/if}
			</div>
		</header>
		<!-- BATCH + FARM DETAILS -->
		{#if selectedBatch && selectedFarm}
			<BatchDetails batch={selectedBatch} farm={selectedFarm} />

			{#if isAlreadyApproved && loadingSnapshot}
				<div
					class="flex items-center justify-center rounded-lg border border-stone-200 bg-white px-4 py-12 text-xs text-stone-500"
				>
					Loading approved snapshot…
				</div>
			{:else if isAlreadyApproved && snapshotError}
				<div class="rounded-lg border border-red-200 bg-red-50/60 px-4 py-3 text-xs text-red-700">
					Failed to load approved snapshot: {snapshotError}
				</div>
			{:else if isAlreadyApproved && snapData}
				{@const snap = snapData}

				<ParticularsTable
					birdcount={snap.volume}
					memory={snap.memory}
					particulars={snap.particulars}
					vitamins={snap.vitamins}
					vitaminsCategory={snap.vitaminsCategory}
					dateSet={snap.dateSet}
					loading={false}
					error={null}
					onDisplayChange={(d) => (blockDisplays = d)}
				/>

				{#if snap.feeds}
					<FeedsSummaryB
						feeds={snap.feeds}
						volume={snap.feeds.volume}
						type={snap.farm?.type ?? selectedFarm.type}
						particulars={snap.particulars}
						blockDisplays={feedsBlockDisplays}
						blockPerBirdGrand={shownPerBird}
					/>
				{/if}
			{:else if selectedMemoryId}
				<ParticularsTable
					birdcount={selectedBatch.volume ?? 0}
					memory={selectedMemory}
					particulars={selectedMemory?.particulars}
					vitamins={vitaminsSummary.rows}
					vitaminsCategory={VITAMINS_CATEGORY}
					dateSet={selectedBatch.dateSet}
					loading={loadingMemory}
					error={memoryError}
					onDisplayChange={(d) => (blockDisplays = d)}
				/>

				{#if memoryFeeds}
					<FeedsSummaryB
						feeds={memoryFeeds}
						volume={memoryFeeds.volume}
						type={selectedFarm.type}
						particulars={selectedMemory?.particulars}
						{blockDisplays}
						blockPerBirdGrand={shownPerBird}
					/>
				{/if}
			{/if}
		{:else}
			<p
				class="rounded-lg border border-dashed border-amber-200 bg-amber-50/40 px-3 py-2 text-xs text-gray-600"
			>
				<span class="font-semibold text-gray-900">No batch selected.</span>
				Choose a chick batch above to generate its medication guide.
			</p>
		{/if}

		<!-- APPROVAL -->
		{#if selectedBatch && selectedFarm && selectedMemory?.items?.length}
			{#if approveError}
				<p class="rounded-lg border border-red-200 bg-red-50/60 px-3 py-2 text-xs text-red-700">
					{approveError}
				</p>
			{/if}

			{#if isAlreadyApproved}
				<!-- Locked banner -->
				<div
					class="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3"
				>
					<div class="flex items-start gap-3">
						<div
							class="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-100"
						>
							<ShieldCheck class="size-4.5 text-emerald-700" />
						</div>

						<div class="text-xs">
							<p class="flex items-center gap-1.5 font-semibold text-emerald-900">
								Budget already approved
								<span
									class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-emerald-700 uppercase"
								>
									<Lock class="size-2.5" /> Locked
								</span>
							</p>
							<p class="mt-0.5 text-emerald-800/80">
								Document <span class="font-mono">{currentPlacement?.documentId}</span>
								{#if approvedAtFormatted}
									· approved {approvedAtFormatted}
								{/if}
							</p>
							<p class="mt-1 text-[11px] text-emerald-700/70">
								This budget is locked. Editing qty, price, or the batch is disabled. To revise, void
								the record from the placements list first.
							</p>
						</div>
					</div>

					<a
						href="/budget-placement/{currentPlacement?.documentId}"
						class="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-gray-100"
					>
						View record →
					</a>
				</div>
			{:else}
				<BudgetApprovalFooter
					isPending={approving}
					disabled={!canApprove}
					onApprove={handleApprove}
				/>
			{/if}
		{/if}
	</div>

	<!-- HIDDEN MEDICATION COMPUTATION -->
	<div class="hidden">
		{#if selectedBatch && selectedFarm && group}
			{#key selectedBatch.id}
				<MedicationTable
					volume={selectedBatch.volume}
					columns={data.memory?.[group] ?? []}
					onchange={(value: MedicationSnapshot) => (schedule = value)}
					type={selectedFarm.type}
					bind:qty
					bind:price
				/>
			{/key}
		{/if}
	</div>
</div>

<!-- MEMORY EDITOR DIALOG -->
<Dialog.Root open={editorOpen} onOpenChange={handleEditorOpenChange}>
	<Dialog.Content class="h-[90vh] gap-0 overflow-y-auto bg-stone-50 p-6 sm:max-w-6xl">
		<Dialog.Header class="sr-only">
			<Dialog.Title>Edit memory</Dialog.Title>
		</Dialog.Header>

		{#if editorData && editorOpen}
			{#key editorData.memory.id}
				<MemoryEditor data={editorData} embedded onchange={() => fetchMemory(true)} />
			{/key}
		{/if}
	</Dialog.Content>
</Dialog.Root>
