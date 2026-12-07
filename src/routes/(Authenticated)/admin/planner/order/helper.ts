export interface FeedRow {
	qty: string | number | null | undefined;
	price?: string | number | null;
	amount: string | number | null | undefined;
	name?: string | null;
	category?: string | null;
}

export interface PulloutReportDoc {
	id?: string | null;
	documentId?: string | null;
	farmId?: string | null;
	farmCode?: string | null;
	farmName?: string | null;
	batchNumber?: string | null;
	snapshot?: {
		farm?: {
			id?: string | null;
			code?: string | null;
			name?: string | null;
		} | null;
		rows?: FeedRow[] | null;
	} | null;
}

export interface StageTotals {
	qty: number;
	amount: number;
}

export interface FarmFeedRequirement {
	farmKey: string;
	farmId: string;
	farmCode: string;
	farmName: string;
	booster: StageTotals;
	starter: StageTotals;
	grower: StageTotals;
	otherFeeds: StageTotals;
	total: StageTotals;
	batches: string[];
}

type FeedStage = 'booster' | 'starter' | 'grower' | 'otherFeeds';

function parseNum(value: string | number | null | undefined): number {
	if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
	if (!value) return 0;
	const parsed = Number(String(value).replace(/,/g, '').trim());
	return Number.isFinite(parsed) ? parsed : 0;
}

function classifyFeedStage(name: string): FeedStage {
	const normalized = name.trim().toLowerCase();
	if (normalized.startsWith('booster') || normalized.includes('booster')) {
		return 'booster';
	}
	if (normalized.startsWith('starter') || normalized.includes('starter')) {
		return 'starter';
	}
	if (normalized.startsWith('grower') || normalized.includes('grower')) {
		return 'grower';
	}
	return 'otherFeeds';
}

function emptyStage(): StageTotals {
	return { qty: 0, amount: 0 };
}

/**
 * Aggregates booster, starter, and grower feed requirements by farm
 * across all pull-out report documents.
 */
export function groupFeedRequirementsByFarm(reports: PulloutReportDoc[]): FarmFeedRequirement[] {
	const farmsMap = new Map<string, FarmFeedRequirement>();

	for (const doc of reports) {
		const farmId = doc.farmId ?? doc.snapshot?.farm?.id ?? '';
		const farmCode = doc.farmCode ?? doc.snapshot?.farm?.code ?? 'UNKNOWN';
		const farmName = doc.farmName ?? doc.snapshot?.farm?.name ?? farmCode;
		const farmKey = farmId || `${farmCode}::${farmName}`;

		if (!farmsMap.has(farmKey)) {
			farmsMap.set(farmKey, {
				farmKey,
				farmId,
				farmCode,
				farmName,
				booster: emptyStage(),
				starter: emptyStage(),
				grower: emptyStage(),
				otherFeeds: emptyStage(),
				total: emptyStage(),
				batches: []
			});
		}

		const farmEntry = farmsMap.get(farmKey)!;
		if (doc.batchNumber && !farmEntry.batches.includes(doc.batchNumber)) {
			farmEntry.batches.push(doc.batchNumber);
		}

		const rows = doc.snapshot?.rows ?? [];
		for (const row of rows) {
			if ((row.category ?? '').toUpperCase() !== 'FEEDS') continue;

			const qty = parseNum(row.qty);
			const amount = parseNum(row.amount);
			const stage = classifyFeedStage(row.name ?? '');

			farmEntry[stage].qty += qty;
			farmEntry[stage].amount += amount;
			farmEntry.total.qty += qty;
			farmEntry.total.amount += amount;
		}
	}

	return Array.from(farmsMap.values()).sort((a, b) => a.farmName.localeCompare(b.farmName));
}
