<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { AlertTriangleIcon, Loader2Icon } from '@lucide/svelte';

	import { farmMovementTypeLabels, type FarmMovementType } from '#lib/types/farm-stock.ts';

	let {
		open = $bindable(),
		initialType = 'delivery',
		initialFarmId = '',
		initialProductId = '',
		products,
		farms,
		chickBatches,
		onsave
	} = $props<{
		open: boolean;
		initialType: FarmMovementType;
		initialFarmId: string;
		initialProductId: string;
		products: { id: string; name: string; sku: string }[];
		farms: { id: string; name: string; code: string }[];
		chickBatches: {
			id: string;
			farmId: string;
			batchNumber: string;
			volume: number;
			dateSet: string;
		}[];
		onsave: (payload: {
			farmId: string;
			feedProductId: string;
			movementType: FarmMovementType;
			direction: 'in' | 'out';
			qty: number;
			chickBatchId: string | null;
			truckPlate: string;
			status: string;
			remarks: string;
		}) => Promise<void>;
	}>();

	// ---- Local form state ----
	let farmId = $state('');
	let feedProductId = $state('');
	let movementType = $state<FarmMovementType>('delivery');
	let adjustDirection = $state<'in' | 'out'>('in');
	let qtyRaw = $state('');
	let chickBatchId = $state('');
	let truckPlate = $state('');
	let status = $state('Completed');
	let remarks = $state('');
	let submitting = $state(false);
	let error = $state('');

	// Reset every time the dialog opens (parent sets initial* before flipping `open`)
	$effect(() => {
		if (open) {
			farmId = initialFarmId;
			feedProductId = initialProductId;
			movementType = initialType;
			adjustDirection = 'in';
			qtyRaw = '';
			chickBatchId = '';
			truckPlate = '';
			status = 'Completed';
			remarks = '';
			error = '';
			submitting = false;
		}
	});

	// ---- Derived ----
	const farmBatches = $derived(chickBatches.filter((b) => !farmId || b.farmId === farmId));

	const direction = $derived<'in' | 'out'>(
		movementType === 'delivery'
			? 'in'
			: movementType === 'consumption' || movementType === 'return'
				? 'out'
				: adjustDirection
	);

	const requiresBatch = $derived(movementType === 'consumption');
	const requiresTruck = $derived(movementType === 'delivery' || movementType === 'return');
	const qty = $derived(Number(qtyRaw));

	const canSubmit = $derived(
		farmId !== '' &&
			feedProductId !== '' &&
			Number.isFinite(qty) &&
			qty > 0 &&
			(!requiresBatch || chickBatchId !== '')
	);

	function directionLabel(d: 'in' | 'out') {
		return d === 'in' ? 'Stock in (+)' : 'Stock out (–)';
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		error = '';

		if (!farmId) {
			error = 'Please select a farm.';
			return;
		}
		if (!feedProductId) {
			error = 'Please select a feed product.';
			return;
		}
		if (!Number.isFinite(qty) || qty <= 0) {
			error = 'Quantity must be a positive whole number.';
			return;
		}
		if (!Number.isInteger(qty)) {
			error = 'Quantity must be a whole number of sacks.';
			return;
		}
		if (requiresBatch && !chickBatchId) {
			error = 'Please select a chick batch for consumption.';
			return;
		}

		submitting = true;
		try {
			await onsave({
				farmId,
				feedProductId,
				movementType,
				direction,
				qty,
				chickBatchId: requiresBatch ? chickBatchId : null,
				truckPlate: requiresTruck ? truckPlate.trim() : '',
				status,
				remarks: remarks.trim()
			});
			open = false;
		} catch (err: any) {
			error = err?.message ?? 'Failed to record the movement.';
		} finally {
			submitting = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Record farm movement</Dialog.Title>
			<Dialog.Description>Track feed moving in or out of a farm.</Dialog.Description>
		</Dialog.Header>

		<form onsubmit={handleSubmit} class="space-y-4 py-2">
			{#if error}
				<div
					class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
				>
					<AlertTriangleIcon class="mt-0.5 h-4 w-4 shrink-0" />
					<span>{error}</span>
				</div>
			{/if}

			<!-- Farm -->
			<div class="space-y-1.5">
				<Label for="farm-select">Farm</Label>
				<Select.Root type="single" bind:value={farmId}>
					<Select.Trigger id="farm-select" class="w-full rounded-lg border-gray-300 text-sm">
						{farmId ? (farms.find((f) => f.id === farmId)?.name ?? 'Select farm') : 'Select farm'}
					</Select.Trigger>
					<Select.Content>
						{#each farms as f (f.id)}
							<Select.Item value={f.id}>
								{f.name}
								<span class="ml-1 font-mono text-[10px] text-gray-400">{f.code}</span>
							</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			<!-- Product -->
			<div class="space-y-1.5">
				<Label for="product-select">Feed product</Label>
				<Select.Root type="single" bind:value={feedProductId}>
					<Select.Trigger id="product-select" class="w-full rounded-lg border-gray-300 text-sm">
						{feedProductId
							? (products.find((p) => p.id === feedProductId)?.name ?? 'Select product')
							: 'Select product'}
					</Select.Trigger>
					<Select.Content>
						{#each products as p (p.id)}
							<Select.Item value={p.id}>
								{p.name}
								<span class="ml-1 font-mono text-[10px] text-gray-400">{p.sku}</span>
							</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>

			<!-- Movement type -->
			<div class="space-y-1.5">
				<Label for="type-select">Movement type</Label>
				<Select.Root type="single" bind:value={movementType}>
					<Select.Trigger id="type-select" class="w-full rounded-lg border-gray-300 text-sm">
						{farmMovementTypeLabels[movementType]}
					</Select.Trigger>
					<Select.Content>
						<Select.Item value="delivery">Delivery (in)</Select.Item>
						<Select.Item value="consumption">Consumption (out)</Select.Item>
						<Select.Item value="return">Return to warehouse (out)</Select.Item>
						<Select.Item value="adjustment">Adjustment</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>

			<!-- Direction (only for adjustment) -->
			{#if movementType === 'adjustment'}
				<div class="space-y-1.5">
					<Label for="direction-select">Direction</Label>
					<Select.Root type="single" bind:value={adjustDirection}>
						<Select.Trigger id="direction-select" class="w-full rounded-lg border-gray-300 text-sm">
							{directionLabel(adjustDirection)}
						</Select.Trigger>
						<Select.Content>
							<Select.Item value="in">Stock in (+)</Select.Item>
							<Select.Item value="out">Stock out (–)</Select.Item>
						</Select.Content>
					</Select.Root>
				</div>
			{/if}

			<!-- Quantity -->
			<div class="space-y-1.5">
				<Label for="qty-input">Quantity (sacks)</Label>
				<Input
					id="qty-input"
					type="number"
					min="1"
					step="1"
					inputmode="numeric"
					bind:value={qtyRaw}
					placeholder="e.g. 120"
					class="h-10 rounded-lg border-gray-300"
				/>
			</div>

			<!-- Chick batch (consumption only) -->
			{#if requiresBatch}
				<div class="space-y-1.5">
					<Label for="batch-select">Chick batch</Label>
					{#if farmBatches.length === 0}
						<p
							class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
						>
							No chick batches exist for this farm yet.
						</p>
					{:else}
						<Select.Root type="single" bind:value={chickBatchId}>
							<Select.Trigger id="batch-select" class="w-full rounded-lg border-gray-300 text-sm">
								{chickBatchId
									? (farmBatches.find((b) => b.id === chickBatchId)?.batchNumber ?? 'Select batch')
									: 'Select batch'}
							</Select.Trigger>
							<Select.Content>
								{#each farmBatches as b (b.id)}
									<Select.Item value={b.id}>
										{b.batchNumber}
										<span class="ml-1 font-mono text-[10px] text-gray-400">
											{b.dateSet}
										</span>
									</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					{/if}
				</div>
			{/if}

			<!-- Truck plate (delivery / return) -->
			{#if requiresTruck}
				<div class="space-y-1.5">
					<Label for="truck-input">Truck plate</Label>
					<Input
						id="truck-input"
						bind:value={truckPlate}
						placeholder="e.g. ABC 1234"
						class="h-10 rounded-lg border-gray-300"
					/>
				</div>
			{/if}

			<!-- Status -->
			<div class="space-y-1.5">
				<Label for="status-select">Status</Label>
				<Select.Root type="single" bind:value={status}>
					<Select.Trigger id="status-select" class="w-full rounded-lg border-gray-300 text-sm">
						{status}
					</Select.Trigger>
					<Select.Content>
						<Select.Item value="Completed">Completed</Select.Item>
						<Select.Item value="Pending">Pending</Select.Item>
						<Select.Item value="Cancelled">Cancelled</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>

			<!-- Remarks -->
			<div class="space-y-1.5">
				<Label for="remarks-input">Remarks</Label>
				<Input
					id="remarks-input"
					bind:value={remarks}
					placeholder="Optional note"
					class="h-10 rounded-lg border-gray-300"
				/>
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
						Save movement
					{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
