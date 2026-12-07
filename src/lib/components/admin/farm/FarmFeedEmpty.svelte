<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedEmpty.svelte -->
<script lang="ts">
	import { InboxIcon, CircleCheckIcon } from '@lucide/svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { StatusFilter } from '#lib/types/farm-feeds.ts';

	let {
		hasFilters,
		statusFilter = 'all',
		onclear
	}: { hasFilters: boolean; statusFilter?: StatusFilter; onclear: () => void } = $props();

	const messages: Record<StatusFilter, { title: string; body: string; good?: boolean }> = {
		all: { title: 'No matching farms', body: 'Try a different search or clear the filters.' },
		'needs-feed': {
			title: 'No farm is waiting for feed',
			body: 'Every farm with feed left to send has a truck on the way.',
			good: true
		},
		'on-the-way': {
			title: 'Nothing is on the road',
			body: 'No dispatched trip is waiting to arrive.'
		},
		supplied: {
			title: 'No farm is fully supplied yet',
			body: 'Farms appear here once their trips arrive and nothing is left to send.'
		},
		'no-activity': {
			title: 'Every farm has some activity',
			body: 'No farm is without a budget or a delivery.',
			good: true
		}
	};

	const msg = $derived(messages[statusFilter]);
</script>

<div class="mx-auto flex max-w-sm flex-col items-center text-center">
	{#if !hasFilters}
		<div
			class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
		>
			<InboxIcon class="h-6 w-6" />
		</div>
		<p class="font-semibold text-gray-900">No farms yet</p>
		<p class="mt-1 text-sm text-gray-500">Add a farm to start tracking feed deliveries.</p>
	{:else}
		<div
			class="mb-4 flex h-12 w-12 items-center justify-center rounded-full {msg.good
				? 'bg-emerald-50 text-emerald-600'
				: 'bg-amber-50 text-amber-600'}"
		>
			{#if msg.good}
				<CircleCheckIcon class="h-6 w-6" />
			{:else}
				<InboxIcon class="h-6 w-6" />
			{/if}
		</div>
		<p class="font-semibold text-gray-900">{msg.title}</p>
		<p class="mt-1 text-sm text-gray-500">{msg.body}</p>
		<Button variant="outline" class="mt-4" onclick={onclear}>Show all farms</Button>
	{/if}
</div>
