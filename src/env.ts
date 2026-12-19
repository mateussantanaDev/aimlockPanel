import { defineEnvVars } from '@sveltejs/kit/env';

// SvelteKit 3: variáveis públicas precisam ser declaradas aqui e são importadas de $app/env/public.
// Todas são valores públicos do Firebase Web App (não são segredos).
export const variables = defineEnvVars({
	PUBLIC_FIREBASE_API_KEY: { public: true, static: true },
	PUBLIC_FIREBASE_AUTH_DOMAIN: { public: true, static: true },
	PUBLIC_FIREBASE_PROJECT_ID: { public: true, static: true },
	PUBLIC_FIREBASE_STORAGE_BUCKET: { public: true, static: true },
	PUBLIC_FIREBASE_MESSAGING_SENDER_ID: { public: true, static: true },
	PUBLIC_FIREBASE_APP_ID: { public: true, static: true },
	PUBLIC_FUNCTIONS_REGION: { public: true, static: true, schema: (v) => v || 'us-central1' },
	PUBLIC_USE_EMULATORS: { public: true, static: true, schema: (v) => v || 'false' },
	PUBLIC_AUTH_EMULATOR_URL: { public: true, static: true, schema: (v) => v || 'http://127.0.0.1:9099' },
	PUBLIC_FUNCTIONS_EMULATOR_HOST: { public: true, static: true, schema: (v) => v || '127.0.0.1:5001' }
});
