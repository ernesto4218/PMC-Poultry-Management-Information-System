<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import ApproveOrderDialog from './ApproveOrderDialog.svelte';
	import { getPlanner } from './planner.svelte.ts';

	let { message, planId = null }: { message?: string | null; planId?: string | null } = $props();

	const planner = getPlanner();
	const formId = 'order-form';
	let saving = $state(false);
	let confirmOpen = $state(false);
</script>

<form
	id={formId}
	method="POST"
	action="?/save"
	use:enhance={() => {
		saving = true;
		return async ({ update }) => {
			// reset: false keeps the planner state; load() reruns so rows drop to net values
			await update({ reset: false });
			saving = false;
			confirmOpen = false; // close so the result message is visible
		};
	}}
	class="flex flex-wrap items-center justify-end gap-3"
>
	<input type="hidden" name="payload" value={planner.payload} />
	<input type="hidden" name="planId" value={planId ?? ''} />

	{#if message}
		<p class="text-sm text-muted-foreground" role="status">{message}</p>
	{/if}

	{#if planner.total > 0 && planner.remaining >= 0 && !planner.driverId}
		<p class="text-xs text-red-700" role="status">Select a driver to approve.</p>
	{/if}

	<Button
		type="button"
		class="bg-red-600 hover:bg-red-700"
		disabled={!planner.canApprove || saving}
		onclick={() => (confirmOpen = true)}
	>
		Approve order
	</Button>
</form>

<ApproveOrderDialog bind:open={confirmOpen} {formId} {saving} />
