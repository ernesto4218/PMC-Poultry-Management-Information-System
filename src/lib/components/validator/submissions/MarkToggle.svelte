<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';

	const CHECK = '✓';
	const WRONG = '✗';

	let {
		pass,
		metric,
		editing,
		onchange
	}: {
		pass: string;
		metric: string;
		editing: boolean;
		onchange: (mark: string) => void;
	} = $props();

	const toggle = (mark: string) => onchange(pass === mark ? '' : mark);
</script>

{#if editing}
	<div class="flex w-full gap-2 sm:w-auto" role="group" aria-label={metric}>
		<Button
			type="button"
			variant="outline"
			aria-label="Passed"
			aria-pressed={pass === CHECK}
			onclick={() => toggle(CHECK)}
			class="h-11 flex-1 gap-1.5 rounded-full px-3 text-sm font-semibold {pass === CHECK
				? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 hover:text-white'
				: 'text-muted-foreground'}"
		>
			<svg
				class="size-4"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="3"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<path d="M5 12.5l4.5 4.5L19 7.5" />
			</svg>
			Passed
		</Button>
		<Button
			type="button"
			variant="outline"
			aria-label="Not passed"
			aria-pressed={pass === WRONG}
			onclick={() => toggle(WRONG)}
			class="h-11 flex-1 gap-1.5 rounded-full px-3 text-sm font-semibold {pass === WRONG
				? 'border-red-600 bg-red-600 text-white hover:bg-red-700 hover:text-white'
				: 'text-muted-foreground'}"
		>
			<svg
				class="size-4"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="3"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<path d="M6 6l12 12M18 6L6 18" />
			</svg>
			Not passed
		</Button>
	</div>
{:else if pass === CHECK}
	<Badge variant="secondary" class="shrink-0 rounded-full bg-emerald-100 text-emerald-800">
		Passed
	</Badge>
{:else if pass === WRONG}
	<Badge variant="destructive" class="shrink-0 rounded-full">Not passed</Badge>
{:else}
	<Badge variant="outline" class="shrink-0 rounded-full text-muted-foreground">Not marked</Badge>
{/if}
