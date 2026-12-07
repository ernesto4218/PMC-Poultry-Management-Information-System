// Place at: src/lib/types/farm-feed.ts
// Shared by the service (server) and the page components (client).

export type FarmProductStock = {
	feedProductId: string | null;
	productName: string;
	deliveredBags: number;
	inTransitBags: number;
	returnedBags: number;
	netAtFarm: number;
};

export type FarmFeedOverview = {
	farmId: string;
	farmCode: string;
	farmName: string;
	farmType: string;
	products: FarmProductStock[];
	deliveredBags: number;
	inTransitBags: number;
	returnedBags: number;
	netAtFarm: number;
	scheduledBags: number;
	toDeliverBags: number;
};

/** Plain-language state of a farm, worked out from its numbers. */
export type FarmStatus = 'needs-feed' | 'on-the-way' | 'supplied' | 'no-activity';

export type StatusFilter = 'all' | FarmStatus;
export type SortKey = 'name' | 'status' | 'net' | 'transit' | 'todeliver';
export type SortDir = 'asc' | 'desc';
export type PeriodId = 'all' | 'this-month' | 'last-30' | 'custom';
