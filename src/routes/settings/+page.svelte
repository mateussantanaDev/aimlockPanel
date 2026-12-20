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

	async function load() {
		loading = true;
		error = '';
		try {
			const s = await callFn('adminGetSettings');
			maintenanceMode = s.maintenanceMode;
			minimumLoaderVersion = s.minimumLoaderVersion;
			currentRelease = s.currentRelease ?? '';
			message = s.message ?? '';
			pixKey = s.pixKey ?? '';
			pixReceiverName = s.pixReceiverName ?? '';
			pixCity = s.pixCity ?? '';
			pixExpiryMinutes = Number(s.pixExpiryMinutes ?? 60);
			updatedAt = s.updatedAt ?? null;
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar configurações.';
		} finally {
			loading = false;
		}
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
			success = 'Configurações salvas.';
		} catch (err: any) {
			error = err?.message || 'Falha ao salvar configurações.';
		} finally {
			saving = false;
		}
	}

	onMount(load);
</script>

<div class="page-wrap max-w-4xl">
	<div>
		<h1 class="page-title">Configurações</h1>
		<p class="page-sub">PIX de recebimento, manutenção e versão mínima do loader.</p>
	</div>

	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	{#if loading}
		<div class="card p-8 text-center text-sm text-slate-400">Carregando configurações…</div>
	{:else}
		<form onsubmit={save} class="space-y-5">
			<section class="card p-6">
				<div class="mb-4 flex items-start gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"><Icon name="qr" size={19} /></div>
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">PIX de recebimento (cobrança dos revendedores)</h2>
						<p class="mt-0.5 text-xs text-slate-400">
							Usamos a chave para gerar um BR Code PIX estático com o valor exato de cada pedido (já com o desconto do revendedor). O pagamento é confirmado manualmente na tela <a href="/orders" class="font-bold text-violet-600 hover:underline">Pedidos PIX</a>.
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
				{#if pixKey}
					<div class="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700">
						<Icon name="checkCircle" size={15} /> Chave PIX configurada — os próximos pedidos já exibem QR Code e copia e cola.
					</div>
				{:else}
					<div class="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-700">
						<Icon name="warning" size={15} /> Cadastre a chave PIX para que os revendedores consigam pagar os pedidos.
					</div>
				{/if}
			</section>

			<section class="card p-6">
				<div class="mb-4 flex items-start gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"><Icon name="settings" size={19} /></div>
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">Sistema e loader</h2>
						<p class="mt-0.5 text-xs text-slate-400">Controle de manutenção e versão mínima exigida pelo loader.</p>
					</div>
				</div>
				<div class="space-y-4">
					<label class="flex items-center gap-3 rounded-2xl border border-violet-100 bg-[#faf9ff] px-4 py-3.5 text-sm font-semibold text-slate-700">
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
						Release atual: <span class="font-bold text-violet-600">{currentRelease || 'nenhuma'}</span> — alterada na página <a href="/releases" class="font-bold text-violet-600 hover:underline">Releases</a>.
						{#if updatedAt} · atualizado em {formatDate(updatedAt)}{/if}
					</div>
				</div>
			</section>

			<div class="flex justify-end">
				<button type="submit" disabled={saving} class="btn-primary">
					{#if saving}<Icon name="loader" size={16} class="animate-spin" />{/if}
					{saving ? 'Salvando…' : 'Salvar configurações'}
				</button>
			</div>
		</form>
	{/if}
</div>
