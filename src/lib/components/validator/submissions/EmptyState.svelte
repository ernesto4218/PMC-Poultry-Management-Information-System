<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	let { q }: { q: string } = $props();
</script>

<Card.Root class="motion-preset-slide-up rounded-lg text-center">
	<Card.Header>
		<Card.Title>{q ? 'No matches' : 'No submissions yet'}</Card.Title>
		<Card.Description>
			{q
				? 'Try a different farm, name or address.'
				: 'Scanned checklists will show up here once they are extracted.'}
		</Card.Description>
	</Card.Header>
</Card.Root>
