<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate } from '#lib/api';

	let activations = $state<any[]>([]);
	let loading = $state(true);
	let error = $state('');

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListActivations', { limit: 200 });
			activations = res.activations ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar ativações.';
		} finally {
			loading = false;
		}
	}

	function resultClass(result: string) {
		if (result === 'ok') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
		return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
	}

	onMount(load);
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-semibold">Ativações</h1>
			<p class="text-sm text-slate-400">Últimas tentativas de ativação/check registradas pelo loader</p>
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
						<th class="px-4 py-2">Key Hash</th>
						<th class="px-4 py-2">HWID Hash</th>
						<th class="px-4 py-2">Ação</th>
						<th class="px-4 py-2">Resultado</th>
						<th class="px-4 py-2">Loader</th>
						<th class="px-4 py-2">Release</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="7" class="px-4 py-6 text-center text-slate-500">Carregando…</td></tr>
					{:else}
						{#each activations as a}
							<tr class="border-t border-slate-800/70">
								<td class="px-4 py-2 text-slate-400">{formatDate(a.createdAt)}</td>
								<td class="px-4 py-2 font-mono text-xs text-slate-300" title={a.keyHash}>{String(a.keyHash ?? '').slice(0, 14)}…</td>
								<td class="px-4 py-2 font-mono text-xs text-slate-400" title={a.hwidHash}>{String(a.hwidHash ?? '').slice(0, 14)}…</td>
								<td class="px-4 py-2">{a.action ?? '—'}</td>
								<td class="px-4 py-2">
									<span class="rounded-full border px-2 py-0.5 text-xs {resultClass(a.result ?? '')}">{a.result}</span>
								</td>
								<td class="px-4 py-2 text-slate-400">{a.loaderVersion ?? '—'}</td>
								<td class="px-4 py-2 text-slate-400">{a.release ?? '—'}</td>
							</tr>
						{:else}
							<tr><td colspan="7" class="px-4 py-6 text-center text-slate-500">Nenhuma ativação registrada.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</div>
</div>
