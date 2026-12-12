<script lang="ts">
	import { toast } from 'svelte-sonner';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import {
		SearchIcon,
		InboxIcon,
		XIcon,
		ShieldCheckIcon,
		MapPinIcon,
		Link2Icon,
		AlertTriangleIcon
	} from '@lucide/svelte';
	import type { Farm, ValidatorAccount } from '#lib/types/farms.ts';
	import AssignFarmsDialog from '#lib/components/validator/AssignFarmsDialog.svelte';

	let {
		data
	}: {
		data: { validators: ValidatorAccount[]; farms: Farm[]; currentUserId: string };
	} = $props();

	let validators = $state<ValidatorAccount[]>(data.validators ?? []);
	let farmsState = $state<Farm[]>(data.farms ?? []);

	let search = $state('');
	let assignOpen = $state(false);
	let selectedValidator = $state<ValidatorAccount | null>(null);

	const filtered = $derived.by(() => {
		const q = search.trim().toLowerCase();
		if (!q) return validators;
		return validators.filter(
			(v) => v.name.toLowerCase().includes(q) || v.email.toLowerCase().includes(q)
		);
	});

	const stats = $derived({
		totalValidators: validators.length,
		totalFarms: farmsState.length,
		assignedCount: validators.filter((v) => v.farm).length,
		uncoveredFarms: (() => {
			const covered = new Set(validators.filter((v) => v.farm).map((v) => v.farm!.farmId));
			return farmsState.filter((f) => !covered.has(f.id)).length;
		})()
	});

	function openAssign(v: ValidatorAccount) {
		selectedValidator = v;
		assignOpen = true;
	}

	async function handleSave(farmId: string | null) {
		if (!selectedValidator) return;

		const res = await fetch(`/api/validator/${selectedValidator.id}/farms`, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ farmId })
		});
		if (!res.ok) {
			const body = (await res.json().catch(() => ({}))) as { error?: string };
			throw new Error(body.error || 'Failed to save assignment.');
		}

		const prevFarmId = selectedValidator.farm?.farmId ?? null;
		const newFarm = farmId ? (farmsState.find((f) => f.id === farmId) ?? null) : null;
		const targetId = selectedValidator.id;

		validators = validators.map((v) =>
			v.id === targetId
				? {
						...v,
						farm: newFarm
							? {
									farmId: newFarm.id,
									farmName: newFarm.name,
									farmCode: newFarm.code,
									farmType: newFarm.type
								}
							: null
					}
				: v
		);

		// keep the local farm→validator counts in sync
		if (prevFarmId !== farmId) {
			farmsState = farmsState.map((f) => {
				if (f.id === prevFarmId) {
					return { ...f, validatorCount: Math.max(0, (f.validatorCount ?? 0) - 1) };
				}
				if (f.id === farmId) {
					return { ...f, validatorCount: (f.validatorCount ?? 0) + 1 };
				}
				return f;
			});
		}

		toast.success(
			newFarm
				? `Assigned ${selectedValidator.name} to ${newFarm.name}`
				: `Unassigned ${selectedValidator.name}`
		);
	}
</script>

<svelte:head>
	<title>Validators | Puting Manok Corporation</title>
</svelte:head>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-7xl space-y-6">
		<!-- HEADER -->
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<p class="text-xs font-semibold tracking-wider text-red-700 uppercase">Team Accounts</p>
				<h1 class="mt-1 text-3xl font-bold tracking-tight text-gray-900">Validators</h1>
				<p class="mt-1 text-sm text-gray-500">
					See all validators and assign each one to a farm. A farm can have multiple validators.
				</p>
			</div>
			<a
				href="/admin/accounts"
				class="text-xs font-semibold text-red-700 hover:text-red-600 hover:underline"
			>
				Manage validator accounts →
			</a>
		</div>

		<!-- STATS -->
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			<div class="rounded-xl border bg-white p-4">
				<div class="flex items-center justify-between">
					<p class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Validators</p>
					<ShieldCheckIcon class="h-4 w-4 text-red-700" />
				</div>
				<p class="mt-2 text-2xl font-bold text-gray-900">{stats.totalValidators}</p>
			</div>
			<div class="rounded-xl border bg-white p-4">
				<div class="flex items-center justify-between">
					<p class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Farms</p>
					<MapPinIcon class="h-4 w-4 text-red-700" />
				</div>
				<p class="mt-2 text-2xl font-bold text-gray-900">{stats.totalFarms}</p>
			</div>
			<div class="rounded-xl border bg-white p-4">
				<div class="flex items-center justify-between">
					<p class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Assigned</p>
					<Link2Icon class="h-4 w-4 text-red-700" />
				</div>
				<p class="mt-2 text-2xl font-bold text-gray-900">{stats.assignedCount}</p>
			</div>
			<div class="rounded-xl border bg-white p-4">
				<div class="flex items-center justify-between">
					<p class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Uncovered farms</p>
					<AlertTriangleIcon class="h-4 w-4 text-amber-600" />
				</div>
				<p class="mt-2 text-2xl font-bold text-gray-900">{stats.uncoveredFarms}</p>
			</div>
		</div>

		<!-- CONTENT CARD -->
		<div class="overflow-hidden rounded-xl border bg-white">
			<div class="  p-4">
				<div class="flex flex-wrap items-center gap-2">
					<div class="relative min-w-[220px] flex-1 sm:max-w-xs">
						<SearchIcon
							class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
						/>
						<Input
							bind:value={search}
							placeholder="Search validator name or email…"
							class="h-10 rounded-lg  pl-9"
							aria-label="Search validators"
						/>
					</div>
					{#if search.trim() !== ''}
						<Button
							variant="ghost"
							class="h-10 text-gray-600 hover:text-red-700"
							onclick={() => (search = '')}
						>
							<XIcon class="mr-1 h-4 w-4" /> Clear
						</Button>
					{/if}
				</div>
			</div>

			{#if filtered.length === 0}
				<div class="flex flex-col items-center py-16 text-center">
					<div
						class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600"
					>
						<InboxIcon class="h-6 w-6" />
					</div>
					{#if search.trim() !== ''}
						<p class="font-semibold text-gray-900">No matching validators</p>
						<p class="mt-1 text-sm text-gray-500">Try a different name or email.</p>
					{:else}
						<p class="font-semibold text-gray-900">No validators yet</p>
						<p class="mt-1 text-sm text-gray-500">
							Create an account with the "Validator" role in Accounts to see it here.
						</p>
						<a
							href="/admin/accounts"
							class="mt-4 inline-flex items-center rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
						>
							Go to Accounts
						</a>
					{/if}
				</div>
			{:else}
				<Table.Root>
					<Table.Header>
						<Table.Row class="bg-stone-50">
							<Table.Head class="text-xs font-semibold tracking-wide text-gray-500 uppercase">
								Validator
							</Table.Head>
							<Table.Head class="text-xs font-semibold tracking-wide text-gray-500 uppercase">
								Email
							</Table.Head>
							<Table.Head class="text-xs font-semibold tracking-wide text-gray-500 uppercase">
								Assigned farm
							</Table.Head>
							<Table.Head
								class="text-right text-xs font-semibold tracking-wide text-gray-500 uppercase"
							>
								Actions
							</Table.Head>
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{#each filtered as v (v.id)}
							<Table.Row class="hover:bg-stone-50">
								<Table.Cell>
									<div class="flex items-center gap-3">
										<div
											class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-700/10 text-sm font-bold text-red-700"
										>
											{v.name.trim().charAt(0).toUpperCase() || '?'}
										</div>
										<div class="min-w-0">
											<p class="truncate text-sm font-semibold text-gray-900">{v.name}</p>
											<p class="truncate text-xs text-gray-500 capitalize">{v.role}</p>
										</div>
									</div>
								</Table.Cell>
								<Table.Cell class="text-sm text-gray-700">{v.email}</Table.Cell>
								<Table.Cell>
									{#if v.farm}
										<div class="flex flex-wrap items-center gap-1.5">
											<span
												class="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-gray-700"
											>
												{v.farm.farmName}
											</span>
											<span class="text-xs text-gray-400">{v.farm.farmCode}</span>
										</div>
									{:else}
										<span
											class="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700"
										>
											Unassigned
										</span>
									{/if}
								</Table.Cell>
								<Table.Cell class="text-right">
									<Button
										variant="outline"
										class="h-8 rounded-md  text-xs"
										onclick={() => openAssign(v)}
									>
										{v.farm ? 'Change farm' : 'Assign farm'}
									</Button>
								</Table.Cell>
							</Table.Row>
						{/each}
					</Table.Body>
				</Table.Root>
			{/if}
		</div>
	</div>
</div>

<AssignFarmsDialog
	bind:open={assignOpen}
	validator={selectedValidator}
	farms={farmsState}
	onsave={handleSave}
/>
