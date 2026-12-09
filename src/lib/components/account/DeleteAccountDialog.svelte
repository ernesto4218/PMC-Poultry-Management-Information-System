<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { Trash2Icon, AlertTriangleIcon } from '@lucide/svelte';
	import type { Account } from '#lib/types/accounts.ts';

	let {
		open = $bindable(false),
		account,
		currentUserId,
		onconfirm
	}: {
		open?: boolean;
		account: Account | null;
		currentUserId?: string;
		onconfirm: () => void;
	} = $props();

	const isSelf = $derived(!!account && account.id === currentUserId);
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-[420px]">
		<Dialog.Header>
			<Dialog.Title class="text-lg font-bold text-gray-900">Delete this account?</Dialog.Title>
			<Dialog.Description>
				<span class="font-semibold text-gray-800">{account?.email}</span>
				will be permanently removed along with all sessions. This can't be undone.
			</Dialog.Description>
		</Dialog.Header>

		{#if isSelf}
			<div
				class="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
			>
				<AlertTriangleIcon class="mt-0.5 h-4 w-4 shrink-0" />
				<p>You can't delete the account you're currently signed in with.</p>
			</div>
		{/if}

		<Dialog.Footer class="mt-2 flex justify-end gap-2">
			<Dialog.Close type="button" class={buttonVariants({ variant: 'outline' })}
				>Cancel</Dialog.Close
			>
			<Button
				class="bg-red-700 font-semibold text-white hover:bg-red-600 disabled:opacity-50"
				disabled={isSelf}
				onclick={onconfirm}
			>
				<Trash2Icon class="mr-2 h-4 w-4" /> Delete
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
