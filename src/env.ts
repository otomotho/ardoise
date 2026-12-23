import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	PUBLIC_POCKETBASE_URL: {
		public: true,
		description:
			'URL du serveur PocketBase. Vide = même origine que la page (cas du serveur qui sert le front).',
		schema: (value) => value ?? ''
	}
});
