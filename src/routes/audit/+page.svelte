<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';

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

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Auditoria</h1>
			<p class="page-sub">Ações administrativas e de revendedores registradas no sistema.</p>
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
				<thead class="bg-[#fbfaff]">
					<tr>
						<th class="th">Data</th>
						<th class="th">Ator</th>
						<th class="th">Papel</th>
						<th class="th">Ação</th>
						<th class="th">Alvo</th>
						<th class="th">Detalhes</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="6" class="td py-8 text-center text-slate-400">Carregando auditoria…</td></tr>
					{:else}
						{#each logs as l}
							<tr class="row align-top">
								<td class="td whitespace-nowrap text-xs text-slate-400">{formatDate(l.createdAt)}</td>
								<td class="td font-mono text-xs text-slate-400" title={l.actorUid}>{String(l.actorUid ?? '').slice(0, 10)}…</td>
								<td class="td">
									<span class="badge {l.actorRole === 'admin' ? 'border-violet-200 bg-violet-50 text-violet-700' : 'border-sky-200 bg-sky-50 text-sky-700'}">{l.actorRole ?? '—'}</span>
								</td>
								<td class="td font-mono text-xs font-bold text-violet-700">{l.action}</td>
								<td class="td text-xs text-slate-500">{l.targetType}: {String(l.targetId ?? '').slice(0, 18)}</td>
								<td class="td max-w-md break-all font-mono text-[11px] text-slate-400">{JSON.stringify(l.details ?? {})}</td>
							</tr>
						{:else}
							<tr><td colspan="6" class="td py-10 text-center text-slate-400">Nenhum registro de auditoria.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>
