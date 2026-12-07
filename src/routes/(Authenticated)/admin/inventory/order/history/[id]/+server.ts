import { json } from '@sveltejs/kit';
import { FeedOrderService } from '#lib/server/services/feedOrders.services.ts';

export const GET = async ({ params }) => {
	return json(await FeedOrderService.listHistory(params.id));
};
