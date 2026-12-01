<script lang="ts">
	let {
		label,
		value,
		mono = false
	}: {
		label: string;
		value: string | null;
		mono?: boolean;
	} = $props();
</script>

<div class="flex items-baseline justify-between gap-3 py-1.5">
	<dt class="text-xs text-gray-500">{label}</dt>
	<dd class="text-right text-sm {mono ? 'font-mono' : ''}">
		{#if value}
			<span class="font-medium text-gray-900">{value}</span>
		{:else}
			<span class="text-gray-400">Not yet</span>
		{/if}
	</dd>
</div>
