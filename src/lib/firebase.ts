import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import {
	PUBLIC_FIREBASE_API_KEY,
	PUBLIC_FIREBASE_AUTH_DOMAIN,
	PUBLIC_FIREBASE_PROJECT_ID,
	PUBLIC_FIREBASE_STORAGE_BUCKET,
	PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
	PUBLIC_FIREBASE_APP_ID,
	PUBLIC_FUNCTIONS_REGION,
	PUBLIC_USE_EMULATORS,
	PUBLIC_AUTH_EMULATOR_URL,
	PUBLIC_FUNCTIONS_EMULATOR_HOST
} from '$app/env/public';

const firebaseConfig = {
	apiKey: PUBLIC_FIREBASE_API_KEY,
	authDomain: PUBLIC_FIREBASE_AUTH_DOMAIN,
	projectId: PUBLIC_FIREBASE_PROJECT_ID,
	storageBucket: PUBLIC_FIREBASE_STORAGE_BUCKET,
	messagingSenderId: PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
	appId: PUBLIC_FIREBASE_APP_ID
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const functions = getFunctions(app, PUBLIC_FUNCTIONS_REGION || 'us-central1');

if (PUBLIC_USE_EMULATORS === 'true') {
	connectAuthEmulator(auth, PUBLIC_AUTH_EMULATOR_URL || 'http://127.0.0.1:9099', {
		disableWarnings: true
	});
	connectFunctionsEmulator(
		functions,
		(PUBLIC_FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001').split(':')[0],
		parseInt((PUBLIC_FUNCTIONS_EMULATOR_HOST || '127.0.0.1:5001').split(':')[1] || '5001', 10)
	);
}
