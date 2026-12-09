<script lang="ts">
	import MemoryEditor from './memory-editor.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>{data.memory.name} | Memories</title></svelte:head>

<MemoryEditor {data} />
