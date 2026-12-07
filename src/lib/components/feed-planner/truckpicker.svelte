<script lang="ts">
	import { getPlanner } from './planner.svelte.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import * as Command from '#lib/components/ui/command/index.ts';
	import Check from '@lucide/svelte/icons/check';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import { Truck } from '@lucide/svelte';

	const planner = getPlanner();

	let open = $state(false);

	const trucks = $derived(planner.data.trucks);
	const selected = $derived(trucks.find((t) => t.id === planner.selectedTruck));

	function pick(id: string) {
		planner.selectTruck(id);
		open = false;
	}
</script>

<div class="flex min-w-0 flex-col gap-1.5">
	<p class="text-xs font-semibold text-stone-700">Select Available Truck</p>

	<Popover.Root bind:open>
		<Popover.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					type="button"
					variant="outline"
					role="combobox"
					aria-expanded={open}
					aria-label="Truck for this order"
					class="h-auto min-h-9 w-full min-w-0 items-start justify-between px-3 py-1.5 text-left text-xs font-medium whitespace-normal
						{selected ? 'border-red-600/40 bg-red-50 text-red-800 hover:bg-red-50' : 'bg-white text-stone-600'}"
				>
					{#if selected}
						<span class="flex min-w-0 flex-1 flex-col gap-0.5">
							<span class="flex flex-wrap items-center gap-1.5">
								<span class="font-semibold">{selected.id}</span>
								<span
									class="flex flex-row items-center gap-1 rounded-full bg-red-600 px-1.5 text-[11px] text-white tabular-nums"
								>
									<Truck class="size-3" />
									{selected.capacity}
								</span>
							</span>
							{#if selected.trucker?.trim()}
								<span class="font-normal break-words text-stone-600">
									{selected.trucker.trim()}
								</span>
							{/if}
						</span>
					{:else}
						<span class="self-center font-normal">Choose a truck…</span>
					{/if}
					<ChevronsUpDown class="mt-0.5 size-3.5 shrink-0 self-center opacity-50" />
				</Button>
			{/snippet}
		</Popover.Trigger>

		<Popover.Content class="w-96 max-w-[calc(100vw-2rem)] p-0" align="start">
			<Command.Root>
				<Command.Input placeholder="Search plate or trucker…" class="h-8 text-xs" />
				<Command.List class="max-h-72">
					<Command.Empty class="py-4 text-xs">No truck found.</Command.Empty>
					<Command.Group>
						{#each trucks as t (t.id)}
							{@const on = planner.selectedTruck === t.id}
							<Command.Item
								value="{t.id} {t.trucker ?? ''}"
								onSelect={() => pick(t.id)}
								class="items-start gap-2 text-xs {on ? 'bg-red-50 text-red-800' : ''}"
							>
								<Check class="mt-0.5 size-3.5 shrink-0 {on ? 'text-red-600' : 'opacity-0'}" />
								<span class="flex flex-1 flex-col gap-0.5">
									<span class="font-medium">{t.id}</span>
									{#if t.trucker?.trim()}
										<span class="break-words text-stone-500">{t.trucker.trim()}</span>
									{/if}
								</span>
								<span
									class="flex shrink-0 flex-row items-center gap-2 rounded-full bg-stone-100 px-1.5 text-[11px] text-muted-foreground tabular-nums"
								>
									<Truck class="size-3" />
									{t.capacity} Capacity
								</span>
							</Command.Item>
						{/each}
					</Command.Group>
				</Command.List>
			</Command.Root>
		</Popover.Content>
	</Popover.Root>
</div>
