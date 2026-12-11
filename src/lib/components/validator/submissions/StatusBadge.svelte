<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	let { status }: { status: string } = $props();
</script>

<Badge
	variant="secondary"
	class="shrink-0 rounded-full border-transparent {status === 'submitted'
		? 'bg-emerald-100 text-emerald-800'
		: 'bg-amber-100 text-amber-800'}"
>
	{status === 'submitted' ? 'Submitted' : 'Draft'}
</Badge>
