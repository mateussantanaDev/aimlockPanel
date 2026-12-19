<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate } from '#lib/api';

	let loading = $state(true);
	let saving = $state(false);
	let error = $state('');
	let success = $state('');
	let maintenanceMode = $state(false);
	let minimumLoaderVersion = $state('1.0.0');
	let currentRelease = $state('');
	let message = $state('');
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
			updatedAt = s.updatedAt ?? null;
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar configurações.';
		} finally {
			loading = false;
		}
	}

	async function save() {
		saving = true;
		error = '';
		success = '';
		try {
			const s = await callFn('adminUpdateSettings', {
				maintenanceMode,
				minimumLoaderVersion,
				message
			});
			maintenanceMode = s.maintenanceMode;
			minimumLoaderVersion = s.minimumLoaderVersion;
			message = s.message ?? '';
			updatedAt = s.updatedAt ?? null;
			success = 'Configurações salvas.';
		} catch (e: any) {
			error = e?.message || 'Falha ao salvar configurações.';
		} finally {
			saving = false;
		}
	}

	onMount(load);
</script>

<div class="mx-auto max-w-2xl space-y-6">
	<h1 class="text-2xl font-semibold">Configurações</h1>

	{#if error}
		<div class="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>
	{/if}
	{#if success}
		<div class="rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">{success}</div>
	{/if}

	{#if loading}
		<div class="text-slate-400">Carregando…</div>
	{:else}
		<div class="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
			<label class="flex items-center gap-3 text-sm text-slate-300">
				<input type="checkbox" bind:checked={maintenanceMode} />
				Modo manutenção (bloqueia novas ativações)
			</label>
			<label class="block text-sm">
				<span class="mb-1 block text-slate-300">Versão mínima do loader</span>
				<input type="text" bind:value={minimumLoaderVersion} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" placeholder="1.0.0" />
			</label>
			<label class="block text-sm">
				<span class="mb-1 block text-slate-300">Mensagem (opcional)</span>
				<textarea rows="3" bind:value={message} maxlength="500" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2"></textarea>
			</label>
			<div class="text-xs text-slate-500">
				Release atual: <span class="text-violet-300">{currentRelease || 'nenhuma'}</span> — alterada na página Releases.
				{#if updatedAt} · atualizado em {formatDate(updatedAt)}{/if}
			</div>
			<button onclick={save} disabled={saving} class="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500 disabled:opacity-50">
				{saving ? 'Salvando…' : 'Salvar configurações'}
			</button>
		</div>
	{/if}
</div>
