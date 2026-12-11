import {
	mysqlTable,
	varchar,
	int,
	double,
	timestamp,
	uniqueIndex,
	index,
	date,
	json,
	decimal,
	tinyint,
	text,
	boolean,
	mysqlEnum
} from 'drizzle-orm/mysql-core';

import type {
	ChickBatchReportFilters,
	ChickBatchReportSnapshotData
} from '#lib/types/chick-batch-reports.ts';
import { PARTICULAR_CATEGORIES } from '#lib/types/particulars.ts';
import type { BudgetReportSnapshot } from '#lib/budget/budget-snapshot.ts';
import { driverStatuses } from '#lib/types/drivers.ts';
import { truckStatuses } from '#lib/types/trucks.ts';
import { user } from './auth.schema';
import type { ChecklistData } from '#lib/types/checklist.ts';
import { relations } from 'drizzle-orm';

export type MedicationReportSnapshot = {
	schemaVersion: 1 | 2;
	farm: { id: string; name: string; code: string; type: string; address: string };
	batch?: { id: string; number: string; dateSet: string } | null;
	volume: number;
	netVolume: number;
	constants: { litersPerGallon: number; vacRatePerLiter: number; netFactor: number };
	medications: Array<{
		id: string;
		name: string;
		value: string | number;
		unit: string;
		ages?: string[];
	}>;
	days: Array<{
		age: string;
		waterOnly: boolean;
		perBird: string;
		gallons: number | null;
		liters: number | null;
		doses: Record<string, number>;
	}>;
	vaccination: Array<{
		age: string;
		gallons: number | null;
		liters: number | null;
		nbl: number | null;
		gumboro: number | null;
		vacSafe: number | null;
	}>;
};

export type BudgetPlacementSnapshot = {
	schemaVersion: 1;
	approvedAt: string;

	// identity
	batchId: string;
	farmId: string;
	memoryId: string | null;
	memoryCacheKey: string | null;

	// raw inputs
	batch: {
		id: string;
		batchNumber: string;
		dateSet: string;
		volume: number;
		farmId: string;
	};
	farm: {
		id: string;
		name: string;
		code: string;
		type: string;
		address: string;
	};
	farmGroup: string | null;
	volume: number;
	dateSet: string;

	// particulars memory (fetched record)
	memory: unknown | null;
	particulars: unknown | null;
	feeds: unknown | null;

	// vitamins computed in-memory from schedule + qty + price
	vitamins: Array<{
		id: string;
		name: string;
		kls?: number;
		price?: number;
		amount: number;
	}>;
	vitaminsCategory: string | null;

	// hidden medication computation
	medication: {
		schedule: unknown | null;
		qty: Record<string, string>;
		price: Record<string, string>;
		columns: unknown[];
	};

	// totals — the numbers the user actually approved
	totals: {
		grand: number;
		perBirdGrand: number;
		byCategory: Record<string, number>;
	};
};

export const supplier_brands = mysqlTable(
	'supplier_brands',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [uniqueIndex('supplier_brands_name_unique').on(t.name)]
);

export const supplier_item_categories = mysqlTable(
	'supplier_item_categories',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		category_name: varchar('category_name', { length: 150 }).notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [uniqueIndex('supplier_item_categories_name_unique').on(t.category_name)]
);

export const supplier_items = mysqlTable(
	'supplier_items',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		category_name: varchar('category_name', { length: 150 }).notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [uniqueIndex('supplier_items_category_name_unique').on(t.category_name)]
);

export const feedSupplier = mysqlTable(
	'feed_supplier',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		code: varchar('code', { length: 50 }).notNull(),
		contactPerson: varchar('contact_person', { length: 120 }).notNull().default(''),
		email: varchar('email', { length: 190 }).notNull().default(''),
		phone: varchar('phone', { length: 80 }).notNull().default(''),
		address: varchar('address', { length: 255 }).notNull().default(''),
		status: varchar('status', { length: 20 }).notNull().default('Active'),
		notes: varchar('notes', { length: 500 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('feed_supplier_name_unique').on(t.name),
		uniqueIndex('feed_supplier_code_unique').on(t.code)
	]
);

export const feedProduct = mysqlTable(
	'feed_product',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		supplierId: varchar('supplier_id', { length: 36 }).notNull(),
		feedType: varchar('feed_type', { length: 40 }).notNull(),
		stage: varchar('stage', { length: 60 }).notNull(),
		name: varchar('name', { length: 150 }).notNull().default(''),
		sku: varchar('sku', { length: 60 }).notNull().default(''),
		active: int('active').notNull().default(1),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		index('feed_product_supplier_idx').on(t.supplierId),
		index('feed_product_type_idx').on(t.feedType),
		index('feed_product_stage_idx').on(t.stage)
	]
);

export const farm = mysqlTable(
	'farm',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		code: varchar('code', { length: 150 }).notNull(),
		type: varchar('type', { length: 150 }).notNull(),
		volume: int('volume').notNull().default(40000),
		brooding: int('brooding').notNull().default(0),
		staff: int('staff').notNull().default(0),
		standardMedicationId: varchar('standard_medication_id', { length: 36 }),
		particularsMemoryId: varchar('particulars_memory_id', { length: 36 }).references(
			() => particulars_memory.id,
			{ onDelete: 'set null' }
		),
		address: varchar('address', { length: 255 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('farm_name_unique').on(t.name),
		uniqueIndex('farm_code_unique').on(t.code),
		index('farm_standard_medication_idx').on(t.standardMedicationId),
		index('farm_particulars_memory_idx').on(t.particularsMemoryId)
	]
);

export const chickBatch = mysqlTable(
	'chick_batch',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		farmId: varchar('farm_id', { length: 36 })
			.notNull()
			.references(() => farm.id, { onDelete: 'restrict' }),
		batchNumber: varchar('batch_number', { length: 100 }).notNull(),
		dateSet: date('date_set').notNull(),
		volume: int('volume').notNull(),
		sequence: int('sequence').notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('chick_batch_number_unique').on(t.batchNumber),
		uniqueIndex('chick_batch_farm_date_seq_unique').on(t.farmId, t.dateSet, t.sequence),
		index('chick_batch_farm_idx').on(t.farmId)
	]
);

// ---------------------------------------------------------------------------
// Standards: Meds & Vac
// ---------------------------------------------------------------------------
export const standard_medvac = mysqlTable(
	'standard_medvac',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		farmtype: varchar('farmtype', { length: 150 }).notNull(),
		category: varchar('category', { length: 150 }).notNull(),
		value: decimal('value', { precision: 10, scale: 2 }),
		isArchived: tinyint('is_archived').notNull().default(0),
		archivedAt: timestamp('archived_at'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		// NOTE: uniqueness of *active* rows is enforced in the service layer so
		// an archived row and a freshly re-created active row can coexist.
		index('standard_medvac_name_farmtype_idx').on(t.name, t.farmtype),
		index('standard_medvac_archived_idx').on(t.isArchived)
	]
);

export const standard_medvac_history = mysqlTable(
	'standard_medvac_history',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		standardId: varchar('standard_id', { length: 36 }).notNull(),
		action: varchar('action', { length: 20 }).notNull(),
		changes: json('changes'),
		changedAt: timestamp('changed_at').defaultNow().notNull(),
		changedBy: varchar('changed_by', { length: 36 })
	},
	(t) => [
		index('standard_medvac_history_standard_idx').on(t.standardId),
		index('standard_medvac_history_changed_at_idx').on(t.changedAt)
	]
);

// ---------------------------------------------------------------------------
// Standards: Supplies
// ---------------------------------------------------------------------------
export const standard_supplies = mysqlTable(
	'standard_supplies',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		farmcode: varchar('farmcode', { length: 150 }).notNull(), // was farmtype
		category: varchar('category', { length: 150 }).notNull(),
		perThousand: decimal('per_thousand', { precision: 10, scale: 2 }),
		standardPerFarm: decimal('standard_per_farm', { precision: 10, scale: 2 }),
		unit: varchar('unit', { length: 50 }).notNull(),
		isArchived: tinyint('is_archived').notNull().default(0),
		archivedAt: timestamp('archived_at'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		index('standard_supplies_name_farmcode_idx').on(t.name, t.farmcode),
		index('standard_supplies_archived_idx').on(t.isArchived)
	]
);

export const standard_supplies_history = mysqlTable(
	'standard_supplies_history',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		standardId: varchar('standard_id', { length: 36 }).notNull(),
		action: varchar('action', { length: 20 }).notNull(),
		changes: json('changes'),
		changedAt: timestamp('changed_at').defaultNow().notNull(),
		changedBy: varchar('changed_by', { length: 36 })
	},
	(t) => [
		index('standard_supplies_history_standard_idx').on(t.standardId),
		index('standard_supplies_history_changed_at_idx').on(t.changedAt)
	]
);

// ---------------------------------------------------------------------------
// Standards: Manpower
// ---------------------------------------------------------------------------
export const standard_manpower = mysqlTable(
	'standard_manpower',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		farmcode: varchar('farmcode', { length: 150 }).notNull(),
		category: varchar('category', { length: 150 }).notNull(),
		qty: int('qty').notNull().default(0),
		cost: decimal('cost', { precision: 10, scale: 2 }).notNull().default('0'),
		hours: decimal('hours', { precision: 10, scale: 2 }).notNull().default('0'),
		multiplier: decimal('multiplier', { precision: 10, scale: 2 }).notNull().default('1'),
		amount: decimal('amount', { precision: 14, scale: 2 }).notNull().default('0'),
		amountPhp: decimal('amount_php', { precision: 14, scale: 2 }).notNull().default('0'),
		isArchived: tinyint('is_archived').notNull().default(0),
		archivedAt: timestamp('archived_at'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		index('standard_manpower_name_farmcode_idx').on(t.name, t.farmcode),
		index('standard_manpower_archived_idx').on(t.isArchived)
	]
);

export const standard_manpower_history = mysqlTable(
	'standard_manpower_history',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		standardId: varchar('standard_id', { length: 36 }).notNull(),
		action: varchar('action', { length: 20 }).notNull(),
		changes: json('changes'),
		changedAt: timestamp('changed_at').defaultNow().notNull(),
		changedBy: varchar('changed_by', { length: 36 })
	},
	(t) => [
		index('standard_manpower_history_standard_idx').on(t.standardId),
		index('standard_manpower_history_changed_at_idx').on(t.changedAt)
	]
);

// ---------------------------------------------------------------------------
// Standards: Cost
// ---------------------------------------------------------------------------
export const standard_cost = mysqlTable(
	'standard_cost',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		farmcode: varchar('farmcode', { length: 150 }).notNull(),
		category: varchar('category', { length: 150 }).notNull(),
		qty: decimal('qty', { precision: 10, scale: 2 }).notNull().default('0'),
		amount: decimal('amount', { precision: 14, scale: 2 }).notNull().default('0'),
		amountPhp: decimal('amount_php', { precision: 14, scale: 2 }).notNull().default('0'),
		isArchived: tinyint('is_archived').notNull().default(0),
		archivedAt: timestamp('archived_at'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		index('standard_cost_name_farmcode_idx').on(t.name, t.farmcode),
		index('standard_cost_archived_idx').on(t.isArchived)
	]
);

export const standard_cost_history = mysqlTable(
	'standard_cost_history',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		standardId: varchar('standard_id', { length: 36 }).notNull(),
		action: varchar('action', { length: 20 }).notNull(),
		changes: json('changes'),
		changedAt: timestamp('changed_at').defaultNow().notNull(),
		changedBy: varchar('changed_by', { length: 36 })
	},
	(t) => [
		index('standard_cost_history_standard_idx').on(t.standardId),
		index('standard_cost_history_changed_at_idx').on(t.changedAt)
	]
);

export const standard_area = mysqlTable(
	'standard_area',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [uniqueIndex('standard_area_name_unique').on(t.name)]
);

// ---------------------------------------------------------------------------
// Standards: Medicine
// ---------------------------------------------------------------------------
export const standard_medicine = mysqlTable(
	'standard_medicine',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		areaName: varchar('area_name', { length: 150 }).notNull(),
		// farmType removed
		value: decimal('value', { precision: 10, scale: 2, mode: 'number' }),
		price: decimal('price', { precision: 10, scale: 2, mode: 'number' }),

		unit: varchar('unit', { length: 20 }).notNull(),
		amDuration: varchar('am_duration', { length: 50 }).notNull().default('2-3hrs'),
		amPmDuration: varchar('am_pm_duration', { length: 50 }).notNull().default('3 hrs'),
		pmDuration: varchar('pm_duration', { length: 50 }).notNull().default('2-3 hrs'),
		isArchived: tinyint('is_archived').notNull().default(0),
		archivedAt: timestamp('archived_at'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		index('standard_medicine_name_area_idx').on(t.name, t.areaName),
		index('standard_medicine_area_idx').on(t.areaName),
		index('standard_medicine_archived_idx').on(t.isArchived)
	]
);

export const standard_medicine_history = mysqlTable(
	'standard_medicine_history',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		standardId: varchar('standard_id', { length: 36 }).notNull(),
		action: varchar('action', { length: 20 }).notNull(),
		changes: json('changes'),
		changedAt: timestamp('changed_at').defaultNow().notNull(),
		changedBy: varchar('changed_by', { length: 36 })
	},
	(t) => [
		index('standard_medicine_history_standard_idx').on(t.standardId),
		index('standard_medicine_history_changed_at_idx').on(t.changedAt)
	]
);

// ---------------------------------------------------------------------------
// Standards: Age Medicine (per bird age, split by CSS / CON)
// ---------------------------------------------------------------------------
export const standard_age_medicine = mysqlTable(
	'standard_age_medicine',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		age: varchar('age', { length: 20 }).notNull(),
		medications: json('medications')
			.$type<
				Array<{
					id: string;
					name: string;
					areaName: string;
					value: number;
					unit: string;
					amDuration: string;
					amPmDuration: string;
					pmDuration: string;
				}>
			>()
			.notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [uniqueIndex('standard_age_medicine_age_unique').on(t.age)]
);

// ---------------------------------------------------------------------------
// Standards: Medication (reusable standards, linkable from farms)
// ---------------------------------------------------------------------------
export const standard_medication = mysqlTable(
	'standard_medication',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		notes: varchar('notes', { length: 500 }).notNull().default(''),
		isArchived: tinyint('is_archived').notNull().default(0),
		archivedAt: timestamp('archived_at'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		index('standard_medication_name_idx').on(t.name),
		index('standard_medication_archived_idx').on(t.isArchived)
	]
);

export const standard_medication_age = mysqlTable(
	'standard_medication_age',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		standardId: varchar('standard_id', { length: 36 }).notNull(),
		age: varchar('age', { length: 20 }).notNull(),
		note: varchar('note', { length: 200 }).notNull().default(''),
		medications: json('medications')
			.$type<
				Array<{
					id: string;
					name: string;
					areaName: string;
					value: number;
					unit: string;
					amDuration: string;
					amPmDuration: string;
					pmDuration: string;
				}>
			>()
			.notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('standard_medication_age_standard_age_unique').on(t.standardId, t.age),
		index('standard_medication_age_standard_idx').on(t.standardId)
	]
);

export const medication_memory = mysqlTable(
	'medication_memory',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		farmGroup: varchar('farm_group', { length: 20 }).notNull(), // 'CCS' | 'CON'
		standardMedicineId: varchar('standard_medicine_id', { length: 36 })
			.notNull()
			.references(() => standard_medicine.id, { onDelete: 'cascade' }),
		ages: json('ages').$type<string[]>(),
		position: int('position').notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [uniqueIndex('uq_memory_group_med').on(t.farmGroup, t.standardMedicineId)]
);

export const medication_report = mysqlTable(
	'medication_report',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		documentId: varchar('document_id', { length: 12 }).notNull(), // printed in the barcode
		farmId: varchar('farm_id', { length: 36 }).references(() => farm.id, { onDelete: 'set null' }),
		chickBatchId: varchar('chick_batch_id', { length: 36 }), // optional link if the report is per batch
		// denormalized copies so the list page can search without parsing JSON
		farmCode: varchar('farm_code', { length: 150 }).notNull(),
		farmName: varchar('farm_name', { length: 150 }).notNull(),
		volume: int('volume').notNull(),
		contentHash: varchar('content_hash', { length: 64 }).notNull(),
		snapshot: json('snapshot').$type<MedicationReportSnapshot>().notNull(),
		status: varchar('status', { length: 20 }).notNull().default('active'), // 'active' | 'void'
		createdBy: varchar('created_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [
		uniqueIndex('medication_report_document_id_unique').on(t.documentId),
		index('medication_report_farm_created_idx').on(t.farmId, t.createdAt),
		index('medication_report_farm_hash_idx').on(t.farmId, t.contentHash),
		index('medication_report_created_idx').on(t.createdAt)
	]
);

export const chickBatchReportSnapshot = mysqlTable(
	'chick_batch_report_snapshot',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		documentId: varchar('document_id', { length: 64 }).notNull().unique(),
		filters: json('filters').$type<ChickBatchReportFilters>().notNull(),
		snapshot: json('snapshot').$type<ChickBatchReportSnapshotData>().notNull(),
		createdBy: varchar('created_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		voidedAt: timestamp('voided_at'),
		reprintCount: int('reprint_count').default(0).notNull()
	},
	(t) => [index('cbrs_created_at_idx').on(t.createdAt)]
);

export const budget_placement = mysqlTable(
	'budget_placement',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		documentId: varchar('document_id', { length: 12 }).notNull(), // P + YYMMDD + 5 digits

		farmId: varchar('farm_id', { length: 36 }).references(() => farm.id, {
			onDelete: 'set null'
		}),
		chickBatchId: varchar('chick_batch_id', { length: 36 })
			.notNull()
			.references(() => chickBatch.id, { onDelete: 'restrict' }),

		farmCode: varchar('farm_code', { length: 150 }).notNull(),
		farmName: varchar('farm_name', { length: 150 }).notNull(),
		batchNumber: varchar('batch_number', { length: 100 }).notNull().default(''),
		dateSet: date('date_set').notNull(),
		volume: int('volume').notNull(),

		grandTotal: decimal('grand_total', { precision: 14, scale: 2, mode: 'number' })
			.notNull()
			.default(0),
		perBird: decimal('per_bird', { precision: 14, scale: 4, mode: 'number' }).notNull().default(0),

		contentHash: varchar('content_hash', { length: 64 }).notNull(),
		snapshot: json('snapshot').$type<BudgetPlacementSnapshot>().notNull(),

		status: varchar('status', { length: 20 }).notNull().default('pending'), // 'pending' | 'approved' | 'void'
		approvedAt: timestamp('approved_at'),
		approvedBy: varchar('approved_by', { length: 36 }),
		voidedAt: timestamp('voided_at'),
		voidReason: varchar('void_reason', { length: 500 }),
		createdBy: varchar('created_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('budget_placement_document_id_unique').on(t.documentId),
		uniqueIndex('budget_placement_batch_unique').on(t.chickBatchId),
		index('budget_placement_farm_created_idx').on(t.farmId, t.createdAt),
		index('budget_placement_status_idx').on(t.status),
		index('budget_placement_created_idx').on(t.createdAt)
	]
);

// ---------------------------------------------------------------------------
// Particulars (catalog — name only)
// ---------------------------------------------------------------------------
export const particulars = mysqlTable(
	'particulars',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		category: text('category', { enum: PARTICULAR_CATEGORIES }).notNull().default('OTHERS'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [uniqueIndex('particulars_name_unique').on(t.name)]
);

// ---------------------------------------------------------------------------
// Particulars: Memories (named bundles)
// ---------------------------------------------------------------------------
export const particulars_memory = mysqlTable(
	'particulars_memory',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		type: text('type', { enum: ['brooding', 'standard'] })
			.notNull()
			.default('standard'),
		notes: varchar('notes', { length: 500 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [index('particulars_memory_name_idx').on(t.name)]
);

// ---------------------------------------------------------------------------
// Particulars: Memory items (particular + qty/formula/price/adjustment)
// ---------------------------------------------------------------------------
export const particulars_memory_item = mysqlTable(
	'particulars_memory_item',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		memoryId: varchar('memory_id', { length: 36 })
			.notNull()
			.references(() => particulars_memory.id, { onDelete: 'cascade' }),
		particularId: varchar('particular_id', { length: 36 })
			.notNull()
			.references(() => particulars.id, { onDelete: 'restrict' }),
		label: varchar('label', { length: 100 }).notNull().default(''),
		mode: varchar('mode', { length: 10 }).notNull().default('static'), // 'static' | 'formula'
		qty: decimal('qty', { precision: 14, scale: 2 }).notNull().default('0'),
		formulaKey: varchar('formula_key', { length: 100 }),
		formulaParams: json('formula_params').$type<Record<string, unknown> | null>(),
		price: decimal('price', { precision: 14, scale: 2 }).notNull().default('0'),
		adjustmentDays: int('adjustment_days'),
		position: int('position').notNull().default(0),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [index('pmi_memory_idx').on(t.memoryId), index('pmi_particular_idx').on(t.particularId)]
);

export const budget_report = mysqlTable(
	'budget_report',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		documentId: varchar('document_id', { length: 12 }).notNull(), // printed in the barcode: B + YYMMDD + 5 digits
		farmId: varchar('farm_id', { length: 36 }).references(() => farm.id, { onDelete: 'set null' }),
		chickBatchId: varchar('chick_batch_id', { length: 36 }).notNull(),
		// denormalized copies so the list page can search without parsing JSON
		batchNumber: varchar('batch_number', { length: 100 }).notNull().default(''),
		farmCode: varchar('farm_code', { length: 150 }).notNull(),
		farmName: varchar('farm_name', { length: 150 }).notNull(),
		volume: int('volume').notNull(),
		grandTotal: decimal('grand_total', { precision: 14, scale: 2, mode: 'number' })
			.notNull()
			.default(0),
		contentHash: varchar('content_hash', { length: 64 }).notNull(),
		snapshot: json('snapshot').$type<BudgetReportSnapshot>().notNull(),
		status: varchar('status', { length: 20 }).notNull().default('active'), // 'active' | 'void'
		createdBy: varchar('created_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [
		uniqueIndex('budget_report_document_id_unique').on(t.documentId),
		index('budget_report_farm_created_idx').on(t.farmId, t.createdAt),
		index('budget_report_batch_idx').on(t.chickBatchId),
		index('budget_report_farm_hash_idx').on(t.farmId, t.contentHash),
		index('budget_report_created_idx').on(t.createdAt)
	]
);

// ---------------------------------------------------------------------------
// Drivers & Trucks (logistics)
// ---------------------------------------------------------------------------
export const driver = mysqlTable(
	'driver',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull().default(''),
		phone: varchar('phone', { length: 80 }).notNull().default(''),
		address: varchar('address', { length: 255 }).notNull().default(''),
		status: varchar('status', { length: 20, enum: driverStatuses }).notNull().default('Active'),
		notes: varchar('notes', { length: 500 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [index('driver_name_idx').on(t.name), index('driver_status_idx').on(t.status)]
);

export const truck = mysqlTable(
	'truck',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		plateNumber: varchar('plate_number', { length: 50 }).notNull(),
		capacity: int('capacity').notNull().default(0),
		status: varchar('status', { length: 20, enum: truckStatuses }).notNull().default('Active'),
		driverId: varchar('driver_id', { length: 36 }).references(() => driver.id, {
			onDelete: 'set null'
		}),
		trucker: varchar('trucker', { length: 150 }).notNull().default(''),
		notes: varchar('notes', { length: 500 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('truck_plate_unique').on(t.plateNumber),
		index('truck_driver_idx').on(t.driverId),
		index('truck_status_idx').on(t.status),
		index('truck_trucker_idx').on(t.trucker)
	]
);

// ---------------------------------------------------------------------------
// Warehouse: feed stock & movements (single central hub)
// ---------------------------------------------------------------------------
export const feed_stock = mysqlTable(
	'feed_stock',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		feedProductId: varchar('feed_product_id', { length: 36 })
			.notNull()
			.references(() => feedProduct.id, { onDelete: 'restrict' }),
		onHand: int('on_hand').notNull().default(0),
		minStock: int('min_stock').notNull().default(0),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [uniqueIndex('feed_stock_product_unique').on(t.feedProductId)]
);

export const feed_stock_movement = mysqlTable(
	'feed_stock_movement',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		// 'delivery' | 'from-farm' | 'to-farm' | 'adjustment'
		movementType: varchar('movement_type', { length: 30 }).notNull(),
		// 'in' | 'out'
		direction: varchar('direction', { length: 3 }).notNull(),
		feedProductId: varchar('feed_product_id', { length: 36 })
			.notNull()
			.references(() => feedProduct.id, { onDelete: 'restrict' }),
		supplierId: varchar('supplier_id', { length: 36 }).references(() => feedSupplier.id, {
			onDelete: 'set null'
		}),
		farmId: varchar('farm_id', { length: 36 }).references(() => farm.id, {
			onDelete: 'set null'
		}),
		driverId: varchar('driver_id', { length: 36 }).references(() => driver.id, {
			onDelete: 'set null'
		}),
		qty: int('qty').notNull(), // in sacks
		chickInCode: varchar('chick_in_code', { length: 100 }).notNull().default(''),
		truckPlate: varchar('truck_plate', { length: 50 }).notNull().default(''),
		status: varchar('status', { length: 20 }).notNull().default('Completed'),
		remarks: varchar('remarks', { length: 500 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [
		index('fsm_created_idx').on(t.createdAt),
		index('fsm_product_idx').on(t.feedProductId),
		index('fsm_type_idx').on(t.movementType),
		index('fsm_status_idx').on(t.status)
	]
);

// ---------------------------------------------------------------------------
// Dispatch / Load Planning
// ---------------------------------------------------------------------------
export const dispatch = mysqlTable(
	'dispatch',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		tripCode: varchar('trip_code', { length: 30 }).notNull(),
		truckId: varchar('truck_id', { length: 36 }).references(() => truck.id, {
			onDelete: 'restrict'
		}),
		driverId: varchar('driver_id', { length: 36 }).references(() => driver.id, {
			onDelete: 'set null'
		}),
		dispatchDate: date('dispatch_date').notNull(),
		truckCapacity: int('truck_capacity').notNull().default(560),
		totalBags: int('total_bags').notNull().default(0),
		notes: varchar('notes', { length: 500 }).notNull().default(''),
		status: varchar('status', {
			length: 20,
			enum: ['draft', 'dispatched', 'delivered', 'cancelled']
		})
			.notNull()
			.default('dispatched'),
		arrivalDate: date('arrival_date', { mode: 'string' }),
		supplierDrNumber: varchar('supplier_dr_number', { length: 60 }),
		drReceivedDate: date('dr_received_date', { mode: 'string' }),
		forwardedAccountingDate: date('forwarded_accounting_date', { mode: 'string' }),
		saleInvoiceNumber: varchar('sale_invoice_number', { length: 60 }),
		amount: decimal('amount', { precision: 14, scale: 2, mode: 'number' }),
		dueDate: date('due_date', { mode: 'string' }),
		billingTrucker: boolean('billing_trucker').notNull().default(false),
		feedsLabor: boolean('feeds_labor').notNull().default(false),
		remarks: varchar('remarks', { length: 500 }).notNull().default(''),
		trucker: text('trucker'),
		createdBy: varchar('created_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('dispatch_trip_code_unique').on(t.tripCode),
		index('dispatch_date_idx').on(t.dispatchDate),
		index('dispatch_status_idx').on(t.status),
		index('dispatch_truck_idx').on(t.truckId)
	]
);

export const dispatchItem = mysqlTable(
	'dispatch_item',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		dispatchId: varchar('dispatch_id', { length: 36 })
			.notNull()
			.references(() => dispatch.id, { onDelete: 'cascade' }),
		// Stable pointer into budget_report.snapshot.rows[rowIndex]
		documentId: varchar('document_id', { length: 12 }).notNull(),
		rowIndex: int('row_index').notNull(),
		// Denormalised (snapshot-immutable) so the dispatch record stands alone
		farmId: varchar('farm_id', { length: 36 }).references(() => farm.id, { onDelete: 'set null' }),
		farmCode: varchar('farm_code', { length: 150 }).notNull().default(''),
		farmName: varchar('farm_name', { length: 150 }).notNull().default(''),
		batchNumber: varchar('batch_number', { length: 100 }).notNull().default(''),
		feedName: varchar('feed_name', { length: 150 }).notNull().default(''),
		feedProductId: varchar('feed_product_id', { length: 36 }).references(() => feedProduct.id, {
			onDelete: 'set null'
		}),
		scheduledQty: int('scheduled_qty').notNull(),
		loadedQty: int('loaded_qty').notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [
		index('dispatch_item_dispatch_idx').on(t.dispatchId),
		index('dispatch_item_ref_idx').on(t.documentId, t.rowIndex),
		index('dispatch_item_feed_idx').on(t.feedProductId),
		index('dispatch_item_farm_idx').on(t.farmId)
	]
);

// ---------------------------------------------------------------------------
// Farm feed stock (mirrors warehouse but scoped per farm)
// ---------------------------------------------------------------------------
export const farm_stock = mysqlTable(
	'farm_stock',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		farmId: varchar('farm_id', { length: 36 })
			.notNull()
			.references(() => farm.id, { onDelete: 'cascade' }),
		feedProductId: varchar('feed_product_id', { length: 36 })
			.notNull()
			.references(() => feedProduct.id, { onDelete: 'restrict' }),
		onHand: int('on_hand').notNull().default(0),
		minStock: int('min_stock').notNull().default(0),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('farm_stock_farm_product_unique').on(t.farmId, t.feedProductId),
		index('farm_stock_farm_idx').on(t.farmId),
		index('farm_stock_product_idx').on(t.feedProductId)
	]
);

export const farm_stock_movement = mysqlTable(
	'farm_stock_movement',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		farmId: varchar('farm_id', { length: 36 })
			.notNull()
			.references(() => farm.id, { onDelete: 'restrict' }),
		// 'delivery' | 'consumption' | 'adjustment' | 'return'
		movementType: varchar('movement_type', { length: 30 }).notNull(),
		// 'in' | 'out'
		direction: varchar('direction', { length: 3 }).notNull(),
		feedProductId: varchar('feed_product_id', { length: 36 })
			.notNull()
			.references(() => feedProduct.id, { onDelete: 'restrict' }),
		chickBatchId: varchar('chick_batch_id', { length: 36 }).references(() => chickBatch.id, {
			onDelete: 'set null'
		}),
		qty: int('qty').notNull(),
		truckPlate: varchar('truck_plate', { length: 50 }).notNull().default(''),
		status: varchar('status', { length: 20 }).notNull().default('Completed'),
		remarks: varchar('remarks', { length: 500 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [
		index('fsm_farm_idx').on(t.farmId),
		index('fsm_created_idx').on(t.createdAt),
		index('fsm_product_idx').on(t.feedProductId),
		index('fsm_type_idx').on(t.movementType),
		index('fsm_status_idx').on(t.status)
	]
);

// ---------------------------------------------------------------------------
// Supplier orders (standalone records — no stock coupling)
// ---------------------------------------------------------------------------
export const feed_order = mysqlTable(
	'feed_order',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		// Human-readable reference: O + YYMMDD + 5 digits (12 chars)
		orderNumber: varchar('order_number', { length: 20 }).notNull(),
		supplierId: varchar('supplier_id', { length: 36 })
			.notNull()
			.references(() => feedSupplier.id, { onDelete: 'restrict' }),
		feedProductId: varchar('feed_product_id', { length: 36 })
			.notNull()
			.references(() => feedProduct.id, { onDelete: 'restrict' }),
		qty: int('qty').notNull(),
		pullOutDate: date('pull_out_date', { mode: 'string' }),
		fSchedDate: date('f_sched_date', { mode: 'string' }),
		trucker: varchar('trucker', { length: 150 }).notNull().default(''),
		truckPlate: varchar('truck_plate', { length: 50 }).notNull().default(''),
		driver: varchar('driver', { length: 150 }).notNull().default(''),
		billingTrucker: boolean('billing_trucker').notNull().default(false),
		feedsLabor: boolean('feeds_labor').notNull().default(false),
		remarks: varchar('remarks', { length: 500 }).notNull().default(''),
		dateArrival: varchar('date_arrival', { length: 10 }), // or date('date_arrival')
		supplierDr: varchar('supplier_dr', { length: 80 }),
		dateDrRecv: varchar('date_dr_recv', { length: 10 }), // or date('date_dr_recv')
		dateFrwrdAcctg: varchar('date_frwrd_acctg', { length: 10 }), // or date('date_frwrd_acctg')
		saleInv: varchar('sale_inv', { length: 80 }),
		amount: decimal('amount', { precision: 14, scale: 2, mode: 'number' }),
		dueDate: varchar('due_date', { length: 10 }), // or date('due_date')
		createdBy: varchar('created_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('feed_order_number_unique').on(t.orderNumber),
		index('feed_order_supplier_idx').on(t.supplierId),
		index('feed_order_product_idx').on(t.feedProductId),
		index('feed_order_created_idx').on(t.createdAt)
	]
);

export const trucker = mysqlTable(
	'trucker',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		name: varchar('name', { length: 150 }).notNull(),
		contactPerson: varchar('contact_person', { length: 120 }).notNull().default(''),
		phone: varchar('phone', { length: 80 }).notNull().default(''),
		address: varchar('address', { length: 255 }).notNull().default(''),
		notes: varchar('notes', { length: 500 }).notNull().default(''),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [uniqueIndex('trucker_name_unique').on(t.name)]
);

export type OrderChange = { field: string; label: string; from: string; to: string };

export const feedOrderLog = mysqlTable(
	'feed_order_log',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		orderId: varchar('order_id', { length: 36 }).notNull(),
		action: varchar('action', { length: 20 }).notNull(), // 'created' | 'updated'
		changes: json('changes').$type<OrderChange[]>().notNull(),
		changedBy: varchar('changed_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [index('feed_order_log_order_idx').on(t.orderId, t.createdAt)]
);

// Order plan header (what the form saves)
export const order_plan = mysqlTable(
	'order_plan',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		planNumber: varchar('plan_number', { length: 20 }).notNull(), // same style as orderNumber
		status: varchar('status', {
			length: 20,
			enum: ['draft', 'approved', 'received', 'cancelled', 'delivered']
		})
			.notNull()
			.default('draft'),
		supplierId: varchar('supplier_id', { length: 36 }).references(() => feedSupplier.id, {
			onDelete: 'set null'
		}), // nullable: payload has supplierName ''
		truckPlate: varchar('truck_plate', { length: 50 }).notNull(),
		driverid: varchar('driver_id', { length: 50 }).references(() => driver.id, {
			onDelete: 'set null'
		}),
		deliveryDate: date('delivery_date', { mode: 'string' }).notNull(),
		totalQty: int('total_qty').notNull(),
		billingTrucker: boolean('billing_trucker').notNull().default(false),
		feedsLabor: boolean('feeds_labor').notNull().default(false),
		dateArrival: date('date_arrival', { mode: 'string' }),
		supplierDr: varchar('supplier_dr', { length: 80 }),
		dateDrRecv: date('date_dr_recv', { mode: 'string' }),
		dateFrwrdAcctg: date('date_frwrd_acctg', { mode: 'string' }),
		saleInv: varchar('sale_inv', { length: 80 }),
		amount: decimal('amount', { precision: 14, scale: 2, mode: 'number' }),
		remarks: varchar('remarks', { length: 250 }),
		dueDate: date('due_date', { mode: 'string' }),
		approvedAt: timestamp('approved_at'),
		receivedAt: timestamp('received_at'),
		createdBy: varchar('created_by', { length: 36 }),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		uniqueIndex('order_plan_number_unique').on(t.planNumber),
		index('order_plan_status_idx').on(t.status),
		index('order_plan_delivery_idx').on(t.deliveryDate)
	]
);

// One per feed type (Booster / Starter / Grower)
export const order_plan_line = mysqlTable(
	'order_plan_line',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		planId: varchar('plan_id', { length: 36 })
			.notNull()
			.references(() => order_plan.id, { onDelete: 'cascade' }),
		feedType: varchar('feed_type', { length: 40 }).notNull(),
		qty: int('qty').notNull(),
		extra: int('extra').notNull().default(0) // buffer not tied to a farm
	},
	(t) => [index('order_plan_line_plan_idx').on(t.planId)]
);

// One per schedule row. This is the link that powers the "already ordered" subtraction.
export const order_plan_item = mysqlTable(
	'order_plan_item',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		planId: varchar('plan_id', { length: 36 })
			.notNull()
			.references(() => order_plan.id, { onDelete: 'cascade' }),
		lineId: varchar('line_id', { length: 36 })
			.notNull()
			.references(() => order_plan_line.id, { onDelete: 'cascade' }),
		// same pointer dispatch_item uses
		documentId: varchar('document_id', { length: 12 }).notNull(),
		rowIndex: int('row_index').notNull(),
		// snapshot so history survives budget report changes
		farmId: varchar('farm_id', { length: 36 }).references(() => farm.id, { onDelete: 'set null' }),
		farmName: varchar('farm_name', { length: 150 }).notNull().default(''),
		batchNumber: varchar('batch_number', { length: 100 }).notNull().default(''),
		feedName: varchar('feed_name', { length: 150 }).notNull().default(''),
		dueDate: date('due_date', { mode: 'string' }).notNull(),
		need: int('need').notNull(), // available to order at save time
		qty: int('qty').notNull(), // actually ordered
		priorityRank: int('priority_rank')
	},
	(t) => [
		uniqueIndex('order_plan_item_plan_row_unique').on(t.planId, t.documentId, t.rowIndex),
		index('order_plan_item_ref_idx').on(t.documentId, t.rowIndex)
	]
);

export const photo = mysqlTable(
	'photo',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		userId: varchar('user_id', { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		fileName: varchar('file_name', { length: 100 }).notNull(), // uuid.jpg, no path
		originalFileName: varchar('original_file_name', { length: 100 }), // uuid.original.jpg, private audit copy
		originalName: varchar('original_name', { length: 255 }).notNull().default(''),
		mimeType: varchar('mime_type', { length: 50 }).notNull(),
		size: int('size').notNull(), // bytes
		latitude: double('latitude').notNull(),
		longitude: double('longitude').notNull(),
		accuracy: double('accuracy').notNull(), // meters
		address: varchar('address', { length: 500 }),
		capturedAt: timestamp('captured_at').notNull(),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [
		index('photo_user_created_idx').on(t.userId, t.createdAt),
		index('photo_captured_idx').on(t.capturedAt)
	]
);

export const checklistDraft = mysqlTable(
	'checklist_draft',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		photoId: varchar('photo_id', { length: 36 })
			.notNull()
			.references(() => photo.id, { onDelete: 'cascade' }),
		userId: varchar('user_id', { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		status: mysqlEnum('status', ['draft', 'submitted']).notNull().default('draft'),
		extractionStatus: varchar('extraction_status', { length: 20 }).notNull(),
		data: json('data').$type<ChecklistData | null>(),
		errors: json('errors').$type<{ field: string; issue: string }[] | null>(),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull()
	},
	(t) => [
		index('draft_photo_idx').on(t.photoId),
		index('draft_user_status_idx').on(t.userId, t.status)
	]
);

export const farmValidator = mysqlTable(
	'farm_validator',
	{
		id: varchar('id', { length: 36 }).primaryKey(),
		farmId: varchar('farm_id', { length: 36 })
			.notNull()
			.references(() => farm.id, { onDelete: 'cascade' }),
		userId: varchar('user_id', { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at').defaultNow().notNull()
	},
	(t) => [
		uniqueIndex('farm_validator_user_unique').on(t.userId),
		index('farm_validator_farm_idx').on(t.farmId)
	]
);

export const farmRelations = relations(farm, ({ many }) => ({
	validators: many(farmValidator)
}));

export const farmValidatorRelations = relations(farmValidator, ({ one }) => ({
	farm: one(farm, {
		fields: [farmValidator.farmId],
		references: [farm.id]
	}),
	user: one(user, {
		fields: [farmValidator.userId],
		references: [user.id]
	})
}));
export * from './auth.schema';
