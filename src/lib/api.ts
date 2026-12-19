import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

export async function callFn<T = any>(name: string, data: Record<string, any> = {}): Promise<T> {
	const fn = httpsCallable<Record<string, any>, T>(functions, name);
	try {
		const result = await fn(data);
		return result.data;
	} catch (e: any) {
		const code = e?.code ? String(e.code).replace('functions/', '') : '';
		const msg = e?.message || 'Erro ao chamar o servidor.';
		throw new Error(code ? `${msg}` : msg);
	}
}

export function formatDate(ms?: number | null): string {
	if (!ms) return '—';
	return new Date(ms).toLocaleString('pt-BR');
}

export function formatDay(ms?: number | null): string {
	if (!ms) return '—';
	return new Date(ms).toLocaleDateString('pt-BR');
}

export function statusClass(status?: string | null): string {
	switch (status) {
		case 'active':
			return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
		case 'unused':
			return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
		case 'expired':
			return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
		case 'revoked':
			return 'bg-red-500/15 text-red-300 border-red-500/30';
		default:
			return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
	}
}

export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
	const esc = (v: string | number) => {
		const s = String(v ?? '');
		return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
	const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}

export async function copyText(text: string) {
	if (navigator.clipboard?.writeText) {
		await navigator.clipboard.writeText(text);
		return;
	}
	const ta = document.createElement('textarea');
	ta.value = text;
	document.body.appendChild(ta);
	ta.select();
	document.execCommand('copy');
	ta.remove();
}
