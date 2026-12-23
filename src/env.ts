import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_POCKETBASE_URL: {
		public: true,
		description: 'URL du serveur PocketBase',
		schema: (value) => value || 'http://127.0.0.1:8090'
	}
});
