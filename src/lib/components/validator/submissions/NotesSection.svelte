<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import FieldInput from './FieldInput.svelte';

	let { notes = $bindable(), actions = $bindable(), editing }: any = $props();
</script>

<Card.Root class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg py-0">
	<Card.Header class="border-b px-4 py-3 [.border-b]:pb-3">
		<Card.Title class="text-base">Notes</Card.Title>
	</Card.Header>
	<Card.Content class="space-y-3 p-4">
		<FieldInput bind:value={notes} label="Others" area {editing} />
		<FieldInput bind:value={actions} label="Actions" area {editing} />
	</Card.Content>
</Card.Root>
