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

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlCompact = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
	notation: 'compact',
	maximumFractionDigits: 1
});

export function formatMoney(ms?: number | null): string {
	const n = Number(ms ?? 0);
	return brl.format(Number.isFinite(n) ? n : 0);
}

export function formatMoneyCompact(ms?: number | null): string {
	const n = Number(ms ?? 0);
	if (!Number.isFinite(n)) return 'R$ 0';
	return Math.abs(n) >= 100000 ? brlCompact.format(n) : brl.format(n);
}

export function formatNumber(n?: number | null): string {
	return new Intl.NumberFormat('pt-BR').format(Number(n ?? 0));
}

export function formatPercent(n?: number | null): string {
	const v = Number(n ?? 0);
	const rounded = Math.round(v * 10) / 10;
	return `${rounded.toLocaleString('pt-BR')}%`;
}

/** Horas totais de validade: durationHours > 0 tem prioridade; senão durationDays * 24. 0 = lifetime. */
export function effectiveHours(days?: number | null, hours?: number | null): number {
	const h = Math.max(0, Math.floor(Number(hours ?? 0) || 0));
	if (h > 0) return h;
	return Math.max(0, Math.floor(Number(days ?? 0) || 0)) * 24;
}

export function formatDuration(days?: number | null, hours?: number | null): string {
	const h = Math.max(0, Math.floor(Number(hours ?? 0) || 0));
	const d = Math.max(0, Math.floor(Number(days ?? 0) || 0));
	if (h > 0) {
		if (h % 24 === 0) {
			const dd = h / 24;
			return dd === 1 ? '1 dia' : `${dd} dias`;
		}
		return h === 1 ? '1 hora' : `${h} horas`;
	}
	if (!d) return 'Lifetime';
	return d === 1 ? '1 dia' : `${d} dias`;
}

export function formatDate(ms?: number | null): string {
	if (!ms) return '—';
	return new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatDay(ms?: number | null): string {
	if (!ms) return '—';
	return new Date(ms).toLocaleDateString('pt-BR');
}

export function formatShortDay(ms?: number | null): string {
	if (!ms) return '—';
	return new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export function formatRelative(ms?: number | null): string {
	if (!ms) return '—';
	const diff = Date.now() - ms;
	const min = Math.floor(diff / 60000);
	if (min < 1) return 'agora';
	if (min < 60) return `${min} min atrás`;
	const h = Math.floor(min / 60);
	if (h < 24) return `${h}h atrás`;
	const d = Math.floor(h / 24);
	if (d < 30) return `${d}d atrás`;
	return formatDay(ms);
}

export function statusClass(status?: string | null): string {
	switch (status) {
		case 'active':
		case 'paid':
		case 'ok':
		case 'received':
			return 'border-emerald-200 bg-emerald-50 text-emerald-700';
		case 'unused':
		case 'available':
			return 'border-violet-200 bg-violet-50 text-violet-700';
		case 'awaiting_activation':
			return 'border-sky-200 bg-sky-50 text-sky-700';
		case 'pending':
		case 'pending_payment':
			return 'border-amber-200 bg-amber-50 text-amber-700';
		case 'expired':
			return 'border-orange-200 bg-orange-50 text-orange-700';
		case 'revoked':
		case 'cancelled':
		case 'failed':
			return 'border-red-200 bg-red-50 text-red-700';
		default:
			return 'border-slate-200 bg-slate-50 text-slate-600';
	}
}

export function statusLabel(status?: string | null, kind?: 'order' | 'sale' | 'key' | 'client'): string {
	switch (status) {
		case 'active':
			return kind === 'key' ? 'Ativa' : 'Ativo';
		case 'unused':
			return 'Não usada';
		case 'expired':
			return 'Expirada';
		case 'revoked':
			return 'Revogada';
		case 'awaiting_activation':
			return 'Aguardando ativação';
		case 'pending':
			return kind === 'order' ? 'Aguardando PIX' : 'Pendente';
		case 'paid':
			return kind === 'order' ? 'Pago' : 'Recebido';
		case 'cancelled':
			return 'Cancelado';
		case 'ok':
			return 'Sucesso';
		default:
			return status || '—';
	}
}

export function paymentMethodLabel(method?: string | null): string {
	switch (method) {
		case 'pix':
			return 'PIX';
		case 'cash':
			return 'Dinheiro';
		case 'card':
			return 'Cartão';
		case 'transfer':
			return 'Transferência';
		case 'other':
			return 'Outro';
		default:
			return method || '—';
	}
}

export function initials(email?: string | null): string {
	const s = (email || 'A').split('@')[0].replace(/[^a-zA-Z0-9]/g, ' ');
	const parts = s.split(/\s+/).filter(Boolean);
	if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
	return s.slice(0, 2).toUpperCase() || 'A';
}

export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
	const esc = (v: string | number) => {
		const s = String(v ?? '');
		return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n');
	const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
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
