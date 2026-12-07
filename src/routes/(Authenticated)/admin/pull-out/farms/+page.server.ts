import { getFarmFeedOverview, type DeliveryFilter } from '#lib/server/services/dispatch.service.ts';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const load = async ({ url }) => {
	const from = url.searchParams.get('from');
	const to = url.searchParams.get('to');

	const filter: DeliveryFilter = {
		fromDate: from && DATE_RE.test(from) ? from : undefined,
		toDate: to && DATE_RE.test(to) ? to : undefined
	};

	const farms = await getFarmFeedOverview(filter);
	console.log(farms);

	// Return only what the page needs (the date inputs read fromDate / toDate).
	return { farms, filter: { fromDate: filter.fromDate, toDate: filter.toDate } };
};

export const actions = {};
