<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import MarkToggle from './MarkToggle.svelte';

	const WRONG = '✗';

	let { title, rows, editing }: { title: string; rows: any[]; editing: boolean } = $props();

	const bad = $derived(rows.filter((r) => r.pass === WRONG).length);
</script>

<Card.Root class="motion-preset-slide-up gap-0 overflow-hidden rounded-lg  py-0">
	<Card.Header class="border-b px-4 py-3 [.border-b]:pb-3">
		<Card.Title class="text-base">{title}</Card.Title>
		{#if bad > 0}
			<Card.Action>
				<Badge variant="destructive" class="rounded-full">{bad} not passed</Badge>
			</Card.Action>
		{/if}
	</Card.Header>
	<div class="divide-y">
		{#each rows as row}
			<div class="p-4 {row.pass === WRONG ? 'bg-red-50/70' : ''}">
				<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<p class="min-w-0 text-sm font-medium">{row.metric}</p>
					<MarkToggle
						pass={row.pass}
						metric={row.metric}
						{editing}
						onchange={(m) => (row.pass = m)}
					/>
				</div>
				{#if editing}
					<Input
						bind:value={row.actual_remarks}
						placeholder="Actual or remarks"
						aria-label="Remarks for {row.metric}"
						class="mt-2 h-11 motion-preset-slide-up rounded-xl"
					/>
				{:else if row.actual_remarks}
					<p class="mt-1 text-sm text-muted-foreground">{row.actual_remarks}</p>
				{/if}
			</div>
		{/each}
	</div>
</Card.Root>
