<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import FieldInput from './FieldInput.svelte';

	let { rows, editing }: { rows: any[]; editing: boolean } = $props();

	const SEG_FIELDS = [
		{ name: 'weight', label: 'Weight', mode: 'decimal' },
		{ name: 'heads', label: 'Heads', mode: 'numeric' },
		{ name: 'perc_percent', label: 'Perc %', mode: 'decimal' },
		{ name: 'sampling', label: 'Sampling', mode: 'text', wide: true }
	];
</script>

<Card.Root class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg py-0">
	<Card.Header class="border-b px-4 py-3 [.border-b]:pb-3">
		<Card.Title class="text-base">Segregation</Card.Title>
	</Card.Header>
	<Card.Content class="space-y-3 p-4">
		{#each rows as row}
			<div class="rounded-xl border bg-muted/20 p-3">
				<p class="text-sm font-semibold text-red-600">{row.size}</p>
				<div class="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
					{#each SEG_FIELDS as f}
						<div class={f.wide ? 'col-span-2 sm:col-span-1' : ''}>
							<FieldInput bind:value={row[f.name]} label={f.label} mode={f.mode} {editing} />
						</div>
					{/each}
				</div>
			</div>
		{/each}
	</Card.Content>
</Card.Root>
