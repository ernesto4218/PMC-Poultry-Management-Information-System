import { ChickBatchService } from '#lib/server/services/chick-batches.services.ts';
import { FarmService } from '#lib/server/services/farm.services.ts';
import { FeedStockService } from '#lib/server/services/feed-stock.services.ts';
import { FarmStockService } from '#lib/server/services/farm-stock.services.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	try {
		const [inventory, movements, products, suppliers, farms, chickBatches] = await Promise.all([
			FarmStockService.getInventory(),
			FarmStockService.getMovements(),
			FeedStockService.getProductsLookup(),
			FeedStockService.getSuppliersLookup(),
			FarmService.getAllFarms(),
			ChickBatchService.getAllBatches()
		]);

		return { inventory, movements, products, suppliers, farms, chickBatches };
	} catch (err) {
		console.error('Failed to load farm warehouse data:', err);
		return {
			inventory: [],
			movements: [],
			products: [],
			suppliers: [],
			farms: [],
			chickBatches: []
		};
	}
};
