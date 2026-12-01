<script lang="ts">
	import type { Component, Snippet } from 'svelte';

	let {
		label,
		value,
		icon: Icon,
		tint,
		children
	}: {
		label: string;
		value: string | number;
		icon: Component<any>;
		/** Tailwind classes for the icon tile, e.g. "bg-red-50 text-red-700" */
		tint: string;
		/** Optional hint line under the value */
		children?: Snippet;
	} = $props();
</script>

<div class="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
	<div class="flex items-center gap-3">
		<div class="flex h-10 w-10 items-center justify-center rounded-xl {tint}">
			<Icon class="h-5 w-5" />
		</div>
		<p class="text-xs font-semibold tracking-wider text-gray-500 uppercase">{label}</p>
	</div>
	<p class="mt-4 text-3xl font-bold tracking-tight text-gray-900">{value}</p>
	{#if children}
		<p class="mt-1 text-xs text-gray-500">{@render children()}</p>
	{/if}
</div>
