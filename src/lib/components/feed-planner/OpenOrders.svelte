<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';

	type Plan = {
		id: string;
		planNumber: string;
		status: 'draft' | 'approved';
		truck: string;
		deliveryDate: string;
		totalQty: number;
		farms: { farmName: string; qty: number }[];
	};

	let { plans }: { plans: Plan[] } = $props();

	const total = $derived(plans.reduce((s, p) => s + p.totalQty, 0));
</script>

{#if plans.length}
	<section class="rounded-lg border bg-white px-3.5 py-2.5" aria-label="Open orders">
		<div class="mb-2 flex items-center justify-between">
			<h2 class="text-xs font-semibold">Open orders ({plans.length})</h2>
			<span class="text-xs font-medium text-muted-foreground tabular-nums">
				{total} sacks
			</span>
		</div>

		<div class="divide-y">
			{#each plans as p (p.id)}
				<div class="flex flex-col gap-1.5 py-2 first:pt-0 last:pb-0">
					<div class="flex items-center justify-between gap-2">
						<div class="flex min-w-0 items-center gap-1.5">
							<span class="truncate text-xs font-medium">{p.planNumber}</span>
							<span
								class="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] leading-none font-medium {p.status ===
								'approved'
									? 'bg-emerald-100 text-emerald-700'
									: 'bg-stone-100 text-stone-600'}"
							>
								{p.status}
							</span>
						</div>
						<span class="shrink-0 text-xs font-medium tabular-nums">
							{p.totalQty} sacks
						</span>
					</div>

					<div class="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
						<span class="truncate"
							>{p.truck} · <span class="tabular-nums">{p.deliveryDate}</span></span
						>
						<span
							class="max-w-44 truncate"
							title={p.farms.map((f) => `${f.farmName} (${f.qty})`).join(', ')}
						>
							{p.farms.map((f) => `${f.farmName} (${f.qty})`).join(', ')}
						</span>
					</div>

					<div class="flex items-center justify-end gap-1 pt-0.5">
						{#if p.status === 'draft'}
							<Button href="?plan={p.id}" size="sm" variant="ghost" class="h-6 px-2 text-[11px]">
								Edit
							</Button>
						{:else}
							<form method="POST" action="?/receive" use:enhance>
								<input type="hidden" name="planId" value={p.id} />
								<Button
									type="submit"
									size="sm"
									variant="ghost"
									class="h-6 px-2 text-[11px] text-emerald-700"
								>
									Received
								</Button>
							</form>
						{/if}
						<form method="POST" action="?/cancel" use:enhance>
							<input type="hidden" name="planId" value={p.id} />
							<Button
								type="submit"
								size="sm"
								variant="ghost"
								class="h-6 px-2 text-[11px] text-red-600 hover:bg-red-50 hover:text-red-700"
							>
								Cancel
							</Button>
						</form>
					</div>
				</div>
			{/each}
		</div>
	</section>
{/if}
