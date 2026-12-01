<script lang="ts">
	import { CheckIcon } from '@lucide/svelte';
	import { pillCls } from '../dispatch-utils.ts';

	let { label, on }: { label: string; on: boolean } = $props();
</script>

<span
	class="{pillCls} {on
		? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
		: 'bg-stone-100 text-gray-500 ring-stone-200'}"
>
	{#if on}
		<CheckIcon class="h-3 w-3" />
	{:else}
		<span class="h-1.5 w-1.5 rounded-full bg-current opacity-40"></span>
	{/if}
	{label}
</span>
