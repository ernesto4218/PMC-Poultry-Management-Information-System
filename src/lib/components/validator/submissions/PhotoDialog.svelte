<script lang="ts">
	import { buttonVariants } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';

	let { photoId }: { photoId: string } = $props();
</script>

<Dialog.Root>
	<Dialog.Trigger
		class="{buttonVariants({
			variant: 'outline',
			size: 'sm'
		})} h-10 w-full rounded-full border-red-200 text-red-700 hover:bg-red-50"
	>
		<svg
			class="size-4"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<rect x="3" y="3" width="18" height="18" rx="2" />
			<circle cx="9" cy="9" r="2" />
			<path d="M21 15l-5-5L5 21" />
		</svg>
		View scanned photo
	</Dialog.Trigger>
	<Dialog.Content class="max-w-3xl">
		<Dialog.Header>
			<Dialog.Title>Scanned checklist</Dialog.Title>
			<Dialog.Description class="sr-only">The original scan for this submission</Dialog.Description>
		</Dialog.Header>
		<img
			src="/api/photos/{photoId}/file"
			alt="Scanned checklist"
			loading="lazy"
			class="max-h-[75vh] w-full rounded-lg border object-contain"
		/>
	</Dialog.Content>
</Dialog.Root>
