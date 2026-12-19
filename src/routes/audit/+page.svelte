<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate } from '#lib/api';

	let logs = $state<any[]>([]);
	let loading = $state(true);
	let error = $state('');

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListAuditLogs', { limit: 200 });
			logs = res.logs ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar auditoria.';
		} finally {
			loading = false;
		}
	}

	onMount(load);
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-semibold">Auditoria</h1>
			<p class="text-sm text-slate-400">Ações administrativas e de revendedores</p>
		</div>
		<button onclick={load} class="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Atualizar</button>
	</div>

	{#if error}
		<div class="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>
	{/if}

	<div class="rounded-xl border border-slate-800 bg-slate-900">
		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="text-xs uppercase text-slate-500">
					<tr>
						<th class="px-4 py-2">Data</th>
						<th class="px-4 py-2">Ator</th>
						<th class="px-4 py-2">Papel</th>
						<th class="px-4 py-2">Ação</th>
						<th class="px-4 py-2">Alvo</th>
						<th class="px-4 py-2">Detalhes</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="6" class="px-4 py-6 text-center text-slate-500">Carregando…</td></tr>
					{:else}
						{#each logs as l}
							<tr class="border-t border-slate-800/70 align-top">
								<td class="px-4 py-2 text-slate-400">{formatDate(l.createdAt)}</td>
								<td class="px-4 py-2 font-mono text-xs text-slate-400" title={l.actorUid}>{String(l.actorUid ?? '').slice(0, 10)}…</td>
								<td class="px-4 py-2">{l.actorRole ?? '—'}</td>
								<td class="px-4 py-2 font-mono text-xs text-violet-300">{l.action}</td>
								<td class="px-4 py-2 text-slate-400">{l.targetType}: {String(l.targetId ?? '').slice(0, 16)}</td>
								<td class="max-w-md break-all px-4 py-2 font-mono text-xs text-slate-500">{JSON.stringify(l.details ?? {})}</td>
							</tr>
						{:else}
							<tr><td colspan="6" class="px-4 py-6 text-center text-slate-500">Nenhum registro de auditoria.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</div>
