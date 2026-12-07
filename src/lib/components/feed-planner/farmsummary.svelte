<script lang="ts">
	import { fmt } from './format.ts';
	import { getPlanner } from './planner.svelte.ts';

	const planner = getPlanner();
	let open = $state<string | null>(null);

	$effect(() => {
		console.log('planner.farmSummary', planner.farmSummary);
	});
</script>

<section aria-label="Farm summary">
	<div class="overflow-x-auto rounded-lg border bg-white">
		<table class="w-full text-xs">
			<thead class="border-b bg-stone-50/70 text-left text-[11px] text-muted-foreground">
				<tr>
					<th class="px-3 py-1.5 font-medium">Farm</th>
					<th class="px-2.5 py-1.5 text-right font-medium">Needs</th>
					<th class="px-2.5 py-1.5 text-right font-medium">In delivery</th>
					<th class="px-2.5 py-1.5 text-right font-medium">Not covered</th>
					<th class="px-3 py-1.5 font-medium">Feeds</th>
				</tr>
			</thead>
			<tbody>
				{#each planner.farmSummary as f (f.farmName)}
					<tr class="border-b last:border-0">
						<td class="px-3 py-1.5">
							<button
								type="button"
								class="flex items-center gap-1.5 font-medium hover:text-red-600"
								onclick={() => (open = open === f.farmName ? null : f.farmName)}
								aria-expanded={open === f.farmName}
							>
								<span class="w-3 text-center text-muted-foreground">
									{open === f.farmName ? '−' : '+'}
								</span>
								<span class="truncate">{f.farmName}</span>
							</button>
						</td>
						<td class="px-2.5 py-1.5 text-right tabular-nums">{f.need}</td>
						<td class="px-2.5 py-1.5 text-right font-semibold tabular-nums">{f.ordered}</td>
						<td
							class="px-2.5 py-1.5 text-right tabular-nums {f.short > 0
								? 'text-red-600'
								: 'text-muted-foreground'}"
						>
							{f.short}
						</td>
						<td class="px-3 py-1.5 text-[11px] text-muted-foreground">
							{Object.entries(f.byFeed)
								.map(([type, v]) => `${type} ${v.ordered}/${v.need}`)
								.join(', ')}
						</td>
					</tr>

					{#if open === f.farmName}
						<tr class="border-b bg-muted/30">
							<td colspan="5" class="px-3 py-2">
								<table class="w-full text-[11px]">
									<thead class="text-left text-muted-foreground">
										<tr>
											<th class="py-0.5 pr-2.5 font-medium">Due</th>
											<th class="py-0.5 pr-2.5 font-medium">Feed & batch</th>
											<th class="py-0.5 pr-2.5 text-right font-medium">Needs</th>
											<th class="py-0.5 pr-2.5 text-right font-medium">In delivery</th>
											<th class="py-0.5 font-medium"></th>
										</tr>
									</thead>
									<tbody>
										{#each f.lines as l (l.rowId)}
											<tr class="border-t">
												<td class="py-1 pr-2.5 tabular-nums">{fmt(l.dueDate)}</td>
												<td class="py-1 pr-2.5">
													<span class="font-medium">{l.feedType}</span>
													<span class="text-muted-foreground">
														{l.batchNumber} ({l.feedName})
													</span>
												</td>
												<td class="py-1 pr-2.5 text-right tabular-nums">{l.need}</td>
												<td class="py-1 pr-2.5 text-right font-medium tabular-nums">{l.ordered}</td>
												<td class="py-1 text-[11px]">
													{#if l.priorityRank}
														<span class="font-medium text-red-600">Priority #{l.priorityRank}</span>
													{:else if l.overdue}
														<span class="font-medium text-red-600">Overdue</span>
													{/if}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</td>
						</tr>
					{/if}
				{/each}
			</tbody>
		</table>
	</div>
</section>
