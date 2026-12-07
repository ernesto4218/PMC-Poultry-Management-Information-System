export type BudgetPlacementStatus = 'pending' | 'approved' | 'void';

export type BudgetPlacementStatusInfo = {
	status: BudgetPlacementStatus;
	documentId: string;
	approvedAt: string | null;
	approvedBy: string | null;
};

export type BudgetPlacementSnapshot = {
	schemaVersion: 1;
	approvedAt: string;

	batchId: string;
	farmId: string;
	memoryId: string | null;
	memoryCacheKey: string | null;

	batch: {
		id: string;
		batchNumber: string;
		dateSet: string;
		volume: number;
		farmId: string;
		[key: string]: unknown;
	};
	farm: {
		id: string;
		name: string;
		code: string;
		type: string;
		address: string;
		[key: string]: unknown;
	};

	farmGroup: string | null;
	volume: number;
	dateSet: string;

	memory: unknown | null;
	particulars: unknown | null;
	feeds: unknown | null;

	vitamins: Array<{
		id: string;
		name: string;
		kls?: number;
		price?: number;
		amount: number;
		[key: string]: unknown;
	}>;
	vitaminsCategory: string | null;

	medication: {
		schedule: unknown | null;
		qty: Record<string, string>;
		price: Record<string, string>;
		columns: unknown[];
	};

	totals: {
		grand: number;
		perBirdGrand: number;
		byCategory: Record<string, number>;
	};
};

export type BudgetPlacementListRow = {
	id: string;
	documentId: string;
	farmId: string | null;
	chickBatchId: string;
	farmCode: string;
	farmName: string;
	batchNumber: string;
	dateSet: string;
	volume: number;
	grandTotal: number;
	perBird: number;
	status: 'pending' | 'approved' | 'void';
	approvedAt: string | null;
	approvedBy: string | null;
	voidedAt: string | null;
	voidReason: string | null;
	createdAt: string;
};

/**
 * Field-naming assert. Unlike a boolean guard, this tells you exactly
 * which field was wrong when the payload is rejected.
 */
export function assertBudgetPlacementSnapshot(v: unknown): asserts v is BudgetPlacementSnapshot {
	const fail = (field: string) => {
		throw new Error(`Malformed snapshot: "${field}" missing or wrong type`);
	};

	if (!v || typeof v !== 'object') fail('root');
	const o = v as Record<string, any>;

	if (typeof o.approvedAt !== 'string') fail('approvedAt');
	if (typeof o.batchId !== 'string') fail('batchId');
	if (typeof o.farmId !== 'string') fail('farmId');
	if (typeof o.volume !== 'number') fail('volume');
	if (typeof o.dateSet !== 'string') fail('dateSet');
	if (!Array.isArray(o.vitamins)) fail('vitamins');
	if (!o.medication || typeof o.medication !== 'object') fail('medication');
	if (!o.totals || typeof o.totals !== 'object') fail('totals');
	if (typeof o.totals.grand !== 'number') fail('totals.grand');
	if (typeof o.totals.perBirdGrand !== 'number') fail('totals.perBirdGrand');
	if (!o.totals.byCategory || typeof o.totals.byCategory !== 'object') {
		fail('totals.byCategory');
	}
}
