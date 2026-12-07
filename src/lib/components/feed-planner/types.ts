export type Truck = {
	trucker: any;
	id: string;
	capacity: number;
};

export type DemandRow = {
	id: string;
	feedType: string;
	feedName: string;
	farmName: string;
	batchNumber: string;
	dueDate: string; // YYYY-MM-DD
	remaining: number;
};

/** A demand row after warehouse stock has been deducted. */
export type NetRow = DemandRow & { net: number; gross: number };

export type FeedGroup = {
	type: string;
	warehouse: number;
	netRows: NetRow[];
	remaining: number;
	totalNet: number;
};

/** Sacks the supplier has per feed. null = unknown (no limit). */
export type SupplierStock = Record<string, number | null>;

export type FeedSummary = {
	type: string;
	qty: number;
	short: number;
	early: number;
	extra: number;
	overdueSacks: number;
	oldestOverdue: string | null;
	covered: boolean;
};

export type Warning = { bad: boolean; text: string };
export type StatusTag = { text: string; bad: boolean };
export type FitTruck = { truck: Truck; fills: boolean };

export type ForecastWindow = {
	key: string;
	label: string;
	target: string;
	demandTotal: number;
	newOrderTotal: number;
	newOrderPerFeed: Record<string, number>;
	trucksNeeded: number;
};

export type Forecast = {
	coveredThrough: { latest: string | null; partial: string | null };
	windows: ForecastWindow[];
};

/** Shape of the page's load() data that the planner needs. */
export type PlannerData = {
	draft: any;
	drivers: { id: string; name: string }[];
	today: string;
	trucks: Truck[];
	rows: DemandRow[];
	feedOrder: string[];
	warehouseByFeed: Record<string, number>;
	forecast: Forecast;
	suppliers: { id: string; name: string; code: string }[];
};

export type FarmOption = { name: string; net: number; oldestDue: string };
export type Bypassed = { sacks: number; farms: string[] };

export type FarmLine = {
	rowId: string;
	feedType: string;
	feedName: string;
	batchNumber: string;
	dueDate: string;
	need: number; // net need after warehouse stock
	ordered: number; // sacks in this delivery
	overdue: boolean;
	priorityRank: number | null; // 1-based, null if not prioritized
};

export type FarmSummary = {
	farmName: string;
	need: number;
	ordered: number;
	short: number; // need - ordered
	oldestDue: string;
	byFeed: Record<string, { need: number; ordered: number }>;
	lines: FarmLine[];
};
