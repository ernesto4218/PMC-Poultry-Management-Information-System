<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import StatusBadge from './StatusBadge.svelte';

	let {
		item,
		href,
		active,
		isAdmin,
		ownerLabel,
		fmt
	}: {
		item: any;
		href: string;
		active: boolean;
		isAdmin: boolean;
		ownerLabel: (o: any) => string;
		fmt: (d: any) => string;
	} = $props();
</script>

<a
	{href}
	aria-current={active ? 'true' : undefined}
	class="motion-preset-slide-up block rounded-2xl focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none"
>
	<Card.Root
		class="gap-1 rounded-lg px-4 py-3 transition-colors {active
			? 'border-red-500 bg-red-50/50 ring-1 ring-red-500/20'
			: 'hover:border-foreground/30'}"
	>
		<div class="flex items-start justify-between gap-2">
			<p class="min-w-0 truncate font-semibold">{item.summary.farm ?? 'Unnamed farm'}</p>
			<StatusBadge status={item.status} />
		</div>
		{#if isAdmin}
			<p class="truncate text-sm text-muted-foreground">{ownerLabel(item)}</p>
		{/if}
		<p class="text-xs text-muted-foreground">
			{#if item.summary.dateOfVisit}Visited {item.summary.dateOfVisit}.{/if}
			Updated {fmt(item.updatedAt)}
		</p>
		<div class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium">
			<span class="text-emerald-700">{item.summary.passed} passed</span>
			<span class={item.summary.notPassed > 0 ? 'text-red-600' : 'text-muted-foreground'}>
				{item.summary.notPassed} not passed
			</span>
			{#if item.issues > 0}
				<span class="text-amber-700">{item.issues} to review</span>
			{/if}
		</div>
	</Card.Root>
</a>
