<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { Lock, Search, ShieldCheck, ShieldAlert, X, FileText, ArrowRight } from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { formatCurrency, formatNumber, formatPerChick } from '#lib/utils/format.ts';

	let { data } = $props();

	const placements = $derived(data.placements ?? []);

	// ---------- FILTERS ----------
	let statusFilter = $state<'all' | 'approved' | 'void'>('approved');
	let farmFilter = $state('');
	let search = $state('');

	const farms = $derived.by(() => {
		const map = new Map<string, { id: string; name: string; code: string }>();
		for (const p of placements) {
			if (p.farmId && !map.has(p.farmId)) {
				map.set(p.farmId, { id: p.farmId, name: p.farmName, code: p.farmCode });
			}
		}
		return [...map.values()].sort((a, b) =>
			a.name.localeCompare(b.name, undefined, { numeric: true })
		);
	});

	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return placements.filter((p) => {
			if (statusFilter !== 'all' && p.status !== statusFilter) return false;
			if (farmFilter && p.farmId !== farmFilter) return false;
			if (q) {
				const hay = `${p.documentId} ${p.batchNumber} ${p.farmName} ${p.farmCode}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
	});

	const stats = $derived.by(() => {
		const approved = placements.filter((p) => p.status === 'approved');
		const voided = placements.filter((p) => p.status === 'void');
		return {
			approvedCount: approved.length,
			voidedCount: voided.length,
			totalApproved: approved.reduce((s, p) => s + Number(p.grandTotal ?? 0), 0),
			totalBirds: approved.reduce((s, p) => s + Number(p.volume ?? 0), 0)
		};
	});

	// ---------- VOID MODAL ----------
	let voidTarget = $state<(typeof placements)[number] | null>(null);
	let voidReason = $state('');
	let voiding = $state(false);

	function openVoid(p: (typeof placements)[number]) {
		voidTarget = p;
		voidReason = '';
	}

	function closeVoid() {
		if (voiding) return;
		voidTarget = null;
		voidReason = '';
	}

	function fmtDate(iso: string | null) {
		if (!iso) return '—';
		return new Date(iso).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: '2-digit'
		});
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape' && voidTarget) closeVoid();
	}}
/>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- HEADER -->
		<div>
			<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Budget & Finance</p>
			<h1 class="mt-1 text-3xl font-bold tracking-tight text-gray-900">
				Approved Budget Placements
			</h1>
			<p class="mt-1 text-sm text-gray-500">
				Review every approved batch budget. Voiding unlocks the batch for re-approval.
			</p>
		</div>

		<!-- STATS -->
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
			<div class="rounded-lg border border-stone-200 bg-white px-4 py-3">
				<p class="text-[10px] font-semibold tracking-wider text-stone-500 uppercase">Approved</p>
				<p class="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
					{stats.approvedCount}
				</p>
			</div>

			<div class="rounded-lg border border-stone-200 bg-white px-4 py-3">
				<p class="text-[10px] font-semibold tracking-wider text-stone-500 uppercase">Voided</p>
				<p class="mt-1 text-2xl font-bold text-stone-500 tabular-nums">
					{stats.voidedCount}
				</p>
			</div>
		</div>

		<!-- FILTERS + TABLE -->
		<div class="overflow-hidden rounded-lg border border-stone-200 bg-white">
			<!-- Filters -->
			<div class="flex flex-wrap items-center gap-2 border-b border-stone-200 px-3 py-2">
				<div class="relative">
					<Search
						class="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-stone-400"
					/>
					<input
						type="text"
						placeholder="Search document, batch, farm…"
						aria-label="Search placements"
						bind:value={search}
						class="h-8 w-64 rounded-md border border-stone-200 bg-white pr-2 pl-7 text-xs text-stone-800 outline-none focus:border-stone-400"
					/>
				</div>

				<select
					bind:value={statusFilter}
					aria-label="Filter by status"
					class="h-8 rounded-md border border-stone-200 bg-white px-2 text-xs text-stone-700 outline-none focus:border-stone-400"
				>
					<option value="approved">Approved only</option>
					<option value="void">Voided only</option>
					<option value="all">All statuses</option>
				</select>

				<select
					bind:value={farmFilter}
					aria-label="Filter by farm"
					class="h-8 rounded-md border border-stone-200 bg-white px-2 text-xs text-stone-700 outline-none focus:border-stone-400"
				>
					<option value="">All farms</option>
					{#each farms as f (f.id)}
						<option value={f.id}>{f.name} · {f.code}</option>
					{/each}
				</select>

				<span class="ml-auto text-[10px] text-stone-500">
					{filtered.length} of {placements.length}
				</span>
			</div>

			<!-- Table -->
			<div class="overflow-x-auto">
				<table class="w-full text-xs">
					<thead>
						<tr class="border-b border-stone-100 bg-stone-50">
							<th class="px-3 py-2 text-left font-semibold text-stone-500">Document</th>
							<th class="px-3 py-2 text-left font-semibold text-stone-500">Farm</th>
							<th class="px-3 py-2 text-left font-semibold text-stone-500">Batch</th>
							<th class="px-3 py-2 text-right font-semibold text-stone-500">Birds</th>

							<th class="px-3 py-2 text-left font-semibold text-stone-500">Status</th>
							<th class="px-3 py-2 text-left font-semibold text-stone-500">Approved</th>
							<th class="px-3 py-2 text-right font-semibold text-stone-500">Actions</th>
						</tr>
					</thead>

					<tbody class="divide-y divide-stone-100">
						{#if filtered.length === 0}
							<tr>
								<td colspan="9" class="px-3 py-12 text-center text-xs text-stone-400">
									<FileText class="mx-auto mb-2 size-8 text-stone-300" />
									No placements match your filters.
								</td>
							</tr>
						{/if}

						{#each filtered as p (p.id)}
							<tr class="hover:bg-stone-50/60">
								<td class="px-3 py-2 font-mono text-[11px] text-stone-800">
									{p.documentId}
								</td>

								<td class="px-3 py-2">
									<p class="font-medium text-stone-800">{p.farmName}</p>
									<p class="text-[10px] text-stone-400">{p.farmCode}</p>
								</td>

								<td class="px-3 py-2 text-stone-700">
									<p class="font-medium">{p.batchNumber}</p>
									<p class="text-[10px] text-stone-400">{p.dateSet}</p>
								</td>

								<td class="px-3 py-2 text-right text-stone-700 tabular-nums">
									{formatNumber(p.volume)}
								</td>

								<td class="px-3 py-2">
									{#if p.status === 'approved'}
										<span
											class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-700 uppercase"
										>
											<ShieldCheck class="size-3" /> Approved
										</span>
									{:else if p.status === 'void'}
										<span
											class="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-stone-500 uppercase"
										>
											<ShieldAlert class="size-3" /> Voided
										</span>
									{:else}
										<span class="text-[10px] text-stone-400 uppercase">{p.status}</span>
									{/if}
								</td>

								<td class="px-3 py-2 text-[11px] text-stone-600">
									{#if p.status === 'approved'}
										<p>{fmtDate(p.approvedAt)}</p>
									{:else if p.status === 'void'}
										<p>{fmtDate(p.voidedAt)}</p>
										{#if p.voidReason}
											<p class="text-[10px] text-stone-400">
												{p.voidReason.length > 30 ? p.voidReason.slice(0, 30) + '…' : p.voidReason}
											</p>
										{/if}
									{:else}
										—
									{/if}
								</td>

								<td class="px-3 py-2 text-right">
									<div class="flex items-center justify-end gap-1.5">
										<a
											href="/admin/budget-placement/approved/{p.documentId}"
											class="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-[11px] font-semibold text-stone-700 transition hover:bg-stone-50"
										>
											View
											<ArrowRight class="size-3" />
										</a>
									</div>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	</div>
</div>

<!-- ===================== VOID MODAL ===================== -->
{#if voidTarget}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
		role="presentation"
		onclick={(e) => {
			if (e.target === e.currentTarget) closeVoid();
		}}
	>
		<div
			class="w-full max-w-md rounded-lg bg-white shadow-xl"
			role="dialog"
			aria-modal="true"
			aria-labelledby="void-title"
		>
			<!-- Header -->
			<div class="flex items-start justify-between border-b border-stone-200 px-4 py-3">
				<div>
					<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Void placement</p>
					<h2 id="void-title" class="mt-0.5 text-sm font-semibold text-stone-900">
						Document {voidTarget.documentId}
					</h2>
					<p class="mt-0.5 text-[11px] text-stone-500">
						{voidTarget.farmName} · {voidTarget.batchNumber}
					</p>
				</div>

				<button
					type="button"
					onclick={closeVoid}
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
							toast.success('Budget placement voided');
							voidTarget = null;
							voidReason = '';
							await invalidateAll();
						} else if (result.type === 'failure') {
							toast.error((result.data as any)?.message ?? 'Failed to void placement');
						} else if (result.type === 'error') {
							toast.error(result.error?.message ?? 'Unexpected error');
						} else {
							await update();
						}
					};
				}}
			>
				<input type="hidden" name="id" value={voidTarget.id} />

				<div class="space-y-3 px-4 py-4">
					<div
						class="rounded-md border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] text-amber-800"
					>
						Voiding unlocks this batch for re-approval. The existing record is kept for audit — it
						is not deleted.
					</div>

					<div>
						<label for="void-reason" class="text-[11px] font-semibold text-stone-700">
							Reason <span class="font-normal text-stone-400">(optional)</span>
						</label>
						<textarea
							id="void-reason"
							name="reason"
							bind:value={voidReason}
							rows="3"
							maxlength="500"
							placeholder="e.g. Wrong volume, farm request, duplicate…"
							class="mt-1 w-full resize-none rounded-md border border-stone-200 px-2 py-1.5 text-xs text-stone-800 outline-none focus:border-stone-400"
						></textarea>
					</div>
				</div>

				<!-- Footer -->
				<div class="flex justify-end gap-2 border-t border-stone-200 px-4 py-3">
					<button
						type="button"
						onclick={closeVoid}
						disabled={voiding}
						class="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-50"
					>
						Cancel
					</button>

					<button
						type="submit"
						disabled={voiding}
						class="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
					>
						{#if voiding}
							<span
								class="inline-block size-3 animate-spin rounded-full border-2 border-white/40 border-t-white"
							></span>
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
