export type FarmMovementType = 'delivery' | 'consumption' | 'adjustment' | 'return';
export type FarmStockStatus = 'ok' | 'low' | 'out';

export const farmMovementTypeLabels: Record<FarmMovementType, string> = {
	delivery: 'Delivery',
	consumption: 'Consumption',
	adjustment: 'Adjustment',
	return: 'Return'
};

export const farmMovementDirection: Record<FarmMovementType, 'in' | 'out'> = {
	delivery: 'in',
	consumption: 'out',
	adjustment: 'in', // direction is set per-record for adjustments
	return: 'out'
};

export type FarmInventoryRow = {
	farmStockId: string;
	farmId: string;
	farmName: string;
	farmCode: string;
	feedProductId: string;
	productName: string;
	sku: string;
	feedType: string;
	stage: string;
	supplierId: string;
	supplierName: string;
	onHand: number;
	minStock: number;
	status: FarmStockStatus;
	lastMovementAt: string | null;
};

export type FarmMovementRow = {
	id: string;
	farmId: string;
	farmName: string;
	farmCode: string;
	movementType: FarmMovementType;
	direction: 'in' | 'out';
	feedProductId: string;
	productName: string;
	sku: string;
	chickBatchId: string | null;
	batchNumber: string | null;
	qty: number;
	truckPlate: string;
	status: string;
	remarks: string;
	createdAt: string;
};
