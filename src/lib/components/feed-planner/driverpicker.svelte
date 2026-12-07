<script lang="ts">
	import { getPlanner } from './planner.svelte.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Popover from '#lib/components/ui/popover/index.ts';
	import * as Command from '#lib/components/ui/command/index.ts';
	import Check from '@lucide/svelte/icons/check';
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import { User } from '@lucide/svelte';

	const planner = getPlanner();

	let open = $state(false);

	const drivers = $derived(planner.data.drivers);
	const selected = $derived(drivers.find((d: any) => d.id === planner.selectedDriver));

	function pick(id: string | null) {
		planner.selectDriver(id);
		open = false;
	}
</script>

<div class="flex min-w-0 flex-col gap-1.5">
	<p class="text-xs font-semibold text-stone-700">Select Available Driver</p>

	<Popover.Root bind:open>
		<Popover.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					type="button"
					variant="outline"
					role="combobox"
					aria-expanded={open}
					aria-label="Driver for this order"
					class="h-auto min-h-9 w-full min-w-0 items-start justify-between px-3 py-1.5 text-left text-xs font-medium whitespace-normal
						{selected ? 'border-red-600/40 bg-red-50 text-red-800 hover:bg-red-50' : 'bg-white text-stone-600'}"
				>
					{#if selected}
						<span class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 self-center">
							<span
								class="flex size-5 shrink-0 items-center justify-center rounded-full bg-red-600 text-white"
							>
								<User class="size-3" />
							</span>
							<span class="font-semibold break-words">{selected.name}</span>
						</span>
					{:else}
						<span class="self-center font-normal">Choose a driver…</span>
					{/if}
					<ChevronsUpDown class="mt-0.5 size-3.5 shrink-0 self-center opacity-50" />
				</Button>
			{/snippet}
		</Popover.Trigger>

		<Popover.Content class="h-full w-96 max-w-[calc(100vw-2rem)]  p-0" align="start">
			<Command.Root>
				<Command.Input placeholder="Search driver name…" class="h-8 text-xs" />
				<Command.List class="max-h-72">
					<Command.Empty class="py-4 text-xs">No driver found.</Command.Empty>
					<Command.Group>
						{#if selected}
							<Command.Item
								value="__none__ no driver clear"
								onSelect={() => pick(null)}
								class="gap-2 text-xs text-stone-500"
							>
								<Check class="size-3.5 shrink-0 opacity-0" />
								No driver
							</Command.Item>
						{/if}
						{#each drivers as d (d.id)}
							{@const on = planner.selectedDriver === d.id}
							<Command.Item
								value="{d.name} {d.id}"
								onSelect={() => pick(d.id)}
								class="items-start gap-2 text-xs {on ? 'bg-red-50 text-red-800' : ''}"
							>
								<Check class="mt-0.5 size-3.5 shrink-0 {on ? 'text-red-600' : 'opacity-0'}" />
								<span class="flex flex-1 items-center gap-1.5">
									<User class="size-3 shrink-0 text-stone-400" />
									<span class="font-medium break-words">{d.name}</span>
								</span>
							</Command.Item>
						{/each}
					</Command.Group>
				</Command.List>
			</Command.Root>
		</Popover.Content>
	</Popover.Root>
</div>
