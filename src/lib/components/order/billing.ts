export type BillingFields = {
	dateArrival: string;
	supplierDr: string;
	dateDrRecv: string;
	dateFrwrdAcctg: string;
	saleInv: string;
	amount: number | null;
	dueDate: string;
};

export type BillingPayload = {
	dateArrival: string | null;
	supplierDr: string | null;
	dateDrRecv: string | null;
	dateFrwrdAcctg: string | null;
	saleInv: string | null;
	amount: number | null;
	dueDate: string | null;
};

export function blankBilling(): BillingFields {
	return {
		dateArrival: '',
		supplierDr: '',
		dateDrRecv: '',
		dateFrwrdAcctg: '',
		saleInv: '',
		amount: null,
		dueDate: ''
	};
}

export function normalizeBilling(b?: Partial<BillingFields> | null): BillingPayload {
	const rawAmount = b?.amount;
	const parsedAmount =
		rawAmount != null && String(rawAmount).trim() !== '' && Number.isFinite(Number(rawAmount))
			? Number(rawAmount)
			: null;

	return {
		dateArrival: b?.dateArrival || null,
		supplierDr: b?.supplierDr?.trim() || null,
		dateDrRecv: b?.dateDrRecv || null,
		dateFrwrdAcctg: b?.dateFrwrdAcctg || null,
		saleInv: b?.saleInv?.trim() || null,
		amount: parsedAmount,
		dueDate: b?.dueDate || null
	};
}
