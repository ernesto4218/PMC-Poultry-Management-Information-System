// src/lib/rbac.ts
// All RBAC rules + matching helpers. account.ts stays untouched.

import { userRoles, type UserRole } from './types/accounts';

/**
 * hooks.server.ts referenced 'Moderator' and 'Author', but they are NOT in
 * userRoles = ['Admin','Manager','User','Validator'].
 * Map them here instead of editing account.ts.
 *   → change these if your intent differs.
 */
export const roleAliases: Record<string, UserRole> = {
	Moderator: 'Manager',
	Author: 'Validator'
};

export type RouteRule = {
	route: string;
	allowedRoles: readonly string[]; // aliases allowed
	methods?: readonly string[]; // optional per-method rules
};

export const apiRules: RouteRule[] = [
	{ route: '/api/admin', allowedRoles: ['Admin'] },
	{ route: '/api/moderator', allowedRoles: ['Admin', 'Manager'] },
	{ route: '/api/posts/create', allowedRoles: ['Admin', 'Manager', 'Validator'] },
	{ route: '/api/posts', allowedRoles: ['Admin'] },
	{ route: '/api/chick-batches', allowedRoles: ['Admin'] },
	{ route: '/api/chick-medicine', allowedRoles: ['Admin'] },
	{ route: '/api/farms', allowedRoles: ['Admin'] },
	{ route: '/api/products', allowedRoles: ['Admin'] },
	{ route: '/api/standard', allowedRoles: ['Admin'] },
	{ route: '/api/suppliers', allowedRoles: ['Admin'] },
	{ route: '/api/budget-reports', allowedRoles: ['Admin'] },
	{ route: '/api/medication-memory', allowedRoles: ['Admin'] },
	{ route: '/api/medication-report', allowedRoles: ['Admin'] },
	{ route: '/api/particulars-memory', allowedRoles: ['Admin'] },
	{ route: '/api/particulars', allowedRoles: ['Admin'] }
];

export const pageRules: RouteRule[] = [
	{ route: '/admin', allowedRoles: ['Admin'] },
	{ route: '/manager', allowedRoles: ['Admin', 'Manager'] },
	{ route: '/validator', allowedRoles: ['Validator', 'Admin'] }
];

// Pre-sort once, longest prefix first → specific rules win over broad ones.
const byLength = (a: RouteRule, b: RouteRule) => b.route.length - a.route.length;
const sortedApi = [...apiRules].sort(byLength);
const sortedPage = [...pageRules].sort(byLength);

function pathMatches(rulePath: string, pathname: string): boolean {
	// trailing slash prevents /api/admin matching /api/administrator
	return pathname === rulePath || pathname.startsWith(rulePath + '/');
}

function methodMatches(rule: RouteRule, method?: string): boolean {
	return !rule.methods || !method || rule.methods.includes(method);
}

export function matchApiRule(pathname: string, method?: string): RouteRule | undefined {
	return sortedApi.find((r) => pathMatches(r.route, pathname) && methodMatches(r, method));
}

export function matchPageRule(pathname: string): RouteRule | undefined {
	return sortedPage.find((r) => pathMatches(r.route, pathname));
}

/** Resolve aliases + reject anything not in userRoles (fail-closed). */
export function normalizeRole(role: string | null | undefined): UserRole | null {
	if (!role) return null;
	const candidate = roleAliases[role] ?? role;
	return (userRoles as readonly string[]).includes(candidate) ? (candidate as UserRole) : null;
}

export function hasAnyRole(role: string | null | undefined, allowed: readonly string[]): boolean {
	const current = normalizeRole(role);
	if (!current) return false;
	return allowed.some((a) => normalizeRole(a) === current);
}
