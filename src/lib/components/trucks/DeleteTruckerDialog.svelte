<!-- src/lib/components/trucks/DeleteTruckerDialog.svelte -->
<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { enhance } from '$app/forms';
	import { toast } from 'svelte-sonner';
	import { Trash2Icon } from '@lucide/svelte';
	import type { TruckerWithUsage } from '#lib/server/services/truckers.services.ts';

	let {
		open = $bindable(false),
		trucker = null
	}: {
		open?: boolean;
		trucker?: TruckerWithUsage | null;
	} = $props();

	let saving = $state(false);
	let submitError = $state('');

	$effect(() => {
		if (open) submitError = '';
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-[420px]">
		<Dialog.Header>
			<Dialog.Title class="text-lg font-bold text-gray-900">Delete this trucker?</Dialog.Title>
			<Dialog.Description>
				<span class="font-semibold text-gray-800">{trucker?.name}</span>
				will be permanently removed.
				{#if trucker && trucker.truckCount > 0}
					<span class="mt-2 block rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
						This trucker is used by {trucker.truckCount} truck{trucker.truckCount === 1 ? '' : 's'}.
						Reassign them first.
					</span>
				{/if}
			</Dialog.Description>
		</Dialog.Header>

		<form
			method="POST"
			action="?/deleteTrucker"
			use:enhance={() => {
				if (!trucker || trucker.truckCount > 0) {
					//@ts-ignore
					return ({ cancel }) => cancel();
				}
				saving = true;
				return async ({ result, update }) => {
					saving = false;
					if (result.type === 'success') {
						toast.success('Trucker deleted');
						open = false;
						await update();
					} else if (result.type === 'failure') {
						submitError = (result.data?.message as string) ?? 'Could not delete.';
					}
				};
			}}
		>
			{#if trucker}<input type="hidden" name="id" value={trucker.id} />{/if}

			{#if submitError}
				<div
					role="alert"
					class="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
				>
					{submitError}
				</div>
			{/if}

			<Dialog.Footer class="mt-4 flex justify-end gap-2">
				<Dialog.Close type="button" class={buttonVariants({ variant: 'outline' })}>
					Cancel
				</Dialog.Close>
				<Button
					type="submit"
					disabled={saving || !trucker || trucker.truckCount > 0}
					class="bg-red-700 font-semibold text-white hover:bg-red-600"
				>
					<Trash2Icon class="mr-2 h-4 w-4" /> Delete
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
