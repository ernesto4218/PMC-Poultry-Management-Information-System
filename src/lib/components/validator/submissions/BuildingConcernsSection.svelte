<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import FieldInput from './FieldInput.svelte';

	let { concerns, editing }: { concerns: any; editing: boolean } = $props();
</script>

<Card.Root class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg py-0">
	<Card.Header class="border-b px-4 py-3 [.border-b]:pb-3">
		<Card.Title class="text-base">Building concerns</Card.Title>
	</Card.Header>
	<Card.Content class="p-4">
		<div class="grid gap-3 md:grid-cols-2">
			{#each ['left_column', 'right_column'] as col}
				{#each concerns?.[col] ?? [] as row}
					<div class="rounded-xl border p-3">
						<p class="mb-2 text-sm font-medium">{row.area_of_concern}</p>
						<div class="space-y-2">
							<FieldInput
								bind:value={row.concern_and_urgency}
								label="Concern and urgency"
								{editing}
							/>
							<FieldInput bind:value={row.action} label="Action" {editing} />
						</div>
					</div>
				{/each}
			{/each}
		</div>
	</Card.Content>
</Card.Root>
