<!-- Place at: src/lib/components/admin/farm-feed/FarmFeedStatusBadge.svelte -->
<script lang="ts">
	import type { FarmFeedOverview } from '#lib/types/farm-feeds.ts';
	import { farmStatus, statusMeta } from './farm-feeds-util.ts';

	let { farm }: { farm: FarmFeedOverview } = $props();

	const meta = $derived(statusMeta[farmStatus(farm)]);
</script>

<span
	class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset {meta.badge}"
>
	<span class="h-1.5 w-1.5 rounded-full {meta.dot}"></span>
	{meta.label}
</span>
