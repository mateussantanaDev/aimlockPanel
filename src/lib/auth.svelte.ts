import {
	onAuthStateChanged,
	signInWithEmailAndPassword,
	signOut,
	type User
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { auth, functions } from './firebase';

export interface WhoAmI {
	uid: string;
	email: string | null;
	role: 'admin' | 'reseller' | 'none' | string;
	active: boolean;
}

class AuthState {
	user = $state<User | null>(null);
	role = $state<string>('none');
	email = $state<string | null>(null);
	loading = $state(true);
	error = $state('');
	private initialized = false;

	init() {
		if (this.initialized) return;
		this.initialized = true;
		onAuthStateChanged(auth, async (u) => {
			this.user = u;
			this.error = '';
			if (!u) {
				this.role = 'none';
				this.email = null;
				this.loading = false;
				return;
			}
			this.loading = true;
			try {
				const who = httpsCallable<Record<string, never>, WhoAmI>(functions, 'whoami');
				const r = await who({});
				this.role = r.data.role;
				this.email = r.data.email;
				if (r.data.role !== 'admin' && r.data.role !== 'reseller') {
					this.error = 'Sua conta não possui acesso ao painel.';
				}
			} catch (e: any) {
				this.role = 'none';
				this.error = e?.message || 'Falha ao consultar permissões.';
			} finally {
				this.loading = false;
			}
		});
	}

	async login(email: string, password: string) {
		this.error = '';
		await signInWithEmailAndPassword(auth, email, password);
	}

	async logout() {
		await signOut(auth);
	}
}

export const authState = new AuthState();
