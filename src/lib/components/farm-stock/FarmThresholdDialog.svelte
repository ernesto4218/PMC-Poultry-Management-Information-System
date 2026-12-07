<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { AlertTriangleIcon, Loader2Icon } from '@lucide/svelte';

	import type { FarmInventoryRow } from '#lib/types/farm-stock.ts';

	let {
		open = $bindable(),
		row,
		onsave
	} = $props<{
		open: boolean;
		row: FarmInventoryRow | null;
		onsave: (farmId: string, feedProductId: string, minStock: number) => Promise<void>;
	}>();

	let minStockRaw = $state('0');
	let submitting = $state(false);
	let error = $state('');

	$effect(() => {
		if (open && row) {
			minStockRaw = String(row.minStock);
			error = '';
			submitting = false;
		}
	});

	const minStock = $derived(Number(minStockRaw));
	const canSubmit = $derived(
		Number.isFinite(minStock) && minStock >= 0 && Number.isInteger(minStock)
	);

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		if (!row) return;
		if (!canSubmit) {
			error = 'Threshold must be a non-negative whole number.';
			return;
		}
		submitting = true;
		try {
			await onsave(row.farmId, row.feedProductId, minStock);
			open = false;
		} catch (err: any) {
			error = err?.message ?? 'Failed to update threshold.';
		} finally {
			submitting = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Set low-stock threshold</Dialog.Title>
			<Dialog.Description>
				{#if row}
					<span class="font-medium text-gray-900">{row.productName}</span>
					at <span class="font-medium text-gray-900">{row.farmName}</span>. Current on-hand: {row.onHand.toLocaleString()}
					sacks.
				{/if}
			</Dialog.Description>
		</Dialog.Header>

		{#if row}
			<form onsubmit={handleSubmit} class="space-y-4 py-2">
				{#if error}
					<div
						class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
					>
						<AlertTriangleIcon class="mt-0.5 h-4 w-4 shrink-0" />
						<span>{error}</span>
					</div>
				{/if}

				<div class="space-y-1.5">
					<Label for="min-stock-input">Minimum stock (sacks)</Label>
					<Input
						id="min-stock-input"
						type="number"
						min="0"
						step="1"
						inputmode="numeric"
						bind:value={minStockRaw}
						class="h-10 rounded-lg border-gray-300"
					/>
					<p class="text-xs text-gray-500">
						You’ll get a <span class="font-semibold text-amber-700">Low</span> badge once on-hand
						hits this number, and an <span class="font-semibold text-red-700">Out</span> badge at zero.
					</p>
				</div>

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
						type="submit"
						class="h-10 bg-red-700 text-white hover:bg-red-600"
						disabled={submitting || !canSubmit}
					>
						{#if submitting}
							<Loader2Icon class="mr-2 h-4 w-4 animate-spin" />
							Saving…
						{:else}
							Save threshold
						{/if}
					</Button>
				</Dialog.Footer>
			</form>
		{/if}
	</Dialog.Content>
</Dialog.Root>
