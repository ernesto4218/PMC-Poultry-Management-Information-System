<!-- src/lib/components/trucks/TruckerFormDialog.svelte -->
<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { enhance } from '$app/forms';
	import { toast } from 'svelte-sonner';
	import { BuildingIcon } from '@lucide/svelte';
	import type { Trucker } from '#lib/types/trucks.ts';

	let {
		open = $bindable(false),
		trucker = null
	}: {
		open?: boolean;
		trucker?: Trucker | null;
	} = $props();

	let name = $state('');
	let contactPerson = $state('');
	let phone = $state('');
	let address = $state('');
	let notes = $state('');
	let saving = $state(false);
	let submitError = $state('');

	$effect(() => {
		if (open) {
			name = trucker?.name ?? '';
			contactPerson = trucker?.contactPerson ?? '';
			phone = trucker?.phone ?? '';
			address = trucker?.address ?? '';
			notes = trucker?.notes ?? '';
			submitError = '';
		}
	});

	const isEdit = $derived(!!trucker);
	const action = $derived(isEdit ? '?/updateTrucker' : '?/createTrucker');
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="border-t-4 border-t-red-700 sm:max-w-[480px]">
		<Dialog.Header>
			<Dialog.Title class="text-xl font-bold text-gray-900">
				{isEdit ? 'Edit trucker' : 'Add trucker'}
			</Dialog.Title>
			<Dialog.Description>
				{isEdit ? "Update this trucker's details." : 'Register a new trucker.'}
			</Dialog.Description>
		</Dialog.Header>

		<form
			method="POST"
			{action}
			class="space-y-4 py-2"
			use:enhance={() => {
				saving = true;
				submitError = '';
				return async ({ result, update }) => {
					saving = false;
					if (result.type === 'success') {
						toast.success(isEdit ? 'Trucker updated' : 'Trucker added');
						open = false;
						await update();
					} else if (result.type === 'failure') {
						submitError = (result.data?.message as string) ?? 'Could not save.';
					} else {
						submitError = 'Something went wrong. Please try again.';
					}
				};
			}}
		>
			{#if isEdit && trucker}
				<input type="hidden" name="id" value={trucker.id} />
			{/if}

			<div class="flex items-center gap-2 border-b border-gray-100 pb-2">
				<BuildingIcon class="h-4 w-4 text-red-700" />
				<h3 class="text-sm font-semibold text-gray-900">Trucker details</h3>
			</div>

			<div class="space-y-2">
				<Label for="trucker-name">Name <span class="text-red-600">*</span></Label>
				<Input
					id="trucker-name"
					name="name"
					bind:value={name}
					placeholder="e.g. Santos Trucking"
					required
					maxlength={150}
				/>
			</div>

			<div class="grid grid-cols-2 gap-3">
				<div class="space-y-2">
					<Label for="trucker-contact">Contact person</Label>
					<Input
						id="trucker-contact"
						name="contactPerson"
						bind:value={contactPerson}
						maxlength={120}
					/>
				</div>
				<div class="space-y-2">
					<Label for="trucker-phone">Phone</Label>
					<Input id="trucker-phone" name="phone" bind:value={phone} maxlength={80} />
				</div>
			</div>

			<div class="space-y-2">
				<Label for="trucker-address">Address</Label>
				<Input id="trucker-address" name="address" bind:value={address} maxlength={255} />
			</div>

			<div class="space-y-2">
				<Label for="trucker-notes">Notes</Label>
				<Input id="trucker-notes" name="notes" bind:value={notes} maxlength={500} />
			</div>

			{#if submitError}
				<div
					role="alert"
					class="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
				>
					{submitError}
				</div>
			{/if}

			<Dialog.Footer class="flex justify-end gap-2 border-t border-gray-100 pt-4">
				<Dialog.Close
					type="button"
					disabled={saving}
					class={buttonVariants({ variant: 'outline' })}
				>
					Cancel
				</Dialog.Close>
				<Button
					type="submit"
					disabled={saving || !name.trim()}
					class="bg-red-700 font-semibold text-white hover:bg-red-600 disabled:opacity-50"
				>
					{#if saving}Saving…{:else}{isEdit ? 'Save changes' : 'Add trucker'}{/if}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
