import { db } from '#lib/server/db/index.ts';
import { truck, driver, dispatch, dispatchItem } from '#lib/server/db/schema.ts';
import { and, asc, desc, eq, inArray, notExists, or, sql } from 'drizzle-orm';
import type { Truck } from '#lib/types/trucks.ts';

export type TruckCurrentTask = {
	dispatchId: string;
	tripCode: string;
	status: string;
	dispatchDate: string;
	totalBags: number;
	farms: string[];
	/** The driver actually on this trip (may differ from the truck's assigned driver). */
	driverName: string | null;
};

export type OpenTrip = {
	id: string;
	tripCode: string;
	status: string;
	dispatchDate: string;
	truckId: string | null;
	plateNumber: string | null;
	driverId: string | null;
	driverName: string | null;
};

export type TruckAssignment = Truck & {
	driverName: string | null;
	driverPhone: string | null;
	currentTask: TruckCurrentTask | null;
	openTrips: number;
};

export type DispatchConflicts = {
	truckTrips: OpenTrip[];
	driverTrips: OpenTrip[];
};

export class DispatchConflictError extends Error {
	conflicts: DispatchConflicts;
	constructor(conflicts: DispatchConflicts) {
		super('This truck or driver already has a trip on the road that is not finished yet.');
		this.name = 'DispatchConflictError';
		this.conflicts = conflicts;
	}
}

export type TruckTrip = {
	id: string;
	tripCode: string;
	status: 'draft' | 'dispatched' | 'delivered' | 'cancelled';
	dispatchDate: string;
	arrivalDate: string | null;
	totalBags: number;
	truckCapacity: number;
	driverId: string | null;
	driverName: string | null;
	trucker: string | null;
	notes: string;
	remarks: string;
	supplierDrNumber: string | null;
	saleInvoiceNumber: string | null;
	amount: number | null;
	farms: { name: string; bags: number }[];
	itemsCount: number;
};

/**
 * Trucks that can take a new dispatch right now: Active, with no trip already
 * on the road (`dispatched`, not yet delivered). Drafts don't count — a truck
 * that is only "loading" is still selectable, matching findDispatchConflicts().
 */
export async function listAvailableTrucks() {
	return db
		.select({
			id: truck.id,
			plateNumber: truck.plateNumber,
			capacity: truck.capacity,
			driverId: truck.driverId,
			trucker: truck.trucker
		})
		.from(truck)
		.where(
			and(
				eq(truck.status, 'Active'),
				notExists(
					db
						.select({ one: sql`1` })
						.from(dispatch)
						.where(and(eq(dispatch.truckId, truck.id), eq(dispatch.status, 'dispatched')))
				)
			)
		)
		.orderBy(asc(truck.plateNumber));
}

export class TruckService {
	static async getAllTrucks(): Promise<Truck[]> {
		return db.select().from(truck);
	}

	/** Every truck with its driver, trucker and current dispatch task. */
	static async getTruckAssignments(): Promise<TruckAssignment[]> {
		const rows = await db
			.select({ truck, driverName: driver.name, driverPhone: driver.phone })
			.from(truck)
			.leftJoin(driver, eq(truck.driverId, driver.id))
			.orderBy(asc(truck.plateNumber));

		const truckIds = rows.map((r) => r.truck.id);

		const openTrips = truckIds.length
			? await db
					.select({
						id: dispatch.id,
						truckId: dispatch.truckId,
						tripCode: dispatch.tripCode,
						status: dispatch.status,
						dispatchDate: dispatch.dispatchDate,
						totalBags: dispatch.totalBags,
						driverId: dispatch.driverId
					})
					.from(dispatch)
					.where(
						and(
							inArray(dispatch.truckId, truckIds),
							inArray(dispatch.status, ['draft', 'dispatched'])
						)
					)
					.orderBy(desc(dispatch.dispatchDate), desc(dispatch.createdAt))
			: [];

		const tripIds = openTrips.map((t) => t.id);
		const itemRows = tripIds.length
			? await db
					.select({ dispatchId: dispatchItem.dispatchId, farmName: dispatchItem.farmName })
					.from(dispatchItem)
					.where(inArray(dispatchItem.dispatchId, tripIds))
			: [];

		const farmsByTrip = new Map<string, Set<string>>();
		for (const r of itemRows) {
			if (!r.farmName) continue;
			const set = farmsByTrip.get(r.dispatchId) ?? new Set<string>();
			set.add(r.farmName);
			farmsByTrip.set(r.dispatchId, set);
		}

		const tripsByTruck = new Map<string, typeof openTrips>();
		for (const t of openTrips) {
			if (!t.truckId) continue;
			tripsByTruck.set(t.truckId, [...(tripsByTruck.get(t.truckId) ?? []), t]);
		}

		// Resolve the trip drivers, so the task row can show who is actually driving.
		const tripDriverIds = [
			...new Set(openTrips.map((t) => t.driverId).filter((id): id is string => !!id))
		];
		const tripDrivers = tripDriverIds.length
			? await db
					.select({ id: driver.id, name: driver.name })
					.from(driver)
					.where(inArray(driver.id, tripDriverIds))
			: [];
		const tripDriverName = new Map(tripDrivers.map((d) => [d.id, d.name]));

		return rows.map((r) => {
			const trips = tripsByTruck.get(r.truck.id) ?? [];
			// On the road beats a draft; within each, the list is already newest first.
			const current = trips.find((t) => t.status === 'dispatched') ?? trips[0] ?? null;

			return {
				...(r.truck as Truck),
				driverName: r.driverName ?? null,
				driverPhone: r.driverPhone ?? null,
				openTrips: trips.length,
				currentTask: current
					? {
							dispatchId: current.id,
							tripCode: current.tripCode,
							status: current.status,
							dispatchDate: current.dispatchDate,
							totalBags: current.totalBags,
							farms: [...(farmsByTrip.get(current.id) ?? [])],
							driverName: current.driverId ? (tripDriverName.get(current.driverId) ?? null) : null
						}
					: null
			};
		});
	}

	static async getTruckById(id: string): Promise<Truck | null> {
		const [r] = await db.select().from(truck).where(eq(truck.id, id)).limit(1);
		return r ?? null;
	}

	static async checkDuplicates(plateNumber: string, excludeId?: string) {
		const existing = await db
			.select()
			.from(truck)
			.where(sql`lower(plate_number) = lower(${plateNumber.trim()})`);
		const filtered = excludeId ? existing.filter((t) => t.id !== excludeId) : existing;
		return {
			duplicatePlate: filtered.some(
				(t) => t.plateNumber.toLowerCase() === plateNumber.trim().toLowerCase()
			)
		};
	}

	static async createTruck(data: Truck): Promise<Truck> {
		const { duplicatePlate } = await this.checkDuplicates(data.plateNumber);
		if (duplicatePlate) throw new Error('This plate number is already registered.');
		if (data.driverId) {
			const [d] = await db.select().from(driver).where(eq(driver.id, data.driverId)).limit(1);
			if (!d) throw new Error('Selected driver does not exist.');
		}

		await db.insert(truck).values({
			id: data.id,
			plateNumber: data.plateNumber.trim(),
			capacity: data.capacity,
			status: data.status,
			driverId: data.driverId ?? null,
			trucker: (data.trucker ?? '').trim().slice(0, 150),
			notes: data.notes.trim()
		});
		return data;
	}

	static async updateTruck(data: Truck): Promise<Truck> {
		const { duplicatePlate } = await this.checkDuplicates(data.plateNumber, data.id);
		if (duplicatePlate) throw new Error('Another truck already uses this plate number.');
		if (data.driverId) {
			const [d] = await db.select().from(driver).where(eq(driver.id, data.driverId)).limit(1);
			if (!d) throw new Error('Selected driver does not exist.');
		}

		await db
			.update(truck)
			.set({
				plateNumber: data.plateNumber.trim(),
				capacity: data.capacity,
				status: data.status,
				driverId: data.driverId ?? null,
				trucker: (data.trucker ?? '').trim().slice(0, 150),
				notes: data.notes.trim(),
				updatedAt: new Date()
			})
			.where(eq(truck.id, data.id));

		return data;
	}

	static async deleteTruck(id: string): Promise<void> {
		const [existing] = await db.select().from(truck).where(eq(truck.id, id)).limit(1);
		if (!existing) throw new Error('Truck not found.');
		await db.delete(truck).where(eq(truck.id, id));
	}

	static async countByDriverIds(driverIds: string[]): Promise<Record<string, number>> {
		if (driverIds.length === 0) return {};
		const rows = await db
			.select({ driverId: truck.driverId })
			.from(truck)
			.where(inArray(truck.driverId, driverIds));
		const out: Record<string, number> = {};
		for (const r of rows) if (r.driverId) out[r.driverId] = (out[r.driverId] ?? 0) + 1;
		return out;
	}

	static async getTruckTrips(truckId: string): Promise<TruckTrip[]> {
		const trips = await db
			.select({
				id: dispatch.id,
				tripCode: dispatch.tripCode,
				status: dispatch.status,
				dispatchDate: dispatch.dispatchDate,
				arrivalDate: dispatch.arrivalDate,
				totalBags: dispatch.totalBags,
				truckCapacity: dispatch.truckCapacity,
				driverId: dispatch.driverId,
				driverName: driver.name,
				trucker: dispatch.trucker,
				notes: dispatch.notes,
				remarks: dispatch.remarks,
				supplierDrNumber: dispatch.supplierDrNumber,
				saleInvoiceNumber: dispatch.saleInvoiceNumber,
				amount: dispatch.amount,
				createdAt: dispatch.createdAt
			})
			.from(dispatch)
			.leftJoin(driver, eq(dispatch.driverId, driver.id))
			.where(eq(dispatch.truckId, truckId))
			.orderBy(desc(dispatch.dispatchDate), desc(dispatch.createdAt));

		if (!trips.length) return [];

		const tripIds = trips.map((t) => t.id);
		const items = await db
			.select({
				dispatchId: dispatchItem.dispatchId,
				farmName: dispatchItem.farmName,
				loadedQty: dispatchItem.loadedQty
			})
			.from(dispatchItem)
			.where(inArray(dispatchItem.dispatchId, tripIds));

		const farmsByTrip = new Map<string, Map<string, number>>();
		const itemCountByTrip = new Map<string, number>();
		for (const it of items) {
			itemCountByTrip.set(it.dispatchId, (itemCountByTrip.get(it.dispatchId) ?? 0) + 1);
			if (!it.farmName) continue;
			const map = farmsByTrip.get(it.dispatchId) ?? new Map<string, number>();
			map.set(it.farmName, (map.get(it.farmName) ?? 0) + it.loadedQty);
			farmsByTrip.set(it.dispatchId, map);
		}

		//@ts-ignore
		return trips.map((t) => ({
			id: t.id,
			tripCode: t.tripCode,
			status: t.status as TruckTrip['status'],
			dispatchDate: t.dispatchDate,
			arrivalDate: t.arrivalDate ?? null,
			totalBags: t.totalBags,
			truckCapacity: t.truckCapacity,
			driverId: t.driverId,
			driverName: t.driverName ?? null,
			trucker: t.trucker ?? null,
			notes: t.notes,
			remarks: t.remarks,
			supplierDrNumber: t.supplierDrNumber ?? null,
			saleInvoiceNumber: t.saleInvoiceNumber ?? null,
			amount: t.amount,
			farms: [...(farmsByTrip.get(t.id) ?? new Map()).entries()].map(([name, bags]) => ({
				name,
				bags
			})),
			itemsCount: itemCountByTrip.get(t.id) ?? 0
		}));
	}
}

export async function findDispatchConflicts(input: {
	truckId: string;
	driverId?: string | null;
}): Promise<DispatchConflicts> {
	const rows = await db
		.select({
			id: dispatch.id,
			tripCode: dispatch.tripCode,
			status: dispatch.status,
			dispatchDate: dispatch.dispatchDate,
			truckId: dispatch.truckId,
			plateNumber: truck.plateNumber,
			driverId: dispatch.driverId,
			driverName: driver.name
		})
		.from(dispatch)
		.leftJoin(truck, eq(dispatch.truckId, truck.id))
		.leftJoin(driver, eq(dispatch.driverId, driver.id))
		.where(
			and(
				eq(dispatch.status, 'dispatched'),
				or(
					eq(dispatch.truckId, input.truckId),
					input.driverId ? eq(dispatch.driverId, input.driverId) : undefined
				)
			)
		)
		.orderBy(desc(dispatch.dispatchDate));

	return {
		truckTrips: rows.filter((r) => r.truckId === input.truckId),
		driverTrips: rows.filter(
			(r) => input.driverId && r.driverId === input.driverId && r.truckId !== input.truckId
		)
	};
}

export async function listTruckerNames(): Promise<string[]> {
	const rows = await db.selectDistinct({ trucker: truck.trucker }).from(truck);
	return rows
		.map((r) => r.trucker ?? '')
		.filter((t): t is string => t.trim() !== '')
		.sort((a, b) => a.localeCompare(b));
}
