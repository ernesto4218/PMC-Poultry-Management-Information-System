import { createAuthClient } from 'better-auth/svelte';

// No baseURL: requests go to whatever origin the page is served from
// (localhost, LAN IP, or ngrok), so login works on all of them.
export const authClient = createAuthClient();
