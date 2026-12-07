import { MedicationReportService } from '#lib/server/services/medication-report.service.ts';

export const load = async ({ url }) => {
	const p = url.searchParams;
	return {
		reports: await MedicationReportService.list({ limit: 5000, includeVoid: true })
	};
};
