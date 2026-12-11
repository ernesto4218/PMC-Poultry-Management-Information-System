<script lang="ts">
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { Label } from '#lib/components/ui/label/index.js';

	let {
		value = $bindable(),
		label,
		mode,
		area = false,
		editing
	}: {
		value: any;
		label: string;
		mode?: string;
		area?: boolean;
		editing: boolean;
	} = $props();
</script>

{#if editing}
	<Label class="flex flex-col items-stretch gap-1.5">
		<span class="text-xs font-medium">{label}</span>
		{#if area}
			<Textarea rows={3} bind:value />
		{:else}
			<Input bind:value inputmode={mode as any} placeholder={label} class="h-11 rounded-xl" />
		{/if}
	</Label>
{:else}
	<div class="min-w-0">
		<p class="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
		<p class="mt-0.5 text-sm break-words whitespace-pre-wrap">{value || '—'}</p>
	</div>
{/if}
