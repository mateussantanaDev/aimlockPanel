<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';

	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');
	let success = $state('');
	let maintenanceMode = $state(false);
	let minimumLoaderVersion = $state('1.0.0');
	let currentRelease = $state('');
	let message = $state('');
	let pixKey = $state('');
	let pixReceiverName = $state('');
	let pixCity = $state('');
	let pixExpiryMinutes = $state(60);
	let updatedAt = $state<number | null>(null);

	// SyncPay (PIX automático + webhook)
	let syncpayEnabled = $state(false);
	let syncpayClientId = $state('');
	let syncpayClientSecret = $state('');
	let syncpaySecretConfigured = $state(false);
	let syncpayWebhookConfigured = $state(false);
	let syncpayWebhookId = $state<number | null>(null);
	let syncpayWebhookUrl = $state('');
	let syncpayReady = $state(false);
	let syncpayBusy = $state(false);
	let syncpayMsg = $state('');

	function applySyncPay(sp: any) {
		syncpayEnabled = !!sp?.enabled;
		syncpayClientId = sp?.clientId ?? '';
		syncpaySecretConfigured = !!sp?.secretConfigured;
		syncpayWebhookConfigured = !!sp?.webhookConfigured;
		syncpayWebhookId = sp?.webhookId ?? null;
		syncpayWebhookUrl = sp?.webhookUrl ?? '';
		syncpayReady = !!sp?.ready;
		syncpayClientSecret = '';
	}

	async function load() {
		loading = true;
		error = '';
		try {
			const [s, sp] = await Promise.all([callFn('adminGetSettings'), callFn('adminGetSyncPaySettings')]);
			maintenanceMode = s.maintenanceMode;
			minimumLoaderVersion = s.minimumLoaderVersion;
			currentRelease = s.currentRelease ?? '';
			message = s.message ?? '';
			pixKey = s.pixKey ?? '';
			pixReceiverName = s.pixReceiverName ?? '';
			pixCity = s.pixCity ?? '';
			pixExpiryMinutes = Number(s.pixExpiryMinutes ?? 60);
			updatedAt = s.updatedAt ?? null;
			applySyncPay(sp);
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar configurações.';
		} finally {
			loading = false;
		}
	}

	async function saveSyncPayFields() {
		const payload: Record<string, any> = {
			enabled: syncpayEnabled,
			clientId: syncpayClientId
		};
		if (syncpayClientSecret.trim() !== '') payload.clientSecret = syncpayClientSecret.trim();
		const sp = await callFn('adminUpdateSyncPaySettings', payload);
		applySyncPay(sp);
		return sp;
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		saving = true;
		error = '';
		success = '';
		try {
			const s = await callFn('adminUpdateSettings', {
				maintenanceMode,
				minimumLoaderVersion,
				message,
				pixKey,
				pixReceiverName,
				pixCity,
				pixExpiryMinutes: Number(pixExpiryMinutes)
			});
			maintenanceMode = s.maintenanceMode;
			minimumLoaderVersion = s.minimumLoaderVersion;
			message = s.message ?? '';
			pixKey = s.pixKey ?? '';
			pixReceiverName = s.pixReceiverName ?? '';
			pixCity = s.pixCity ?? '';
			pixExpiryMinutes = Number(s.pixExpiryMinutes ?? 60);
			updatedAt = s.updatedAt ?? null;
			await saveSyncPayFields();
			success = 'Configurações salvas.';
		} catch (err: any) {
			error = err?.message || 'Falha ao salvar configurações.';
		} finally {
			saving = false;
		}
	}

	async function testSyncPay() {
		syncpayBusy = true;
		error = '';
		success = '';
		syncpayMsg = '';
		try {
			await saveSyncPayFields();
			const r = await callFn('adminTestSyncPayConnection');
			syncpayMsg = `Conectado: ${r.name || r.clientId || 'OK'} · status ${r.status || 'ok'}`;
			success = 'Gateway SyncPay conectado com sucesso.';
		} catch (err: any) {
			error = err?.message || 'Falha ao conectar na SyncPay.';
		} finally {
			syncpayBusy = false;
		}
	}

	async function registerSyncPayWebhook() {
		syncpayBusy = true;
		error = '';
		success = '';
		syncpayMsg = '';
		try {
			await saveSyncPayFields();
			const r = await callFn('adminRegisterSyncPayWebhook');
			if (r?.status) applySyncPay(r.status);
			const td = r?.testDelivery;
			syncpayMsg = `Webhook #${r.webhookId} criado em ${r.url}. Teste: ${td?.status ?? 'sem teste'}${td?.message ? ' - ' + td.message : ''}`;
			success = 'Webhook SyncPay registrado.';
		} catch (err: any) {
			error = err?.message || 'Falha ao registrar webhook SyncPay.';
		} finally {
			syncpayBusy = false;
		}
	}

	onMount(load);
</script>

<div class="page-wrap max-w-4xl">
	<div>
		<h1 class="page-title">Configurações</h1>
		<p class="page-sub">Gateway de pagamento (SyncPay), PIX, manutenção e versão mínima do loader.</p>
	</div>

	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	{#if loading}
		<div class="card p-8 text-center text-sm text-slate-400">Carregando configurações.</div>
	{:else}
		<form onsubmit={save} class="space-y-5">
			<section class="card p-6">
				<div class="mb-4 flex flex-wrap items-start justify-between gap-3">
					<div class="flex items-start gap-3">
						<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-400"><Icon name="card" size={19} /></div>
						<div>
							<h2 class="text-base font-extrabold tracking-tight text-slate-900">Gateway SyncPay (PIX automático)</h2>
							<p class="mt-0.5 max-w-2xl text-xs text-slate-400">
								Gera a cobrança PIX no gateway para cada pedido do revendedor. Quando o pagamento é confirmado pelo webhook assinado, o pedido é marcado como pago e as keys são geradas automaticamente para o revendedor.
							</p>
						</div>
					</div>
					<div class="flex flex-wrap items-center gap-2">
						<span class="badge {syncpayReady ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}">
							{syncpayReady ? 'Configurado' : 'Não configurado'}
						</span>
						<span class="badge {syncpayWebhookConfigured ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}">
							{syncpayWebhookConfigured ? 'Webhook OK' : 'Webhook pendente'}
						</span>
					</div>
				</div>

				<div class="grid gap-4 sm:grid-cols-2">
					<label class="flex items-center gap-3 rounded-2xl border border-violet-100 bg-[#0f1218] px-4 py-3.5 text-sm font-semibold text-slate-700 sm:col-span-2">
						<input type="checkbox" bind:checked={syncpayEnabled} class="h-4 w-4 accent-violet-600" />
						Ativar SyncPay para gerar cobranças PIX e liberar keys automaticamente
					</label>
					<label class="block">
						<span class="label">Client ID (público)</span>
						<input type="text" bind:value={syncpayClientId} maxlength="120" placeholder="client_id da sua chave SyncPay" class="input" autocomplete="off" />
					</label>
					<label class="block">
						<span class="label">Client Secret {syncpaySecretConfigured ? '(já configurado - deixe em branco para manter)' : ''}</span>
						<input type="password" bind:value={syncpayClientSecret} maxlength="200" placeholder={syncpaySecretConfigured ? '•••••••••••• (salvo no servidor)' : 'client_secret da sua chave SyncPay'} class="input" autocomplete="new-password" />
						<span class="mt-1 block text-[11px] text-slate-400">O Client Secret fica salvo apenas no servidor (Firestore privado), nunca é exibido no navegador.</span>
					</label>
					<div class="sm:col-span-2 rounded-2xl border border-violet-100 bg-[#0f1218] p-4 text-xs text-slate-400">
						<div class="font-bold text-slate-700">Webhook de confirmação (evento transaction)</div>
						<div class="mt-1 break-all font-mono text-[11px] text-slate-500">
							{syncpayWebhookUrl || 'https://us-central1-precision-b22d5.cloudfunctions.net/syncpayWebhook'}
						</div>
						{#if syncpayWebhookConfigured}
							<div class="mt-1 text-[11px] text-emerald-300">Webhook registrado na SyncPay{syncpayWebhookId ? ` (#${syncpayWebhookId})` : ''}. Validade da assinatura HMAC-SHA256 ativa.</div>
						{:else}
							<div class="mt-1 text-[11px] text-amber-300">Salve as credenciais e clique em "Registrar webhook" para ativar a confirmação automática.</div>
						{/if}
						{#if syncpayMsg}
							<div class="mt-2 rounded-xl bg-violet-50 px-3 py-2 text-[11px] font-semibold text-violet-300">{syncpayMsg}</div>
						{/if}
					</div>
				</div>

				<div class="mt-4 flex flex-wrap gap-2">
					<button type="button" onclick={testSyncPay} disabled={syncpayBusy} class="btn-secondary">
						<Icon name="activity" size={15} /> Testar conexão
					</button>
					<button type="button" onclick={registerSyncPayWebhook} disabled={syncpayBusy} class="btn-soft">
						<Icon name="sparkles" size={15} /> Registrar webhook
					</button>
				</div>
			</section>

			<section class="card p-6">
				<div class="mb-4 flex items-start gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-400"><Icon name="qr" size={19} /></div>
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">PIX manual (alternativa / legado)</h2>
						<p class="mt-0.5 text-xs text-slate-400">
							Usado somente quando a SyncPay não estiver ativa/configurada. Gera um BR Code PIX estático com o valor exato do pedido; o pagamento é confirmado manualmente na tela <a href="/orders" class="font-bold text-violet-400 hover:underline">Pedidos PIX</a>.
						</p>
					</div>
				</div>
				<div class="grid gap-4 sm:grid-cols-2">
					<label class="block sm:col-span-2">
						<span class="label">Chave PIX (CPF/CNPJ, e-mail, telefone ou chave aleatória)</span>
						<input type="text" bind:value={pixKey} maxlength="200" placeholder="ex.: pagamentos@seudominio.com" class="input" />
					</label>
					<label class="block">
						<span class="label">Nome do recebedor (aparece no PIX)</span>
						<input type="text" bind:value={pixReceiverName} maxlength="60" placeholder="Ex.: SEU NOME OU EMPRESA" class="input" />
					</label>
					<label class="block">
						<span class="label">Cidade do recebedor</span>
						<input type="text" bind:value={pixCity} maxlength="40" placeholder="Ex.: SAO PAULO" class="input" />
					</label>
					<label class="block">
						<span class="label">Validade exibida do pedido (minutos)</span>
						<input type="number" min="5" max="10080" bind:value={pixExpiryMinutes} required class="input" />
						<span class="mt-1 block text-[11px] text-slate-400">Apenas informativa: o PIX estático continua pagável; o pedido fica pendente até confirmação ou cancelamento.</span>
					</label>
				</div>
				{#if syncpayReady}
					<div class="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
						<Icon name="checkCircle" size={15} /> SyncPay ativa - os próximos pedidos serão gerados pelo gateway automaticamente.
					</div>
				{:else if pixKey}
					<div class="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
						<Icon name="checkCircle" size={15} /> Chave PIX manual configurada - usada enquanto a SyncPay estiver desativada.
					</div>
				{:else}
					<div class="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-700">
						<Icon name="warning" size={15} /> Configure a SyncPay (recomendado) ou cadastre a chave PIX manual.
					</div>
				{/if}
			</section>

			<section class="card p-6">
				<div class="mb-4 flex items-start gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-400"><Icon name="settings" size={19} /></div>
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">Sistema e loader</h2>
						<p class="mt-0.5 text-xs text-slate-400">Controle de manutenção e versão mínima exigida pelo loader.</p>
					</div>
				</div>
				<div class="space-y-4">
					<label class="flex items-center gap-3 rounded-2xl border border-violet-100 bg-[#0f1218] px-4 py-3.5 text-sm font-semibold text-slate-700">
						<input type="checkbox" bind:checked={maintenanceMode} class="h-4 w-4 accent-violet-600" />
						Modo manutenção (bloqueia novas ativações)
					</label>
					<label class="block">
						<span class="label">Versão mínima do loader</span>
						<input type="text" bind:value={minimumLoaderVersion} class="input max-w-xs" placeholder="1.0.0" />
					</label>
					<label class="block">
						<span class="label">Mensagem (opcional)</span>
						<textarea rows="3" bind:value={message} maxlength="500" class="textarea" placeholder="Mensagem exibida/registrada durante manutenção"></textarea>
					</label>
					<div class="text-xs text-slate-400">
						Release atual: <span class="font-bold text-violet-400">{currentRelease || 'nenhuma'}</span> - alterada na página <a href="/releases" class="font-bold text-violet-400 hover:underline">Releases</a>.
						{#if updatedAt} · atualizado em {formatDate(updatedAt)}{/if}
					</div>
				</div>
			</section>

			<div class="flex justify-end">
				<button type="submit" disabled={saving} class="btn-primary">
					{#if saving}<Icon name="loader" size={16} class="animate-spin" />{/if}
					{saving ? 'Salvando.' : 'Salvar configurações'}
				</button>
			</div>
		</form>
	{/if}
</div>
