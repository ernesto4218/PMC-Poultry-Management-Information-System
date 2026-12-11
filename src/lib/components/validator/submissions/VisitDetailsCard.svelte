<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import FieldInput from './FieldInput.svelte';

	let { header, editing }: { header: any; editing: boolean } = $props();

	const FIELDS = [
		{ name: 'farm', label: 'Farm' },
		{ name: 'chick_in_date', label: 'Chick-in date' },
		{ name: 'checklist_day', label: 'Checklist day' },
		{ name: 'validated_by', label: 'Validated by' },
		{ name: 'date_of_visit', label: 'Date of visit' }
	];
</script>

<Card.Root class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg py-0">
	<Card.Header class="border-b px-4 py-3 [.border-b]:pb-3">
		<Card.Title class="text-base">Visit details</Card.Title>
	</Card.Header>
	<Card.Content class="p-4">
		<div class="grid gap-3 sm:grid-cols-2">
			{#each FIELDS as f, i}
				<div class={i === FIELDS.length - 1 ? 'sm:col-span-2' : ''}>
					<FieldInput bind:value={header[f.name]} label={f.label} {editing} />
				</div>
			{/each}
		</div>
	</Card.Content>
</Card.Root>
