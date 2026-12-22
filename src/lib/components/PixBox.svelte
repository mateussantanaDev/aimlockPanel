<script lang="ts">
	import * as QRCode from 'qrcode';
	import Icon from './Icon.svelte';
	import { copyText, formatMoney, formatDate } from '#lib/api';

	let {
		payload = '',
		amount = 0,
		txid = '',
		expiresAt = null,
		showCopy = true
	}: {
		payload?: string | null;
		amount?: number;
		txid?: string | null;
		expiresAt?: number | null;
		showCopy?: boolean;
	} = $props();

	let qr = $state('');
	let copied = $state(false);
	let copyError = $state('');

	$effect(() => {
		const p = payload || '';
		if (!p) {
			qr = '';
			return;
		}
		let alive = true;
		QRCode.toDataURL(p, { width: 280, margin: 1, color: { dark: '#2e1065', light: '#ffffff' } })
			.then((url) => {
				if (alive) qr = url;
			})
			.catch(() => {
				if (alive) qr = '';
			});
		return () => {
			alive = false;
		};
	});

	async function copyPayload() {
		if (!payload) return;
		copyError = '';
		copied = false;
		try {
			await copyText(payload);
			copied = true;
			setTimeout(() => (copied = false), 2500);
		} catch {
			copyError = 'Não foi possível copiar automaticamente. Selecione o código manualmente.';
		}
	}
</script>

{#if !payload}
	<div class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
		PIX ainda não configurado pelo administrador. O pedido ficou registrado como pendente e o código PIX aparecerá aqui assim que a chave PIX for cadastrada em Configurações.
	</div>
{:else}
	<div class="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-start">
		<div class="mx-auto flex w-fit flex-col items-center rounded-2xl border border-violet-100 bg-[#0d1016] p-3 shadow-[0_16px_35px_-24px_rgba(76,29,149,0.45)]">
			{#if qr}
				<img src={qr} alt="QR Code PIX" class="h-[210px] w-[210px] rounded-xl" />
			{:else}
				<div class="flex h-[210px] w-[210px] items-center justify-center rounded-xl bg-violet-50 text-xs text-violet-400">
					Gerando QR Code…
				</div>
			{/if}
			<div class="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-violet-400">
				<Icon name="qr" size={13} /> QR Code PIX
			</div>
		</div>
		<div class="space-y-3">
			<div class="rounded-2xl bg-violet-50/70 p-3.5">
				<div class="text-[11px] font-bold uppercase tracking-wide text-violet-500">Valor a pagar</div>
				<div class="mt-1 text-2xl font-extrabold tracking-tight text-[#f0e9ff]">{formatMoney(amount)}</div>
				{#if txid}
					<div class="mt-1 font-mono text-[11px] text-slate-500">TXID: {txid}</div>
				{/if}
				{#if expiresAt}
					<div class="mt-1 text-[11px] text-slate-500">Validade exibida do pedido: {formatDate(expiresAt)} · confirmamos após o pagamento</div>
				{/if}
			</div>
			{#if showCopy}
				<div>
					<div class="label">PIX copia e cola</div>
					<div class="max-h-28 overflow-y-auto break-all rounded-xl border border-violet-100 bg-[#0f1218] p-3 font-mono text-[11px] leading-relaxed text-slate-600 select-all">
						{payload}
					</div>
					<button type="button" onclick={copyPayload} class="btn-primary mt-2 w-full">
						<Icon name={copied ? 'check' : 'copy'} size={16} />
						{copied ? 'Código copiado!' : 'Copiar código PIX'}
					</button>
					{#if copyError}
						<p class="mt-2 text-xs text-red-600">{copyError}</p>
					{/if}
				</div>
			{/if}
			<p class="text-[11px] leading-relaxed text-slate-400">
				Abra o app do seu banco, escolha pagar com PIX (QR Code ou copia e cola). Após o pagamento, o administrador confirma e suas keys são liberadas automaticamente.
			</p>
		</div>
	</div>
{/if}
