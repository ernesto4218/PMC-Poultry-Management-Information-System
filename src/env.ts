import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'The database connection string.' },
	UPLOAD_DIR: { description: 'Uploaded photos by the users directory' },
	OPENAI_API_KEY: { description: 'Open api key' },
	USE_LOCAL_TEST_PHOTO: { description: '' },
	LOCAL_TEST_PHOTO: { description: '' },
	ORIGIN: {
		description: 'The app origin (base URL), e.g. `http://localhost:5173`.'
	},
	PUBLIC_MAPBOX_TOKEN: {
		public: true
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret used to sign tokens. For production use 32 characters generated with high entropy. See [Better Auth installation](https://www.better-auth.com/docs/installation).'
	}
});
