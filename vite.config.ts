import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

const git = (cmd: string) => {
	try {
		return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] })
			.toString()
			.trim();
	} catch {
		return '';
	}
};

const BASE = '1.0'; // only change this for major/minor bumps

// A shallow clone only has the latest commit, so the count would always be 1.
const isShallow = git('rev-parse --is-shallow-repository') === 'true';
const count = git('rev-list --count HEAD');
const today = new Date().toISOString().slice(0, 10).replaceAll('-', '');

const version =
	process.env.APP_VERSION || // optional manual override
	(count && !isShallow ? `${BASE}.${count}` : `${BASE}.${today}`);
const commit = git('rev-parse --short HEAD') || 'dev';

export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(version),
		__APP_COMMIT__: JSON.stringify(commit)
	},
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
			// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
			// See https://svelte.dev/docs/kit/adapters for more information about adapters.
			adapter: adapter()
		})
	],
	server: {
		host: true,
		allowedHosts: ['pmcdev.sys4dev.site']
	}
});
