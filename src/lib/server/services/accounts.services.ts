import { db } from '#lib/server/db/index.ts';
import { user, account } from '#lib/server/db/schema.ts';
import { eq, sql, desc } from 'drizzle-orm';
import { hashPassword } from 'better-auth/crypto';
import { buildFullName, type Account, type AccountForm } from '#lib/types/accounts.ts';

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

export class AccountService {
	static async getAllAccounts(): Promise<Account[]> {
		const rows = await db.select().from(user).orderBy(desc(user.createdAt));
		return rows.map(toAccount);
	}

	static async getAccountById(id: string): Promise<Account | null> {
		const [r] = await db.select().from(user).where(eq(user.id, id)).limit(1);
		return r ? toAccount(r) : null;
	}

	static async checkDuplicateEmail(email: string, excludeId?: string) {
		const existing = await db
			.select()
			.from(user)
			.where(sql`lower(email) = lower(${email.trim()})`);
		const filtered = excludeId ? existing.filter((u) => u.id !== excludeId) : existing;
		return { duplicateEmail: filtered.length > 0 };
	}

	static async createAccount(data: AccountForm): Promise<Account> {
		const email = data.email.trim().toLowerCase();
		const first = data.first.trim();
		const middle = data.middle.trim();
		const last = data.last.trim();
		const name = buildFullName(first, middle, last);

		if (!first) throw new Error('First name is required.');
		if (!last) throw new Error('Last name is required.');
		if (!email) throw new Error('Email is required.');
		if (!data.password || data.password.length < 8)
			throw new Error('Password must be at least 8 characters.');

		const { duplicateEmail } = await this.checkDuplicateEmail(email);
		if (duplicateEmail) throw new Error('An account with this email already exists.');

		const userId = crypto.randomUUID();
		const now = new Date();
		const role = data.role || 'User';

		// 1) create the better-auth user row
		await db.insert(user).values({
			id: userId,
			name,
			first,
			middle,
			last,
			email,
			emailVerified: false,
			image: null,
			role,
			createdAt: now,
			updatedAt: now
		});

		// 2) create the credential account (email + password) row
		//    better-auth uses `providerId = 'credential'` for email/password
		const hashed = await hashPassword(data.password);
		await db.insert(account).values({
			id: crypto.randomUUID(),
			accountId: userId,
			providerId: 'credential',
			userId,
			password: hashed,
			createdAt: now,
			updatedAt: now
		});

		return {
			id: userId,
			name,
			first,
			middle,
			last,
			email,
			role,
			emailVerified: false,
			image: null,
			createdAt: now,
			updatedAt: now
		};
	}

	static async updateAccount(
		id: string,
		data: { first?: string; middle?: string; last?: string; email?: string; role?: string }
	): Promise<Account> {
		const [existing] = await db.select().from(user).where(eq(user.id, id)).limit(1);
		if (!existing) throw new Error('Account not found.');

		const updates: Record<string, unknown> = { updatedAt: new Date() };

		// name parts: merge with what's stored, then rebuild the full name
		if (data.first !== undefined || data.middle !== undefined || data.last !== undefined) {
			const first = (data.first ?? existing.first ?? '').trim();
			const middle = (data.middle ?? existing.middle ?? '').trim();
			const last = (data.last ?? existing.last ?? '').trim();

			if (!first) throw new Error('First name cannot be empty.');
			if (!last) throw new Error('Last name cannot be empty.');

			updates.first = first;
			updates.middle = middle;
			updates.last = last;
			updates.name = buildFullName(first, middle, last);
		}

		if (data.email !== undefined) {
			const email = data.email.trim().toLowerCase();
			if (!email) throw new Error('Email cannot be empty.');
			const { duplicateEmail } = await this.checkDuplicateEmail(email, id);
			if (duplicateEmail) throw new Error('Another account with this email already exists.');

			// if the email changed, reset verification
			if (email !== existing.email.toLowerCase()) {
				updates.email = email;
				updates.emailVerified = false;
			}
		}

		if (data.role !== undefined) updates.role = data.role;

		await db.update(user).set(updates).where(eq(user.id, id));

		const [updated] = await db.select().from(user).where(eq(user.id, id)).limit(1);
		return toAccount(updated);
	}

	static async deleteAccount(id: string): Promise<void> {
		const [existing] = await db.select().from(user).where(eq(user.id, id)).limit(1);
		if (!existing) throw new Error('Account not found.');
		// sessions + accounts cascade per your schema
		await db.delete(user).where(eq(user.id, id));
	}
}
