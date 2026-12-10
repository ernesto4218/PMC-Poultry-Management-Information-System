import { error, fail, redirect } from '@sveltejs/kit';
import { and, desc, eq, type SQL } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { checklistDraft, photo, user } from '#lib/server/db/schema.ts';
import type { ChecklistData } from '#lib/types/checklist.ts';
import type { Actions, PageServerLoad } from './$types';

// ---------------------------------------------------------------------------
// Things you may need to adjust for your app (search for "ADJUST")
// ---------------------------------------------------------------------------

/** ADJUST: where logged-out visitors are sent. */
const LOGIN_PATH = '/login';

/** ADJUST: who can see and edit everyone's submissions. Everyone else only sees their own. */
function isAdmin(u: unknown) {
	return (u as { role?: string }).role === 'admin';
}

// ---------------------------------------------------------------------------

const STATUSES = ['all', 'draft', 'submitted'] as const;
type StatusFilter = (typeof STATUSES)[number];

const METRIC_KEYS = [
	'equipment',
	'environment',
	'chicken_health',
	'surroundings',
	'farm_cleanliness'
] as const;
const HEADER_KEYS = [
	'farm',
	'chick_in_date',
	'checklist_day',
	'validated_by',
	'date_of_visit'
] as const;
const SEGREGATION_KEYS = ['weight', 'heads', 'perc_percent', 'sampling'] as const;

const CHECK = '✓';
const WRONG = '✗';
const PASS_VALUES = new Set([
	'✓',
	'✔',
	'☑',
	'check',
	'checked',
	'y',
	'yes',
	'pass',
	'passed',
	'true',
	'1'
]);
const FAIL_VALUES = new Set([
	'✗',
	'✘',
	'x',
	'❌',
	'wrong',
	'n',
	'no',
	'fail',
	'failed',
	'not passed',
	'false',
	'0'
]);

function markOf(v: unknown): typeof CHECK | typeof WRONG | null {
	const s = String(v ?? '')
		.trim()
		.toLowerCase();
	if (PASS_VALUES.has(s)) return CHECK;
	if (FAIL_VALUES.has(s)) return WRONG;
	return null;
}

function clean(v: unknown, max = 1000): string | null {
	const s = (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
	return s === '' ? null : s;
}

function currentUser(locals: App.Locals) {
	const u = locals.user;
	if (!u) redirect(302, LOGIN_PATH);
	return u;
}

// One select shape for both the list and the detail view
const columns = {
	id: checklistDraft.id,
	photoId: checklistDraft.photoId,
	ownerId: checklistDraft.userId,
	status: checklistDraft.status,
	extractionStatus: checklistDraft.extractionStatus,
	data: checklistDraft.data,
	errors: checklistDraft.errors,
	createdAt: checklistDraft.createdAt,
	updatedAt: checklistDraft.updatedAt,
	address: photo.address,
	capturedAt: photo.capturedAt,
	// ADJUST: use the column names your `user` table really has
	ownerName: user.name,
	ownerEmail: user.email
};

function baseQuery() {
	return db
		.select(columns)
		.from(checklistDraft)
		.innerJoin(photo, eq(photo.id, checklistDraft.photoId))
		.innerJoin(user, eq(user.id, checklistDraft.userId));
}

async function getSubmission(id: string) {
	const [row] = await baseQuery().where(eq(checklistDraft.id, id)).limit(1);
	return row ?? null;
}

/** Small numbers for the list so we don't send every checklist to the browser. */
function summarize(data: ChecklistData | null) {
	const d = (data ?? {}) as Record<string, any>;
	const rows = METRIC_KEYS.flatMap((k) => (d[k] ?? []) as { pass?: unknown }[]);
	let passed = 0;
	let notPassed = 0;
	for (const r of rows) {
		const m = markOf(r.pass);
		if (m === CHECK) passed++;
		else if (m === WRONG) notPassed++;
	}
	return {
		farm: (d.header?.farm as string | null) ?? null,
		dateOfVisit: (d.header?.date_of_visit as string | null) ?? null,
		checklistDay: (d.header?.checklist_day as string | null) ?? null,
		total: rows.length,
		passed,
		notPassed
	};
}

/**
 * Applies edits onto the saved checklist. Only the known editable fields are copied
 * across, so the browser can't add keys, rename metrics or change the structure.
 */
function mergeEdits(existing: ChecklistData, incoming: unknown): ChecklistData {
	const inc = (incoming ?? {}) as Record<string, any>;
	const out = structuredClone(existing) as Record<string, any>;

	out.header ??= {};
	for (const key of HEADER_KEYS) out.header[key] = clean(inc.header?.[key], 200);

	for (const key of METRIC_KEYS) {
		(out[key] ?? []).forEach((row: any, i: number) => {
			const r = inc[key]?.[i];
			if (!r) return;
			row.pass = markOf(r.pass);
			row.actual_remarks = clean(r.actual_remarks, 500);
		});
	}

	(out.segregation ?? []).forEach((row: any, i: number) => {
		const r = inc.segregation?.[i];
		if (!r) return;
		for (const key of SEGREGATION_KEYS) row[key] = clean(r[key], 100);
	});

	for (const col of ['left_column', 'right_column']) {
		(out.building_concerns?.[col] ?? []).forEach((row: any, i: number) => {
			const r = inc.building_concerns?.[col]?.[i];
			if (!r) return;
			row.concern_and_urgency = clean(r.concern_and_urgency, 500);
			row.action = clean(r.action, 500);
		});
	}

	out.others = clean(inc.others, 5000);
	out.actions = clean(inc.actions, 5000);

	return out as ChecklistData;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const me = currentUser(locals);
	const admin = isAdmin(me);

	const statusParam = url.searchParams.get('status');
	const status: StatusFilter = STATUSES.includes(statusParam as StatusFilter)
		? (statusParam as StatusFilter)
		: 'all';

	const conditions: SQL[] = [];
	if (!admin) conditions.push(eq(checklistDraft.userId, me.id));
	if (status !== 'all') conditions.push(eq(checklistDraft.status, status));

	const rows = await baseQuery()
		.where(and(...conditions))
		.orderBy(desc(checklistDraft.updatedAt))
		.limit(300);

	const items = rows.map(({ data, errors, ...rest }) => ({
		...rest,
		issues: errors?.length ?? 0,
		summary: summarize(data)
	}));

	// Detail view: loaded separately so it works even if the row is outside the current filter
	let selected = null;
	const id = url.searchParams.get('id');
	if (id) {
		const row = await getSubmission(id);
		if (!row || (!admin && row.ownerId !== me.id)) error(404, 'Submission not found');
		selected = { ...row, canEdit: true };
	}

	return {
		isAdmin: admin,
		status,
		items,
		selected,
		mode:
			selected && url.searchParams.get('mode') === 'edit' ? ('edit' as const) : ('view' as const)
	};
};

export const actions: Actions = {
	update: async ({ request, locals, params }) => {
		const me = currentUser(locals);
		const form = await request.formData();

		const id = String(form.get('id') ?? '');
		const raw = String(form.get('data') ?? '');

		const row = await getSubmission(id);
		if (!row || (!isAdmin(me) && row.ownerId !== me.id)) {
			return fail(404, { error: 'Submission not found.' });
		}
		if (!row.data) return fail(400, { error: 'This submission has no checklist data to edit.' });
		if (raw.length > 200_000) return fail(413, { error: 'That edit is too large.' });

		let parsed: unknown;
		try {
			parsed = JSON.parse(raw);
		} catch {
			return fail(400, { error: 'Could not read your changes. Please try again.' });
		}

		const next = mergeEdits(row.data, parsed);

		// Same update as ChecklistDraftService.updateData, but authorised above
		// (owner or admin) so admins can fix other people's submissions.
		await db
			.update(checklistDraft)
			.set({ data: next, updatedAt: new Date() })
			.where(eq(checklistDraft.id, row.id));

		redirect(303, `/validator/submissions/${params.id}/review?saved=1`);
	}
};
