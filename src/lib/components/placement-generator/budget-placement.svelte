<script lang="ts" module>
	export type { BlockDisplays } from './particulars-table.svelte';
</script>

<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Lock, ShieldCheck, ShieldAlert } from '@lucide/svelte';
	import { PARTICULAR_CATEGORIES } from '#lib/types/particulars.ts';
	import { buildSummary } from '#lib/medication/medication.ts';
	import { farmGroupOf } from '#lib/types/medication-memory.ts';
	import type { MedicationSnapshot } from '#lib/types/standards/medications/items.ts';
	import type { BudgetPlacementSnapshot } from '#lib/types/budget-placement.ts';

	import BatchSelector from './batch-selector.svelte';
	import BatchDetails from './batch-details.svelte';
	import ParticularsTable, { type BlockDisplays } from './particulars-table.svelte';
	import NewPrintDialog from './new-print-dialog.svelte';
	import FeedsSummaryB from './feeds_summary_b.svelte';
	import MedicationTable from '../admin/med-guide/medication-table.svelte';
	import BudgetApprovalFooter from './BudgetApprovalFooter.svelte';
	import { toast } from 'svelte-sonner';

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

	$effect(() => {
		console.log('Block Display from Grand Parents', blockDisplays);
	});
	// --------------------------------------------------
	// BATCH SELECTION
	// --------------------------------------------------
	const batches = $derived(data?.batches ?? []);
	const groups = $derived.by(() => {
		const map = new Map();

		for (const batch of batches) {
			// ← was data.batches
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

		const batch = batches.find((b: any) => b.id === id); // ← was data.batches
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

	$effect(() => {
		const id = selectedMemoryId;
		const key = memoryCacheKey;
		if (!id || !key || memoryCache[key]) return;

		const volume = selectedBatch?.volume ?? 0;
		const code = selectedFarm?.code ?? '';
		const type = selectedFarm?.type ?? '';
		let cancelled = false;

		loadingMemory = true;
		memoryError = null;

		fetch(
			`/api/particular-memory/${id}?volume=${volume}&code=${encodeURIComponent(code)}&type=${encodeURIComponent(type)}`
		)
			.then(async (r) => {
				if (cancelled) return null;
				if (!r.ok) {
					throw new Error(r.status === 404 ? 'Memory not found' : 'Failed to load memory');
				}
				return r.json();
			})
			.then((memory) => {
				if (!cancelled && memory) {
					memoryCache = { ...memoryCache, [key]: memory };
				}
			})
			.catch((err) => {
				if (!cancelled) memoryError = err.message;
			})
			.finally(() => {
				if (!cancelled) loadingMemory = false;
			});

		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		onBlockDisplaysChange?.({ ...blockDisplays });
	});

	const selectedMemory = $derived(memoryCacheKey ? (memoryCache[memoryCacheKey] ?? null) : null);
	const memoryFeeds = $derived(selectedMemory?.particulars?.feeds ?? null);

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
	// TOTALS (particulars + vitamins)
	// --------------------------------------------------

	// Vitamins side — derived from the medication computation
	const vitaminsRows = $derived((vitaminsSummary?.rows ?? []) as Array<{ amount?: number }>);
	const vitaminsGrand = $derived(vitaminsRows.reduce((s, v) => s + (Number(v.amount) || 0), 0));
	const vitaminsPerBird = $derived(
		(selectedBatch?.volume ?? 0) > 0 ? vitaminsGrand / selectedBatch.volume : 0
	);

	// Particulars side — derived from the memory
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

	// Combined — what the user actually sees on screen
	const combinedGrand = $derived(particularsGrand + vitaminsGrand);
	const combinedPerBird = $derived(particularsPerBird + vitaminsPerBird);
	const combinedByCategory = $derived.by(() => {
		const map = { ...particularsByCategory };
		if (VITAMINS_CATEGORY && vitaminsGrand) {
			map[VITAMINS_CATEGORY] = (map[VITAMINS_CATEGORY] ?? 0) + vitaminsGrand;
		}
		return map;
	});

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

	const snapTotals = $derived(approvedSnapshot?.snapshot?.totals ?? null);

	const shownGrand = $derived(isAlreadyApproved && snapTotals ? snapTotals.grand : combinedGrand);
	const shownPerBird = $derived(
		isAlreadyApproved && snapTotals ? snapTotals.perBirdGrand : combinedPerBird
	);

	// --------------------------------------------------
	// DEBUG (remove in production)
	// --------------------------------------------------

	$effect(() => {
		console.log('shownGrand ', shownGrand);
		console.log('shownPerBird ', shownPerBird);
	});
</script>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- HEADER + BATCH SELECT -->
		<div class="flex flex-row items-center justify-between">
			<div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
				<div>
					<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">
						Budget & Finance
					</p>

					<h1 class="mt-1 flex items-center gap-2 text-3xl font-bold tracking-tight text-gray-900">
						Budget Placement Generator
					</h1>

					<p class="mt-1 text-sm text-gray-500">Generate a monthly budget of each farm.</p>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-3">
				<BatchSelector {groups} {selectedBatch} {selectedFarm} onSelect={select} />

				{#if isAlreadyApproved}
					<span
						class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-emerald-700 uppercase"
					>
						<Lock class="size-3" />
						Approved · Locked
					</span>
				{:else if selectedBatch}
					<span
						class="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-stone-500 uppercase"
					>
						<ShieldAlert class="size-3" />
						Not approved
					</span>
				{/if}

				{#if selectedBatch && selectedFarm && selectedMemory?.items?.length}
					<NewPrintDialog
						batch={selectedBatch}
						farm={selectedFarm}
						memory={approvedSnapshot?.snapshot?.memory ?? selectedMemory}
						memoryId={selectedMemoryId}
						feeds={approvedSnapshot?.snapshot?.feeds ?? memoryFeeds}
						vitamins={approvedSnapshot?.snapshot?.vitamins ?? vitaminsSummary.rows}
						vitaminsCategory={approvedSnapshot?.snapshot?.vitaminsCategory ?? VITAMINS_CATEGORY}
						loading={loadingMemory}
						error={memoryError}
						{blockDisplays}
					/>
				{/if}
			</div>
		</div>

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
			{:else if isAlreadyApproved && approvedSnapshot?.snapshot}
				{@const snap = approvedSnapshot.snapshot}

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
						blockDisplays={snap.blockDisplays ?? {}}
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
