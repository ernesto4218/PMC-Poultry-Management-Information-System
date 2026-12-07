<!-- BudgetApprovalFooter.svelte -->
<script lang="ts">
	import { TriangleAlert } from '@lucide/svelte';
	import * as AlertDialog from '../ui/alert-dialog/index.js';
	import Button from '../ui/button/button.svelte';

	let {
		onApprove,
		isPending = false,
		disabled = false
	}: {
		onApprove: () => void | Promise<void>;
		isPending?: boolean;
		disabled?: boolean;
	} = $props();
</script>

<div class="flex w-full flex-col gap-3 border-t pt-4 sm:flex-row sm:items-start sm:justify-between">
	<div class="flex items-start gap-2">
		<TriangleAlert class="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" />
		<div class="text-xs leading-relaxed text-muted-foreground">
			<p class="font-medium text-foreground">Approval is permanent</p>
			<p>
				Once approved, this budget placement is locked and can't be edited. It becomes the reference
				for every downstream flow and role that uses it. To change it later, you'll need to void
				this placement and create a new one.
			</p>
		</div>
	</div>

	<AlertDialog.Root>
		<AlertDialog.Trigger>
			{#snippet child({ props })}
				<Button {...props} {disabled} class="shrink-0 bg-red-600 text-xs hover:bg-red-500">
					{isPending ? 'Approving…' : 'Approve'}
				</Button>
			{/snippet}
		</AlertDialog.Trigger>

		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Approve this budget placement?</AlertDialog.Title>
				<AlertDialog.Description>This action cannot be undone.</AlertDialog.Description>
			</AlertDialog.Header>

			<ul class="space-y-1.5 text-sm text-muted-foreground">
				<li class="flex gap-2">
					<span aria-hidden="true">•</span>
					<span>The placement is locked and can no longer be edited.</span>
				</li>
				<li class="flex gap-2">
					<span aria-hidden="true">•</span>
					<span>
						It becomes the source of truth for every downstream flow and role that references it.
					</span>
				</li>
				<li class="flex gap-2">
					<span aria-hidden="true">•</span>
					<span>
						To change it later, this placement must be voided and replaced with a new one.
					</span>
				</li>
			</ul>

			<AlertDialog.Footer>
				<AlertDialog.Cancel disabled={isPending}>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action
					onclick={onApprove}
					disabled={isPending}
					class="bg-red-600 text-xs hover:bg-red-500"
				>
					{isPending ? 'Approving…' : 'Approve and lock'}
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
</div>
