<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { SearchIcon } from '@lucide/svelte';
	import type { Farm, ValidatorAccount } from '#lib/types/farms.ts';
	import { toast } from 'svelte-sonner';

	let {
		open = $bindable(false),
		validator = null,
		farms,
		onsave
	}: {
		open?: boolean;
		validator?: ValidatorAccount | null;
		farms: Farm[];
		onsave: (farmId: string | null) => Promise<void> | void;
	} = $props();

	let selected = $state<string | null>(null);
	let search = $state('');
	let saving = $state(false);
	let error = $state('');

	$effect(() => {
		if (open && validator) {
			selected = validator.farm?.farmId ?? null;
			search = '';
			error = '';
		}
	});

	const filtered = $derived(
		farms.filter((f) => {
			const q = search.trim().toLowerCase();
			if (!q) return true;
			return f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q);
		})
	);

	async function save() {
		if (saving) return;
		saving = true;
		error = '';
		try {
			await onsave(selected);
			open = false;
		} catch (err) {
			error = err instanceof Error ? err.message : 'Could not save assignment.';
			toast.error(error);
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="border-t-4 border-t-red-700 sm:max-w-[520px]">
		<Dialog.Header>
			<Dialog.Title class="text-xl font-bold text-gray-900">Assign farm</Dialog.Title>
			<Dialog.Description>
				{#if validator}
					Choose the farm
					<span class="font-semibold text-gray-700">{validator.name}</span> is responsible for. A validator
					can only be assigned to one farm.
				{/if}
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-3 py-2">
			<div class="relative">
				<SearchIcon
					class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
				/>
				<Input bind:value={search} placeholder="Search farms by name or code…" class="h-10 pl-9" />
			</div>

			<div class="max-h-[340px] overflow-y-auto rounded-lg border border-gray-200">
				<ul class="divide-y divide-gray-100">
					<!-- Unassign option -->
					<li>
						<button
							type="button"
							class="flex w-full items-center gap-3 p-3 text-left hover:bg-stone-50"
							onclick={() => (selected = null)}
						>
							<span
								class="flex h-4 w-4 items-center justify-center rounded-full border {selected ===
								null
									? 'border-red-700'
									: 'border-gray-300'}"
							>
								{#if selected === null}
									<span class="h-2 w-2 rounded-full bg-red-700"></span>
								{/if}
							</span>
							<span class="text-sm font-medium text-gray-500 italic"> No farm (unassigned) </span>
						</button>
					</li>

					{#if filtered.length === 0 && search.trim()}
						<li class="p-6 text-center text-sm text-gray-500">No farms match "{search}".</li>
					{:else}
						{#each filtered as f (f.id)}
							{@const checked = selected === f.id}
							<li>
								<button
									type="button"
									class="flex w-full items-center gap-3 p-3 text-left hover:bg-stone-50"
									onclick={() => (selected = f.id)}
								>
									<span
										class="flex h-4 w-4 items-center justify-center rounded-full border {checked
											? 'border-red-700'
											: 'border-gray-300'}"
									>
										{#if checked}
											<span class="h-2 w-2 rounded-full bg-red-700"></span>
										{/if}
									</span>
									<div class="min-w-0 flex-1">
										<p class="truncate text-sm font-medium text-gray-900">{f.name}</p>
										<p class="truncate text-xs text-gray-500">
											{f.code} · {f.type}
										</p>
									</div>
									<span
										class="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-gray-600"
										title="Validators already assigned to this farm"
									>
										{f.validatorCount ?? 0}
										{(f.validatorCount ?? 0) === 1 ? 'validator' : 'validators'}
									</span>
								</button>
							</li>
						{/each}
					{/if}
				</ul>
			</div>
		</div>

		<Dialog.Footer class="flex justify-end gap-2 border-t border-gray-100 pt-4">
			<Dialog.Close type="button" disabled={saving} class={buttonVariants({ variant: 'outline' })}>
				Cancel
			</Dialog.Close>
			<Button
				type="button"
				onclick={save}
				disabled={saving}
				class="bg-red-700 font-semibold text-white hover:bg-red-600"
			>
				{saving ? 'Saving…' : 'Save'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
