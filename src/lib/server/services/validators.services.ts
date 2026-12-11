import { db } from '#lib/server/db/index.ts';
import { user, farm, farmValidator } from '#lib/server/db/schema.ts';
import { eq, sql } from 'drizzle-orm';
import type { Account } from '#lib/types/accounts.ts';
import type { Farm, ValidatorAccount } from '#lib/types/farms.ts';

type UserRow = typeof user.$inferSelect;

function toAccount(r: UserRow): Account {
	return {
		id: r.id,
		name: r.name,
		first: r.first ?? '',
		middle: r.middle ?? '',
		last: r.last ?? '',
		email: r.email,
		role: r.role ?? 'User',
		emailVerified: r.emailVerified,
		image: r.image,
		createdAt: r.createdAt,
		updatedAt: r.updatedAt
	};
}

export class ValidatorService {
	static async getValidators(): Promise<ValidatorAccount[]> {
		const rows = await db
			.select({ u: user, f: farm })
			.from(user)
			.leftJoin(farmValidator, eq(farmValidator.userId, user.id))
			.leftJoin(farm, eq(farm.id, farmValidator.farmId))
			.where(sql`lower(${user.role}) = 'validator'`)
			.orderBy(user.name);

		return rows.map(({ u, f }) => ({
			...toAccount(u),
			farm: f
				? {
						farmId: f.id,
						farmName: f.name,
						farmCode: f.code,
						farmType: f.type
					}
				: null
		}));
	}

	static async getAllFarms(): Promise<Farm[]> {
		const farms = await db.select().from(farm).orderBy(farm.name);

		const counts = await db
			.select({
				farmId: farmValidator.farmId,
				count: sql<number>`count(*)`.mapWith(Number)
			})
			.from(farmValidator)
			.groupBy(farmValidator.farmId);

		const byFarm = new Map(counts.map((c) => [c.farmId, c.count]));

		return farms.map((f) => ({
			id: f.id,
			name: f.name,
			code: f.code,
			address: f.address,
			type: f.type,
			staff: f.staff,
			brooding: f.brooding,
			volume: f.volume,
			particularsMemoryId: f.particularsMemoryId,
			validatorCount: byFarm.get(f.id) ?? 0
		}));
	}

	static async setValidatorFarm(userId: string, farmId: string | null): Promise<void> {
		const [v] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
		if (!v) throw new Error('Account not found.');
		if ((v.role ?? '').toLowerCase() !== 'validator') {
			throw new Error('That account is not a validator.');
		}

		if (farmId) {
			const [f] = await db.select({ id: farm.id }).from(farm).where(eq(farm.id, farmId)).limit(1);
			if (!f) throw new Error('Farm not found.');
		}

		await db.transaction(async (tx) => {
			await tx.delete(farmValidator).where(eq(farmValidator.userId, userId));
			if (farmId) {
				await tx.insert(farmValidator).values({
					id: crypto.randomUUID(),
					userId,
					farmId
				});
			}
		});
	}
}
