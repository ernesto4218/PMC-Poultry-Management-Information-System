import { computeAmount } from '#lib/utils/particular-amount.ts';
import { PARTICULAR_CATEGORIES } from '#lib/types/particulars.ts';
import { getComputationBasis } from '#lib/utils/computation-basis.ts';
import { getComputationSummary } from './computation-summary';

const isBreakpoint = (item: any) =>
	(item.particularName ?? item.particular?.name ?? item.name ?? '').trim().toLowerCase() ===
	'brooding break point';

const emptyTotals = () =>
	Object.fromEntries(PARTICULAR_CATEGORIES.map((c) => [c, 0])) as Record<string, number>;

const sumByCategory = (items: any[]) => {
	const totals = emptyTotals();
	for (const i of items) {
		const c = i.particularCategory;
		if (Object.hasOwn(totals, c)) totals[c] += computeAmount(i);
	}
	return totals;
};

const grandOf = (totals: Record<string, number>, hidden: string[]) => {
	const hide = new Set(hidden.map((h) => h.toUpperCase()));
	return PARTICULAR_CATEGORIES.filter((c) => !hide.has(c.toUpperCase())).reduce(
		(s, c) => s + (totals[c] ?? 0),
		0
	);
};

const roundUp2 = (n: number) => Math.ceil(n * 100) / 100;

const perBirdOf = (
	totals: Record<string, number>,
	birdcount: number,
	midVolume: number,
	hidden: string[],
	feedsPerChick: number,
	isBrooding: boolean,
	farmtype: string,
	blockKey: string
) => {
	const hide = new Set(hidden.map((h) => h.toUpperCase()));
	const categories: Record<string, number> = {};

	const summary = getComputationSummary(farmtype, birdcount);
	const netVolume = getComputationBasis(farmtype, birdcount).netVolume;

	for (const c of PARTICULAR_CATEGORIES) {
		const name = c.toUpperCase();
		if (hide.has(name)) continue;

		// Use computed feed total instead of sumByCategory()
		if (name === 'FEEDS') {
			categories[c] = feedsPerChick;
			continue;
		}

		if (name === 'OTHERS') {
			let divisor: number;

			if (isBrooding) {
				// First block (brooding) -> bird count
				// Second block (growing) -> net volume
				divisor = blockKey === 'brooding' ? birdcount : netVolume;
			} else if (farmtype === 'CON') {
				divisor = summary.netVolumeValue;
			} else {
				divisor = birdcount;
			}

			if (blockKey === 'brooding') {
				console.log('divisor brooding ', divisor);
				console.log('Others brooding ', divisor > 0 ? (totals[c] ?? 0) / divisor : 0);
			}

			categories[c] = divisor > 0 ? (totals[c] ?? 0) / divisor : 0;
			continue;
		}

		if (name === 'ADVANCES') {
			let divisor: number;

			if (isBrooding) {
				// First block (brooding) -> bird count
				// Second block (growing) -> net volume
				divisor = midVolume;
			} else {
				divisor = midVolume;
			}

			if (blockKey === 'growing') {
				console.log('divisor growing ', divisor);
				console.log('Advances growing ', divisor > 0 ? (totals[c] ?? 0) / divisor : 0);
			}

			categories[c] = divisor > 0 ? (totals[c] ?? 0) / divisor : 0;
			continue;
		}

		if (name === 'MED&VAC') {
			let divisor: number;
			divisor = birdcount;

			console.log('MED&VAC TOTAL ', totals[c] / divisor);
			categories[c] = divisor > 0 ? (totals[c] ?? 0) / divisor : 0;
			continue;
		}

		const value = birdcount > 0 ? (totals[c] ?? 0) / birdcount : 0;
		categories[c] = value;
	}

	const grand = roundUp2(Object.values(categories).reduce((s, v) => s + v, 0));

	return { categories, grand };
};

const buildBlock = (opts: {
	key: string;
	label: string;
	perBirdLabel: string;
	items: any[];
	hidden: string[];
	acceptsVitamins: boolean;
	birdcount: number;
	midVolume: number;
	feedsPerChick: number;
	isBrooding: boolean;
	farmtype: string;
	feeds: any;
}) => {
	const feedsTrucking = opts.items.find((item) => item.particularName === 'FEEDS TRUCKING');
	const feedsLabor = opts.items.find((item) => item.particularName === 'FEEDS LABOR');

	// Note: this mutates the items passed in
	if (feedsTrucking) {
		feedsTrucking.qty = opts.feeds.totals.qty;
		feedsTrucking.resolvedQty = opts.feeds.totals.qty;
	}

	if (feedsLabor) {
		feedsLabor.qty = opts.feeds.totals.qty;
		feedsLabor.resolvedQty = opts.feeds.totals.qty;
	}

	const totals = sumByCategory(opts.items);

	return {
		key: opts.key,
		label: opts.label,
		perBirdLabel: opts.perBirdLabel,
		items: opts.items,
		hidden: opts.hidden,
		acceptsVitamins: opts.acceptsVitamins,
		totals,
		grand: grandOf(totals, opts.hidden),
		perBird: perBirdOf(
			totals,
			opts.birdcount,
			opts.midVolume,
			opts.hidden,
			opts.feedsPerChick,
			opts.isBrooding,
			opts.farmtype,
			opts.key
		)
	};
};

const groupPerChickValue = (
	group: any,
	volume: number,
	basis: { midVolume: number; netVolume: number }
): number => {
	const s = `${group.key ?? ''} ${group.label ?? ''}`.toLowerCase();

	let divisor = volume;

	if (s.includes('grower')) {
		divisor = basis.netVolume;
	} else if (s.includes('starter')) {
		divisor = basis.midVolume;
	}

	if (!divisor && group.totalBagsPer1000) {
		divisor = (group.totalQty * 1000) / group.totalBagsPer1000;
	}

	return divisor > 0 ? Number(group.totalAmount ?? 0) / divisor : 0;
};

const computeFeedsTotalPerChick = (feeds: any, volume: number, type: string): number => {
	const basis = getComputationBasis(type, volume);

	return (feeds?.groups ?? []).reduce(
		(sum: number, group: any) => sum + groupPerChickValue(group, volume, basis),
		0
	);
};

export function computeParticularsSummary({
	memory,
	volume,
	type,
	feeds
}: {
	memory: any;
	volume: number;
	type: string;
	feeds: any;
}) {
	const isBrooding = memory?.memory?.type === 'brooding';
	const allItems: any[] = memory?.items ?? [];
	const basis = getComputationBasis(type, volume);
	const midVolume = basis.midVolume;
	const totalPerChickValue = computeFeedsTotalPerChick(feeds, volume, type);
	const farmtype = type;
	const summary = getComputationSummary(type, volume);

	if (isBrooding) {
		const idx = allItems.findIndex(isBreakpoint);
		const firstItems = idx === -1 ? allItems : allItems.slice(0, idx);
		const secondItems =
			idx === -1 ? [] : allItems.slice(idx + 1).filter((i: any) => !isBreakpoint(i));

		const blocks = [
			buildBlock({
				key: 'brooding',
				label: 'Brooding Per Bird',
				perBirdLabel: 'Brooding Per Bird',
				items: firstItems,
				hidden: ['DOC', 'FEEDS'],
				acceptsVitamins: false,
				birdcount: volume,
				midVolume,
				feedsPerChick: totalPerChickValue,
				isBrooding,
				farmtype,
				feeds
			}),
			buildBlock({
				key: 'growing',
				label: 'Growing Per Bird',
				perBirdLabel: 'Growing Per Bird',
				items: secondItems,
				hidden: [],
				acceptsVitamins: true,
				birdcount: volume,
				midVolume,
				feedsPerChick: totalPerChickValue,
				isBrooding,
				farmtype,
				feeds
			})
		];

		// Overall Per Bird = Brooding + Growing
		const overallPerBird = roundUp2(blocks.reduce((sum, block) => sum + block.perBird.grand, 0));

		return {
			type: 'brooding' as const,
			midVolume,
			feeds,
			totalPerChickValue,
			overallPerBird,
			blocks,
			summary
		};
	}

	const filteredItems = allItems.filter((i: any) => !isBreakpoint(i));

	const blocks = [
		buildBlock({
			key: 'all',
			label: 'Budget Summary',
			perBirdLabel: 'Total Per Bird',
			items: filteredItems,
			hidden: [],
			acceptsVitamins: true,
			birdcount: volume,
			midVolume,
			feedsPerChick: totalPerChickValue,
			isBrooding,
			farmtype,
			feeds
		})
	];

	return {
		type: 'standard' as const,
		summary,
		midVolume,
		feeds,
		totalPerChickValue,
		overallPerBird: blocks[0].perBird.grand,
		blocks
	};
}
