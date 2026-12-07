<script lang="ts">
	import Calculator from '@lucide/svelte/icons/calculator';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { fmtPct, fmt2, type ComputationBasis } from '#lib/utils/computation-basis.ts';
	import { toolbar, tableRoot, tableWrap, th, thFirst, tdBase, tdFirst } from './styles.ts';

	let { basis, type }: { basis: ComputationBasis; type: string } = $props();
</script>

<div class="mb-4 w-full overflow-hidden rounded-lg border border-red-100 bg-white shadow-sm">
	<div class={toolbar}>
		<Calculator class="size-4 text-red-700" />
		<h2 class="text-sm font-bold tracking-wide text-gray-900 uppercase">Computation Basis</h2>
		<Badge variant="secondary" class="bg-amber-100 text-amber-800 hover:bg-amber-100">
			{type?.toUpperCase()}
		</Badge>
	</div>

	<div class={tableWrap}>
		<Table.Root class={tableRoot}>
			<Table.Header>
				<Table.Row class="border-0 hover:bg-transparent">
					<Table.Head class="{thFirst} min-w-36 text-left">BASIS</Table.Head>
					<Table.Head class="{th} text-right">CHICKS</Table.Head>
					<Table.Head class="{th} text-left">USED FOR</Table.Head>
				</Table.Row>
			</Table.Header>

			<Table.Body>
				<Table.Row class="border-0 hover:bg-amber-50/40">
					<Table.Cell class={tdFirst}>VOLUME</Table.Cell>
					<Table.Cell class="{tdBase} text-right font-mono tabular-nums"
						>{fmt2(basis.volume)}</Table.Cell
					>
					<Table.Cell class={tdBase}>Booster / others</Table.Cell>
				</Table.Row>

				<Table.Row class="border-0 hover:bg-amber-50/40">
					<Table.Cell class={tdFirst}>{fmtPct(basis.halfRate)} MTY</Table.Cell>
					<Table.Cell class="{tdBase} text-right font-mono tabular-nums"
						>{fmt2(basis.halfMortality)}</Table.Cell
					>
					<Table.Cell class={tdBase}></Table.Cell>
				</Table.Row>

				<Table.Row class="border-0 hover:bg-amber-50/40">
					<Table.Cell class={tdFirst}>LESS {fmtPct(basis.halfRate)}</Table.Cell>
					<Table.Cell class="{tdBase} text-right font-mono tabular-nums"
						>{fmt2(basis.midVolume)}</Table.Cell
					>
					<Table.Cell class={tdBase}>Starter / advances</Table.Cell>
				</Table.Row>

				<Table.Row class="border-0 hover:bg-amber-50/40">
					<Table.Cell class={tdFirst}>{fmtPct(basis.mortalityRate)} MTY</Table.Cell>
					<Table.Cell class="{tdBase} text-right font-mono tabular-nums"
						>{fmt2(basis.fullMortality)}</Table.Cell
					>
					<Table.Cell class={tdBase}></Table.Cell>
				</Table.Row>

				<Table.Row class="border-0 bg-stone-100 hover:bg-stone-100">
					<Table.Cell class="{tdFirst} font-semibold">NET VOLUME</Table.Cell>
					<Table.Cell class="{tdBase} text-right font-mono font-semibold tabular-nums"
						>{fmt2(basis.netVolume)}</Table.Cell
					>
					<Table.Cell class="{tdBase} font-semibold">Grower</Table.Cell>
				</Table.Row>
			</Table.Body>
		</Table.Root>
	</div>
</div>
