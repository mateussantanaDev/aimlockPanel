<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate, statusClass, statusLabel } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';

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

	onMount(load);
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Ativações</h1>
			<p class="page-sub">Últimas tentativas de ativação/check registradas pelo loader.</p>
		</div>
		<button type="button" onclick={load} class="btn-secondary" disabled={loading}>
			<Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar
		</button>
	</div>

	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}

	<section class="card overflow-hidden">
		<div class="table-wrap">
			<table class="w-full text-left">
				<thead class="bg-[#0f1218]">
					<tr>
						<th class="th">Data</th>
						<th class="th">Key Hash</th>
						<th class="th">HWID Hash</th>
						<th class="th">Ação</th>
						<th class="th">Resultado</th>
						<th class="th">Loader</th>
						<th class="th">Release</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="7" class="td py-8 text-center text-slate-400">Carregando ativações…</td></tr>
					{:else}
						{#each activations as a}
							<tr class="row">
								<td class="td text-xs text-slate-400">{formatDate(a.createdAt)}</td>
								<td class="td font-mono text-xs text-slate-600" title={a.keyHash}>{String(a.keyHash ?? '').slice(0, 14)}…</td>
								<td class="td font-mono text-xs text-slate-400" title={a.hwidHash}>{String(a.hwidHash ?? '').slice(0, 14)}…</td>
								<td class="td text-xs font-semibold text-slate-600">{a.action ?? '—'}</td>
								<td class="td"><span class="badge {statusClass(a.result)}">{statusLabel(a.result)}</span></td>
								<td class="td text-xs text-slate-500">{a.loaderVersion ?? '—'}</td>
								<td class="td text-xs text-slate-500">{a.release ?? '—'}</td>
							</tr>
						{:else}
							<tr><td colspan="7" class="td py-10 text-center text-slate-400">Nenhuma ativação registrada.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>
