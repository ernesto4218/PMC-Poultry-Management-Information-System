// src/lib/services/truckers.services.ts
import { db } from '#lib/server/db/index.ts';
import { trucker, truck } from '#lib/server/db/schema.ts';
import { asc, eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import type { Trucker } from '#lib/types/truckers.ts';

export type TruckerInput = {
	name: string;
	contactPerson?: string;
	phone?: string;
	address?: string;
	notes?: string;
};

export type TruckerWithUsage = Trucker & { truckCount: number };

export class TruckerService {
	/** Plain list, alphabetical. */
	static async list(): Promise<Trucker[]> {
		return db.select().from(trucker).orderBy(asc(trucker.name));
	}

	/** List with the number of trucks currently using each trucker name. */
	static async listWithUsage(): Promise<TruckerWithUsage[]> {
		const [truckers, trucks] = await Promise.all([
			db.select().from(trucker).orderBy(asc(trucker.name)),
			db.select({ trucker: truck.trucker }).from(truck)
		]);

		const counts = new Map<string, number>();
		for (const t of trucks) {
			if (t.trucker) counts.set(t.trucker, (counts.get(t.trucker) ?? 0) + 1);
		}

		return truckers.map((t) => ({ ...t, truckCount: counts.get(t.name) ?? 0 }));
	}

	static async getById(id: string): Promise<Trucker | null> {
		const [row] = await db.select().from(trucker).where(eq(trucker.id, id)).limit(1);
		return row ?? null;
	}

	static async nameExists(name: string, excludeId?: string): Promise<boolean> {
		const rows = await db
			.select({ id: trucker.id })
			.from(trucker)
			.where(eq(trucker.name, name.trim()));
		return rows.some((r) => r.id !== excludeId);
	}

	static async create(data: TruckerInput): Promise<Trucker> {
		const name = data.name.trim();
		if (!name) throw new Error('Trucker name is required.');
		if (await this.nameExists(name)) {
			throw new Error('A trucker with this name already exists.');
		}

		const row: Trucker = {
			id: randomUUID(),
			name,
			contactPerson: (data.contactPerson ?? '').trim(),
			phone: (data.phone ?? '').trim(),
			address: (data.address ?? '').trim(),
			notes: (data.notes ?? '').trim()
		};

		await db.insert(trucker).values(row);
		return row;
	}

	static async update(id: string, data: TruckerInput): Promise<Trucker> {
		const existing = await this.getById(id);
		if (!existing) throw new Error('Trucker not found.');

		const name = data.name.trim();
		if (!name) throw new Error('Trucker name is required.');
		if (name.toLowerCase() !== existing.name.toLowerCase() && (await this.nameExists(name, id))) {
			throw new Error('A trucker with this name already exists.');
		}

		const next: Trucker = {
			...existing,
			name,
			contactPerson: (data.contactPerson ?? '').trim(),
			phone: (data.phone ?? '').trim(),
			address: (data.address ?? '').trim(),
			notes: (data.notes ?? '').trim()
		};

		await db
			.update(trucker)
			.set({
				name: next.name,
				contactPerson: next.contactPerson,
				phone: next.phone,
				address: next.address,
				notes: next.notes,
				updatedAt: new Date()
			})
			.where(eq(trucker.id, id));

		// Rename the trucks that reference the old name.
		if (name !== existing.name) {
			await db.update(truck).set({ trucker: name }).where(eq(truck.trucker, existing.name));
		}

		return next;
	}

	static async delete(id: string): Promise<void> {
		const existing = await this.getById(id);
		if (!existing) throw new Error('Trucker not found.');

		const [inUse] = await db
			.select({ id: truck.id })
			.from(truck)
			.where(eq(truck.trucker, existing.name))
			.limit(1);

		if (inUse) {
			throw new Error('This trucker is still assigned to one or more trucks.');
		}

		await db.delete(trucker).where(eq(trucker.id, id));
	}

	/**
	 * Ensure a trucker with this name exists, creating a bare record if not.
	 * Used after saving a truck with a typed-in trucker name.
	 */
	static async ensure(name: string): Promise<string | null> {
		const trimmed = name.trim();
		if (!trimmed) return null;

		const [existing] = await db
			.select({ id: trucker.id })
			.from(trucker)
			.where(eq(trucker.name, trimmed))
			.limit(1);
		if (existing) return existing.id;

		const id = randomUUID();
		try {
			await db.insert(trucker).values({
				id,
				name: trimmed,
				contactPerson: '',
				phone: '',
				address: '',
				notes: ''
			});
			return id;
		} catch {
			// Race with another insert — fetch again.
			const [row] = await db
				.select({ id: trucker.id })
				.from(trucker)
				.where(eq(trucker.name, trimmed))
				.limit(1);
			return row?.id ?? null;
		}
	}
}
