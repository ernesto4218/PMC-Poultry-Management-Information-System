// src/lib/types/checklist.ts
export interface ChecklistRow {
	metric: string;
	pass: string | null;
	actual_remarks: string | null;
}

export interface SegregationRow {
	size: string;
	weight: string | null;
	heads: string | null;
	perc_percent: string | null;
	sampling: string | null;
}

export interface BuildingConcernRow {
	area_of_concern: string;
	concern_and_urgency: string | null;
	action: string | null;
}

export interface ChecklistData {
	title: string;
	header: {
		farm: string | null;
		chick_in_date: string | null;
		checklist_day: string | null;
		validated_by: string | null;
		date_of_visit: string | null;
	};
	equipment: ChecklistRow[];
	environment: ChecklistRow[];
	chicken_health: ChecklistRow[];
	segregation: SegregationRow[];
	surroundings: ChecklistRow[];
	farm_cleanliness: ChecklistRow[];
	building_concerns: {
		left_column: BuildingConcernRow[];
		right_column: BuildingConcernRow[];
	};
	others: string | null;
	actions: string | null;
}

export type ChecklistExtractionStatus = 'success' | 'partial_success' | 'error';

export interface ChecklistExtractionResult {
	status: ChecklistExtractionStatus;
	data: ChecklistData | null;
	errors: { field: string; issue: string }[];
}
