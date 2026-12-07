import type { ParticularCategory } from '#lib/types/particulars.ts';

export type AmountInput = {
	particularCategory: ParticularCategory;
	qty: number;
	resolvedQty?: number;
	price: number;
	adjustmentDays?: number | null;
	particularName: string;
	formulaParams?: Record<string, string>;
};

type AmountCalculator = (item: AmountInput) => number;

const qtyOf = (i: AmountInput) => i.resolvedQty ?? i.qty;
const basicAmount = (i: AmountInput) => qtyOf(i) * i.price;

export const amountCalculators: Record<ParticularCategory, AmountCalculator> = {
	DOC: basicAmount,
	FEEDS: basicAmount,
	'MED&VAC': basicAmount,
	OTHERS: basicAmount,

	ADVANCES: (i) => {
		const raw = i.formulaParams?.['cycle'];
		const cycle = raw ? Number(raw) : NaN;
		const hasCycle = Number.isFinite(cycle);
		const name = i.particularName.trim().toLowerCase();
		const qty = qtyOf(i);

		switch (name) {
			case 'farm overtime brooding':
				// qty * price * 4 * cycle
				return hasCycle ? qty * i.price * 4 * cycle : qty * i.price * 4;
			case 'farm overtime':
				return 4 * 21 * i.price * qty;
			case 'farm overtime harvest':
				return qty * 7 * i.price * 4;
			case 'farm salaries brooding':
				return hasCycle ? qty * i.price * cycle : qty * i.price * 14;
			default:
				return hasCycle ? qty * i.price * cycle : basicAmount(i);
		}
	}
};

export function computeAmount(item: AmountInput): number {
	return amountCalculators[item.particularCategory](item);
}
