<script lang="ts">
	import { onMount } from 'svelte';
	import { authState } from '#lib/auth.svelte';
	import { callFn, formatDate, formatDay, statusClass } from '#lib/api';

	let loading = $state(true);
	let error = $state('');
	let adminData = $state<any>(null);
	let resellerData = $state<any>(null);

	async function load() {
		loading = true;
		error = '';
		try {
			if (authState.role === 'admin') {
				adminData = await callFn('adminDashboard');
			} else if (authState.role === 'reseller') {
				resellerData = await callFn('resellerDashboard');
			}
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar dashboard.';
		} finally {
			loading = false;
		}
	}

	onMount(load);
</script>

<div class="mx-auto max-w-6xl space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-semibold">Dashboard</h1>
			<p class="text-sm text-slate-400">
				{authState.role === 'admin' ? 'Visão geral do sistema' : 'Resumo da sua conta de revendedor'}
			</p>
		</div>
		<button onclick={load} class="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
			Atualizar
		</button>
	</div>

	{#if error}
		<div class="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>
	{/if}

	{#if loading}
		<div class="text-slate-400">Carregando…</div>
	{:else if authState.role === 'admin' && adminData}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Total de Keys</div>
				<div class="mt-2 text-3xl font-semibold">{adminData.keys.total}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Ativas</div>
				<div class="mt-2 text-3xl font-semibold text-emerald-400">{adminData.keys.active}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Não usadas</div>
				<div class="mt-2 text-3xl font-semibold text-sky-400">{adminData.keys.unused}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Expiradas</div>
				<div class="mt-2 text-3xl font-semibold text-amber-400">{adminData.keys.expired}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Revogadas</div>
				<div class="mt-2 text-3xl font-semibold text-red-400">{adminData.keys.revoked}</div>
			</div>
		</div>

		<div class="grid gap-4 md:grid-cols-3">
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Release atual</div>
				<div class="mt-2 text-xl font-semibold text-violet-300">{adminData.currentRelease || 'Nenhuma'}</div>
				<div class="mt-1 text-xs text-slate-500">Loader mínimo: {adminData.minimumLoaderVersion}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Revendedores</div>
				<div class="mt-2 text-xl font-semibold">{adminData.resellers}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Manutenção</div>
				<div class="mt-2 text-xl font-semibold {adminData.maintenanceMode ? 'text-amber-400' : 'text-emerald-400'}">
					{adminData.maintenanceMode ? 'Ativada' : 'Desativada'}
				</div>
			</div>
		</div>

		<div class="rounded-xl border border-slate-800 bg-slate-900">
			<div class="border-b border-slate-800 px-4 py-3 text-sm font-medium text-slate-300">Ativações recentes</div>
			<div class="overflow-x-auto">
				<table class="w-full text-left text-sm">
					<thead class="text-xs uppercase text-slate-500">
						<tr>
							<th class="px-4 py-2">Data</th>
							<th class="px-4 py-2">Key (hash)</th>
							<th class="px-4 py-2">Resultado</th>
							<th class="px-4 py-2">Loader</th>
						</tr>
					</thead>
					<tbody>
						{#each adminData.recentActivations ?? [] as a}
							<tr class="border-t border-slate-800/70">
								<td class="px-4 py-2 text-slate-400">{formatDate(a.createdAt)}</td>
								<td class="px-4 py-2 font-mono text-xs text-slate-300">{String(a.keyHash ?? '').slice(0, 12)}…</td>
								<td class="px-4 py-2">
									<span class="rounded-full border px-2 py-0.5 text-xs {a.result === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}">
										{a.result}
									</span>
								</td>
								<td class="px-4 py-2 text-slate-400">{a.loaderVersion ?? '—'}</td>
							</tr>
						{:else}
							<tr><td colspan="4" class="px-4 py-4 text-center text-slate-500">Nenhuma ativação ainda.</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{:else if authState.role === 'reseller' && resellerData}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Créditos</div>
				<div class="mt-2 text-3xl font-semibold text-violet-300">{resellerData.reseller.credits}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Total de Keys</div>
				<div class="mt-2 text-3xl font-semibold">{resellerData.counts.total}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Ativas</div>
				<div class="mt-2 text-3xl font-semibold text-emerald-400">{resellerData.counts.active}</div>
			</div>
			<div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
				<div class="text-xs uppercase tracking-wide text-slate-500">Não usadas</div>
				<div class="mt-2 text-3xl font-semibold text-sky-400">{resellerData.counts.unused}</div>
			</div>
		</div>

		<div class="rounded-xl border border-slate-800 bg-slate-900">
			<div class="flex items-center justify-between border-b border-slate-800 px-4 py-3">
				<div class="text-sm font-medium text-slate-300">Keys recentes</div>
				<a href="/my-keys" class="text-sm text-violet-300 hover:text-violet-200">Ver todas →</a>
			</div>
			<div class="overflow-x-auto">
				<table class="w-full text-left text-sm">
					<thead class="text-xs uppercase text-slate-500">
						<tr>
							<th class="px-4 py-2">Key Hint</th>
							<th class="px-4 py-2">SKU</th>
							<th class="px-4 py-2">Status</th>
							<th class="px-4 py-2">Expira</th>
						</tr>
					</thead>
					<tbody>
						{#each resellerData.recentKeys ?? [] as k}
							<tr class="border-t border-slate-800/70">
								<td class="px-4 py-2 font-mono">••••-{k.keyHint}</td>
								<td class="px-4 py-2">{k.sku}</td>
								<td class="px-4 py-2">
									<span class="rounded-full border px-2 py-0.5 text-xs {statusClass(k.status)}">{k.status}</span>
								</td>
								<td class="px-4 py-2 text-slate-400">{formatDay(k.expiresAt)}</td>
							</tr>
						{:else}
							<tr><td colspan="4" class="px-4 py-4 text-center text-slate-500">Nenhuma key gerada ainda.</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}
</div>
