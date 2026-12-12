import { ORIGIN, BETTER_AUTH_SECRET } from '$app/env/private';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db/index.ts';

const isDev = import.meta.env.DEV;

export const auth = betterAuth({
	// Production: fixed origin. Dev: inferred from each request.
	baseURL: isDev ? undefined : ORIGIN,
	trustedOrigins: isDev
		? [
				'http://localhost:5173',
				'http://192.168.1.23:5173', // replace with your real LAN IP
				'https://honey-interstation-ugly.ngrok-free.dev',
				'https://pmcdev.sys4dev.site'
			]
		: [ORIGIN],
	secret: BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'mysql' }),
	emailAndPassword: { enabled: true },
	plugins: [
		sveltekitCookies(getRequestEvent) // must be the last plugin
	],
	user: {
		additionalFields: {
			role: {
				type: 'string',
				defaultValue: 'User',
				required: false,
				input: false
			}
		}
	},
	session: {
		// Option A: Increase the freshness window (e.g., 7 days in seconds)
		freshAge: 60 * 60 * 24 * 7
	}
});
