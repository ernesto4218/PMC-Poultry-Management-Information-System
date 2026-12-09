<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import {
		ArrowLeft,
		Lock,
		ShieldCheck,
		ShieldAlert,
		FileText,
		Hash,
		Calendar,
		Bird,
		X
	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { formatNumber } from '#lib/utils/format.ts';
	import type { BudgetPlacementSnapshot } from '#lib/types/budget-placement.ts';
	import ParticularsTable, {
		type BlockDisplays
	} from '#lib/components/placement-generator/particulars-table.svelte';
	import FeedsSummaryB from '#lib/components/placement-generator/feeds_summary_b.svelte';
	import NewPrintDialog from '#lib/components/placement-generator/new-print-dialog.svelte';

	let { data } = $props();

	const p = $derived(data.placement);
	const snap = $derived(p.snapshot as BudgetPlacementSnapshot);

	const isApproved = $derived(p.status === 'approved');
	const isVoid = $derived(p.status === 'void');

	// ---------- BLOCK DISPLAYS ----------
	// Prefer the frozen value from the snapshot (new records).
	// Fall back to a live recompute for legacy records that predate blockDisplays
	// (an empty {} counts as missing).
	const frozenBlockDisplays = $derived.by(() => {
		const f = (snap as any)?.blockDisplays;
		return f && Object.keys(f).length > 0 ? (f as BlockDisplays) : null;
	});

	let liveBlockDisplays = $state<BlockDisplays>({});

	const blockDisplays = $derived<BlockDisplays>(frozenBlockDisplays ?? liveBlockDisplays);

	// ---------- TOTALS ----------
	const sumPerBird = (d: Record<string, any> | null | undefined) =>
		Object.values(d ?? {}).reduce((s, x: any) => s + (Number(x?.perBird?.grand) || 0), 0);

	const hasDisplays = $derived(Object.keys(blockDisplays).length > 0);

	// Sum of every block's perBird.grand; falls back to the saved total until displays exist
	const blockPerBirdGrand = $derived(
		hasDisplays ? sumPerBird(blockDisplays) : Number((snap as any)?.totals?.perBirdGrand) || 0
	);

	// ---------- PRINT DIALOG PROPS (all from the frozen snapshot) ----------
	const printBatch = $derived({
		...(snap?.batch ?? {}),
		number: p.batchNumber,
		volume: p.volume,
		dateSet: p.dateSet
	});

	const printFarm = $derived({
		name: p.farmName,
		code: p.farmCode,
		...(snap?.farm ?? {})
	});

	// The dialog reads particulars from `memory`, but the snapshot stores them at the top level.
	const printMemory = $derived({
		...(snap?.memory ?? {}),
		particulars: snap?.particulars
	});

	function fmtDate(iso: string | null) {
		if (!iso) return '—';
		return new Date(iso).toLocaleString(undefined, {
			year: 'numeric',
			month: 'short',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	let showVoidForm = $state(false);
	let voidReason = $state('');
	let voiding = $state(false);

	function cancelVoid() {
		if (voiding) return;
		showVoidForm = false;
		voidReason = '';
	}
</script>

<svelte:head>
	<title>Budget {p.documentId} · {p.farmName}</title>
</svelte:head>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && showVoidForm) cancelVoid();
	}}
/>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- BACK -->
		<a
			href="/admin/budget-placement/approved"
			class="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
		>
			<ArrowLeft class="size-3.5" />
			All approved placements
		</a>

		<!-- HEADER -->
		<div class="flex flex-wrap items-start justify-between gap-4">
			<div class="min-w-0">
				<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Budget & Finance</p>
				<h1 class="mt-1 flex items-center gap-2 text-3xl font-bold tracking-tight text-gray-900">
					<span class="font-mono">{p.documentId}</span>

					{#if isApproved}
						<span
							class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-emerald-700 uppercase"
						>
							<ShieldCheck class="size-3" /> Approved
						</span>
					{:else if isVoid}
						<span
							class="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-stone-600 uppercase"
						>
							<ShieldAlert class="size-3" /> Voided
						</span>
					{/if}
				</h1>

				<p class="mt-1 text-sm text-gray-500">
					{p.farmName} · <span class="font-mono text-xs">{p.farmCode}</span> · batch
					<span class="font-medium">{p.batchNumber}</span>
				</p>
			</div>

			<div class="flex items-center gap-2">
				{#if snap?.particulars}
					<NewPrintDialog
						batch={printBatch}
						farm={printFarm}
						memory={printMemory}
						memoryId={snap.memory?.id ?? p.id}
						feeds={snap.feeds}
						vitamins={snap.vitamins}
						vitaminsCategory={snap.vitaminsCategory}
						loading={false}
						error={null}
						{blockDisplays}
						{blockPerBirdGrand}
					/>
				{/if}

				{#if isApproved}
					<button
						type="button"
						onclick={() => (showVoidForm = true)}
						class="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
					>
						Void placement
					</button>
				{/if}
			</div>
		</div>

		<!-- VOIDED BANNER -->
		{#if isVoid}
			<div
				class="rounded-lg border border-stone-300 bg-stone-100/60 px-4 py-3 text-xs text-stone-700"
			>
				<p class="font-semibold text-stone-900">
					This placement was voided on {fmtDate(p.voidedAt)}
				</p>
				{#if p.voidReason}
					<p class="mt-0.5 text-stone-600">Reason: {p.voidReason}</p>
				{/if}
				<p class="mt-1 text-[11px] text-stone-500">
					The snapshot below is preserved as the original approval record.
				</p>
			</div>
		{/if}

		<!-- METADATA -->
		<div
			class="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-stone-200 bg-white px-4 py-3 sm:grid-cols-3 lg:grid-cols-4"
		>
			<div>
				<p class="text-[10px] font-semibold tracking-wider text-stone-400 uppercase">Date set</p>
				<p class="mt-0.5 flex items-center gap-1 text-xs font-medium text-stone-800">
					<Calendar class="size-3 text-stone-400" />
					{p.dateSet}
				</p>
			</div>

			<div>
				<p class="text-[10px] font-semibold tracking-wider text-stone-400 uppercase">Volume</p>
				<p class="mt-0.5 flex items-center gap-1 text-xs font-medium text-stone-800 tabular-nums">
					<Bird class="size-3 text-stone-400" />
					{formatNumber(p.volume)} birds
				</p>
			</div>

			<div>
				<p class="text-[10px] font-semibold tracking-wider text-stone-400 uppercase">Approved at</p>
				<p class="mt-0.5 text-xs font-medium text-stone-800">{fmtDate(p.approvedAt)}</p>
			</div>
			<!-- 
			<div>
				<p class="text-[10px] font-semibold tracking-wider text-stone-400 uppercase">Approved by</p>
				<p class="mt-0.5 truncate font-mono text-[11px] text-stone-700">
					{p.approvedBy ?? '—'}
				</p>
			</div>

			<div class="col-span-2 sm:col-span-3 lg:col-span-4">
				<p class="text-[10px] font-semibold tracking-wider text-stone-400 uppercase">
					Content hash
				</p>
				<p class="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] text-stone-500">
					<Hash class="size-3 shrink-0 text-stone-400" />
					{p.contentHash}
				</p>
			</div> -->
		</div>

		<!-- SNAPSHOT -->
		{#if snap?.particulars}
			<div class="space-y-6">
				<ParticularsTable
					birdcount={snap.volume}
					memory={snap.memory}
					particulars={snap.particulars}
					vitamins={snap.vitamins}
					vitaminsCategory={snap.vitaminsCategory}
					dateSet={snap.dateSet}
					loading={false}
					error={null}
					onDisplayChange={(d) => {
						// Only fill the live fallback when there's no frozen value,
						// so we never override the persisted snapshot.
						if (!frozenBlockDisplays) liveBlockDisplays = d;
					}}
				/>

				{#if snap.feeds}
					<FeedsSummaryB
						feeds={snap.feeds}
						volume={snap.feeds.volume}
						type={snap.farm?.type ?? ''}
						particulars={snap.particulars}
						{blockDisplays}
						{blockPerBirdGrand}
					/>
				{/if}
			</div>
		{:else}
			<div
				class="rounded-lg border border-dashed border-stone-300 bg-white px-4 py-12 text-center text-xs text-stone-400"
			>
				<FileText class="mx-auto mb-2 size-8 text-stone-300" />
				No particulars captured in this snapshot.
			</div>
		{/if}

		<!-- AUDIT FOOTER -->
		<div class="rounded-lg border border-stone-200 bg-white px-4 py-3 text-[11px] text-stone-500">
			<p>
				<span class="font-semibold text-stone-700">Recorded at:</span>
				{fmtDate(p.createdAt)}
				· <span class="font-mono">Placement ID {p.id}</span>
			</p>
			<p class="mt-1">Rendered from the frozen snapshot. No live data is used.</p>
		</div>
	</div>
</div>

<!-- VOID MODAL -->
{#if showVoidForm}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
		role="presentation"
		onclick={(e) => {
			if (e.target === e.currentTarget) cancelVoid();
		}}
	>
		<div
			class="w-full max-w-md rounded-lg bg-white shadow-xl"
			role="dialog"
			aria-modal="true"
			aria-labelledby="void-title"
		>
			<div class="flex items-start justify-between border-b border-stone-200 px-4 py-3">
				<div>
					<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Void placement</p>
					<h2 id="void-title" class="mt-0.5 font-mono text-sm font-semibold text-stone-900">
						{p.documentId}
					</h2>
				</div>
				<button
					type="button"
					onclick={cancelVoid}
					disabled={voiding}
					aria-label="Close"
					class="rounded-md p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"
				>
					<X class="size-4" />
				</button>
			</div>

			<form
				method="POST"
				action="?/void"
				use:enhance={() => {
					voiding = true;
					return async ({ result, update }) => {
						voiding = false;
						if (result.type === 'success') {
							toast.success('Placement voided');
							showVoidForm = false;
							voidReason = '';
							await invalidateAll();
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.message ?? 'Failed to void');
						} else if (result.type === 'error') {
							toast.error(result.error?.message ?? 'Unexpected error');
						} else {
							await update();
						}
					};
				}}
			>
				<input type="hidden" name="id" value={p.id} />

				<div class="space-y-3 px-4 py-4">
					<div
						class="rounded-md border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] text-amber-800"
					>
						Voiding unlocks the batch for re-approval. The record stays for audit.
					</div>

					<div>
						<label for="reason" class="text-[11px] font-semibold text-stone-700">
							Reason <span class="font-normal text-stone-400">(optional)</span>
						</label>
						<textarea
							id="reason"
							name="reason"
							bind:value={voidReason}
							rows="3"
							maxlength="500"
							class="mt-1 w-full resize-none rounded-md border border-stone-200 px-2 py-1.5 text-xs text-stone-800 outline-none focus:border-stone-400"
						></textarea>
					</div>
				</div>

				<div class="flex justify-end gap-2 border-t border-stone-200 px-4 py-3">
					<button
						type="button"
						onclick={cancelVoid}
						disabled={voiding}
						class="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
					>
						Cancel
					</button>
					<button
						type="submit"
						disabled={voiding}
						class="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
					>
						{#if voiding}
							Voiding…
						{:else}
							<Lock class="size-3" />
							Void placement
						{/if}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
