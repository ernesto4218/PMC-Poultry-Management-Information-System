export const userRoles = ['Admin', 'Manager', 'User', 'Validator'] as const;
export const DEF_PASS = '@OMGPMC2027';
export const DEF_EMAIL_EXT = '@putingmanokcorp.com';
export type UserRole = (typeof userRoles)[number];

export type Account = {
	id: string;
	name: string;
	first: string;
	middle: string;
	last: string;
	email: string;
	role: string;
	emailVerified: boolean;
	image: string | null;
	createdAt: Date | string;
	updatedAt: Date | string;
};

export type AccountForm = {
	first: string;
	middle: string;
	last: string;
	email: string;
	password: string;
	role: string;
};

export function emptyAccountForm(): AccountForm {
	return { first: '', middle: '', last: '', email: '', password: DEF_PASS, role: 'User' };
}

/** Joins the name parts into the single `name` column value. */
export function buildFullName(first: string, middle: string, last: string): string {
	return [first, middle, last]
		.map((s) => s.trim())
		.filter(Boolean)
		.join(' ');
}

function slugifyName(s: string): string {
	return s
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '');
}

/** firstname.lastname@pmc.com, or '' until both first and last are filled in */
export function buildEmail(first: string, last: string, ext: string = DEF_EMAIL_EXT): string {
	const f = slugifyName(first);
	const l = slugifyName(last);
	return f && l ? `${f}.${l}${ext}` : '';
}

/** Best-effort split of a full name. Only used for legacy rows with empty first/middle/last. */
export function splitName(name: string): { first: string; middle: string; last: string } {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return { first: '', middle: '', last: '' };
	if (parts.length === 1) return { first: parts[0], middle: '', last: '' };
	return {
		first: parts[0],
		middle: parts.slice(1, -1).join(' '),
		last: parts[parts.length - 1]
	};
}

export function accountToForm(a: Account): AccountForm {
	const hasParts = Boolean(a.first || a.middle || a.last);
	const names = hasParts
		? { first: a.first ?? '', middle: a.middle ?? '', last: a.last ?? '' }
		: splitName(a.name);

	return {
		...names,
		email: a.email,
		password: '',
		role: a.role ?? 'User'
	};
}

export function isAdminRole(role: string | null | undefined): boolean {
	return (role ?? '').toLowerCase() === 'admin';
}
