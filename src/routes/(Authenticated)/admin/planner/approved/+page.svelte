<script lang="ts">
	import ApprovedOrdersList from '#lib/components/feed-planner/ApprovedOrdersList.svelte';
	import ApprovedOrderSummaryCard from '#lib/components/feed-planner/ApprovedOrderSummaryCard.svelte';
	import type { PageData, ActionData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<div class="h-full w-full overflow-y-auto rounded-tl-4xl bg-stone-50 p-6 sm:p-8">
	<div class="mx-auto max-w-[1600px] space-y-5">
		<header class="flex flex-wrap items-center justify-between gap-3">
			<div>
				<h1 class="text-lg font-semibold tracking-tight text-stone-900">Approved orders</h1>
				<p class="text-xs text-muted-foreground">
					Track approved feed deliveries, mark sacks received, or cancel open dispatches.
				</p>
			</div>
		</header>

		<div class="items-start gap-6 xl:grid-cols-12">
			<main class="xl:col-span-9">
				<ApprovedOrdersList plans={data.tracked} />
			</main>

			<div class="hidden xl:sticky xl:top-0 xl:col-span-3">
				<ApprovedOrderSummaryCard plans={data.plans} message={form?.message} />
			</div>
		</div>
	</div>
</div>
