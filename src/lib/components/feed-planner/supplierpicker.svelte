<script lang="ts">
	import { getPlanner } from './planner.svelte.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import * as Command from '#lib/components/ui/command/index.ts';
	import Check from '@lucide/svelte/icons/check';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import { Building2 } from '@lucide/svelte';

	const planner = getPlanner();

	let open = $state(false);

	const suppliers = $derived(planner.data.suppliers);
	const selected = $derived(planner.supplier);

	function pick(id: string | null) {
		planner.selectSupplier(id);
		open = false;
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				type="button"
				variant="outline"
				role="combobox"
				aria-expanded={open}
				aria-label="Supplier"
				class="h-auto min-h-9 w-full min-w-0 items-start justify-between px-3 py-1.5 text-left text-sm font-normal whitespace-normal
					{selected
					? 'border-red-600/40 bg-red-50 text-red-800 hover:bg-red-50'
					: 'bg-white text-muted-foreground'}"
			>
				{#if selected}
					<span class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 self-center">
						<Building2 class="size-3.5 shrink-0" />
						<span class="font-medium break-words">{selected.name}</span>
						{#if selected.code}
							<span class="rounded-full bg-red-600 px-1.5 text-[11px] text-white">
								{selected.code}
							</span>
						{/if}
					</span>
				{:else}
					<span class="self-center">Choose a supplier…</span>
				{/if}
				<ChevronsUpDown class="mt-0.5 size-3.5 shrink-0 self-center opacity-50" />
			</Button>
		{/snippet}
	</Popover.Trigger>

	<Popover.Content class="w-96 max-w-[calc(100vw-2rem)] p-0" align="start">
		<Command.Root>
			<Command.Input placeholder="Search supplier name or code…" class="h-8 text-xs" />
			<Command.List class="max-h-72">
				<Command.Empty class="py-4 text-xs">No supplier found.</Command.Empty>
				<Command.Group>
					{#if selected}
						<Command.Item
							value="__none__ no supplier clear"
							onSelect={() => pick(null)}
							class="gap-2 text-xs text-stone-500"
						>
							<Check class="size-3.5 shrink-0 opacity-0" />
							No supplier
						</Command.Item>
					{/if}
					{#each suppliers as s (s.id)}
						{@const on = planner.selectedSupplier === s.id}
						<Command.Item
							value="{s.name} {s.code}"
							onSelect={() => pick(s.id)}
							class="items-start gap-2 text-xs {on ? 'bg-red-50 text-red-800' : ''}"
						>
							<Check class="mt-0.5 size-3.5 shrink-0 {on ? 'text-red-600' : 'opacity-0'}" />
							<span class="flex flex-1 items-center gap-1.5">
								<Building2 class="size-3 shrink-0 text-stone-400" />
								<span class="font-medium break-words">{s.name}</span>
							</span>
							{#if s.code}
								<span
									class="shrink-0 rounded-full bg-stone-100 px-1.5 text-[11px] text-muted-foreground"
								>
									{s.code}
								</span>
							{/if}
						</Command.Item>
					{/each}
				</Command.Group>
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
