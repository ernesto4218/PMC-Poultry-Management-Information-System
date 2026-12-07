<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Loader2Icon, Trash2Icon, AlertTriangleIcon } from '@lucide/svelte';

	import { farmMovementTypeLabels, type FarmMovementRow } from '#lib/types/farm-stock.ts';

	let {
		open = $bindable(),
		movement,
		onconfirm
	} = $props<{
		open: boolean;
		movement: FarmMovementRow | null;
		onconfirm: () => Promise<void>;
	}>();

	let submitting = $state(false);
	let error = $state('');

	$effect(() => {
		if (open) {
			error = '';
			submitting = false;
		}
	});

	function formatDate(d: string | null | undefined): string {
		if (!d) return '—';
		const clean = String(d).slice(0, 10);
		const parts = clean.split('-');
		if (parts.length !== 3) return String(d);
		const [y, m, day] = parts.map(Number);
		if (!y || !m || !day) return String(d);
		return new Date(y, m - 1, day).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}

	async function handleConfirm() {
		error = '';
		submitting = true;
		try {
			await onconfirm();
			open = false;
		} catch (err: any) {
			error = err?.message ?? 'Failed to delete the movement.';
		} finally {
			submitting = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<span class="flex h-8 w-8 items-center justify-center rounded-full bg-red-50 text-red-700">
					<Trash2Icon class="h-4 w-4" />
				</span>
				Delete movement?
			</Dialog.Title>
			<Dialog.Description>
				This reverses the stock effect on the farm. The action cannot be undone.
			</Dialog.Description>
		</Dialog.Header>

		{#if movement}
			<div class="space-y-3 py-2">
				{#if error}
					<div
						class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
					>
						<AlertTriangleIcon class="mt-0.5 h-4 w-4 shrink-0" />
						<span>{error}</span>
					</div>
				{/if}

				<dl class="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-stone-50 text-sm">
					<div class="flex justify-between gap-4 px-3 py-2">
						<dt class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Farm</dt>
						<dd class="text-right font-medium text-gray-900">
							{movement.farmName}
							<span class="ml-1 font-mono text-[10px] text-gray-400">{movement.farmCode}</span>
						</dd>
					</div>
					<div class="flex justify-between gap-4 px-3 py-2">
						<dt class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Product</dt>
						<dd class="text-right font-medium text-gray-900">
							{movement.productName}
							<span class="ml-1 font-mono text-[10px] text-gray-400">{movement.sku}</span>
						</dd>
					</div>
					<div class="flex justify-between gap-4 px-3 py-2">
						<dt class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Type</dt>
						<dd class="text-right text-gray-900">
							{farmMovementTypeLabels[movement.movementType]}
							<span
								class="ml-1 font-mono text-[11px] font-semibold {movement.direction === 'in'
									? 'text-emerald-700'
									: 'text-red-700'}"
							>
								({movement.direction === 'in' ? '+' : '−'}{movement.qty})
							</span>
						</dd>
					</div>
					{#if movement.batchNumber}
						<div class="flex justify-between gap-4 px-3 py-2">
							<dt class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Batch</dt>
							<dd class="text-right text-gray-900">{movement.batchNumber}</dd>
						</div>
					{/if}
					<div class="flex justify-between gap-4 px-3 py-2">
						<dt class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Date</dt>
						<dd class="text-right text-gray-900">{formatDate(movement.createdAt)}</dd>
					</div>
				</dl>
			</div>
		{/if}

		<Dialog.Footer class="pt-2">
			<Button
				type="button"
				variant="outline"
				class="h-10"
				disabled={submitting}
				onclick={() => (open = false)}
			>
				Cancel
			</Button>
			<Button
				type="button"
				variant="destructive"
				class="h-10 bg-red-700 text-white hover:bg-red-600"
				disabled={submitting}
				onclick={handleConfirm}
			>
				{#if submitting}
					<Loader2Icon class="mr-2 h-4 w-4 animate-spin" />
					Deleting…
				{:else}
					<Trash2Icon class="mr-2 h-4 w-4" />
					Delete movement
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
