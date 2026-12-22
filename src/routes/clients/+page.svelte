<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { callFn, formatDate, formatDay, formatMoney, formatNumber, formatRelative, statusClass, statusLabel } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import StatCard from '#lib/components/StatCard.svelte';

	let clients = $state<any[]>([]);
	let resellers = $state<any[]>([]);
	let summary = $state<any>({ total: 0, active: 0, awaiting_activation: 0, expired: 0, revoked: 0 });
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let statusFilter = $state('');
	let resellerFilter = $state(page.url.searchParams.get('reseller') ?? '');
	let search = $state(page.url.searchParams.get('search') ?? '');

	let modalOpen = $state(false);
	let editing = $state<any>(null);
	let form = $state({ name: '', contact: '', notes: '' });

	async function load() {
		loading = true;
		error = '';
		try {
			const [clientRes, resRes] = await Promise.all([
				callFn('adminListClients', {
					status: statusFilter || undefined,
					resellerId: resellerFilter || undefined,
					search: search.trim() || undefined,
					limit: 300
				}),
				callFn('adminListResellers')
			]);
			clients = clientRes.clients ?? [];
			summary = clientRes.summary ?? summary;
			resellers = resRes.resellers ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar clientes.';
		} finally {
			loading = false;
		}
	}

	function openEdit(c: any) {
		editing = c;
		form = { name: c.name || '', contact: c.contact || '', notes: c.notes || '' };
		modalOpen = true;
		error = '';
		success = '';
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		if (!editing) return;
		busy = true;
		error = '';
		success = '';
		try {
			await callFn('adminUpdateClient', {
				clientId: editing.id,
				name: form.name,
				contact: form.contact,
				notes: form.notes
			});
			success = 'Cliente atualizado.';
			modalOpen = false;
			await load();
		} catch (err: any) {
			error = err?.message || 'Falha ao atualizar cliente.';
		} finally {
			busy = false;
		}
	}

	onMount(load);
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Clientes</h1>
			<p class="page-sub">Todos os usuários do cheat: quem comprou, quem ativou, validade e vínculo com revendedor.</p>
		</div>
		<button type="button" onclick={load} class="btn-secondary" disabled={loading}>
			<Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar
		</button>
	</div>

	{#if error && !modalOpen}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<StatCard tone="dark" label="Total de clientes" value={formatNumber(summary.total)} subtitle="Base filtrada atualmente" icon="users" />
		<StatCard label="Ativos" value={formatNumber(summary.active)} subtitle="Com key ativada e válida" icon="checkCircle" tone="soft" />
		<StatCard label="Aguardando ativação" value={formatNumber(summary.awaiting_activation)} subtitle="Comprou a key, ainda não ativou" icon="clock" tone="soft" />
		<StatCard label="Expirados / revogados" value={formatNumber((summary.expired ?? 0) + (summary.revoked ?? 0))} subtitle="{summary.expired ?? 0} expirados · {summary.revoked ?? 0} revogados" icon="alert" tone="soft" />
	</div>

	<section class="card overflow-hidden">
		<div class="flex flex-wrap items-end gap-3 border-b border-violet-50 p-4">
			<label class="block">
				<span class="label">Status</span>
				<select bind:value={statusFilter} onchange={load} class="select min-w-44">
					<option value="">Todos</option>
					<option value="active">Ativo</option>
					<option value="awaiting_activation">Aguardando ativação</option>
					<option value="expired">Expirado</option>
					<option value="revoked">Revogado</option>
				</select>
			</label>
			<label class="block">
				<span class="label">Origem / revendedor</span>
				<select bind:value={resellerFilter} onchange={load} class="select min-w-44">
					<option value="">Todos</option>
					<option value="admin">Vendas diretas (admin)</option>
					{#each resellers as r}
						<option value={r.uid}>{r.displayName || r.email}</option>
					{/each}
				</select>
			</label>
			<label class="block min-w-52 flex-1">
				<span class="label">Buscar</span>
				<input type="text" bind:value={search} placeholder="nome, contato, key hint, produto…" class="input" />
			</label>
			<button type="button" onclick={load} class="btn-soft"><Icon name="filter" size={15} /> Filtrar</button>
			<span class="ml-auto pb-2 text-xs font-semibold text-slate-400">{clients.length} cliente(s)</span>
		</div>

		<div class="table-wrap">
			<table class="w-full text-left">
				<thead class="bg-[#0f1218]">
					<tr>
						<th class="th">Cliente</th>
						<th class="th">Vendedor</th>
						<th class="th">Produto / Key</th>
						<th class="th">Status</th>
						<th class="th">HWID</th>
						<th class="th">Expira</th>
						<th class="th">Último acesso</th>
						<th class="th">Venda</th>
						<th class="th text-right">Ações</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="9" class="td py-8 text-center text-slate-400">Carregando clientes…</td></tr>
					{:else}
						{#each clients as c}
							<tr class="row">
								<td class="td">
									<div class="font-bold text-slate-800">{c.name}</div>
									<div class="text-[11px] text-slate-400">{c.contact || 'Sem contato'}</div>
								</td>
								<td class="td">
									{#if c.resellerId}
										<span class="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-300">{c.ownerName || 'Revendedor'}</span>
									{:else}
										<span class="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">Admin</span>
									{/if}
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{c.productName || c.sku || '—'}</div>
									<div class="font-mono text-[11px] text-slate-400">{c.keyHint ? `••••-${c.keyHint}` : 'sem key'}</div>
								</td>
								<td class="td"><span class="badge {statusClass(c.status)}">{statusLabel(c.status, 'client')}</span></td>
								<td class="td font-mono text-xs text-slate-400">{c.hwidMasked ?? '—'}</td>
								<td class="td text-xs text-slate-500">{c.expiresAt ? formatDay(c.expiresAt) : c.productName ? 'Lifetime' : '—'}</td>
								<td class="td text-xs text-slate-500">{c.lastSeenAt ? formatRelative(c.lastSeenAt) : '—'}</td>
								<td class="td">
									{#if c.saleAmount !== null && c.saleAmount !== undefined}
										<div class="font-extrabold text-slate-800">{formatMoney(c.saleAmount)}</div>
										<div class="mt-0.5 flex items-center gap-1">
											{#if c.saleNumber}<span class="text-[10px] text-slate-400">#{c.saleNumber}</span>{/if}
											{#if c.paymentStatus}<span class="badge {statusClass(c.paymentStatus)} !px-1.5 !py-0.5 !text-[9px]">{statusLabel(c.paymentStatus, 'sale')}</span>{/if}
										</div>
									{:else}
										<span class="text-xs text-slate-400">—</span>
									{/if}
								</td>
								<td class="td">
									<div class="flex justify-end">
										<button type="button" onclick={() => openEdit(c)} class="btn-xs"><Icon name="pencil" size={13} /> Editar</button>
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="9" class="td py-10 text-center text-slate-400">Nenhum cliente encontrado.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>

<Modal open={modalOpen} title="Editar cliente" subtitle={editing ? `Key ••••-${editing.keyHint || '—'} · ${editing.productName || '—'}` : ''} onclose={() => (modalOpen = false)} size="sm">
	<form onsubmit={save} class="space-y-4">
		{#if error}<div class="alert-error"><Icon name="alert" size={17} class="mt-0.5 shrink-0" /><span>{error}</span></div>{/if}
		<label class="block">
			<span class="label">Nome</span>
			<input type="text" bind:value={form.name} required minlength="2" maxlength="80" class="input" />
		</label>
		<label class="block">
			<span class="label">Contato</span>
			<input type="text" bind:value={form.contact} maxlength="120" placeholder="WhatsApp, Discord, e-mail…" class="input" />
		</label>
		<label class="block">
			<span class="label">Observações</span>
			<textarea rows="3" bind:value={form.notes} maxlength="300" class="textarea"></textarea>
		</label>
		<div class="flex justify-end gap-2">
			<button type="button" onclick={() => (modalOpen = false)} class="btn-secondary">Cancelar</button>
			<button type="submit" disabled={busy} class="btn-primary">
				{#if busy}<Icon name="loader" size={16} class="animate-spin" />{/if}
				Salvar
			</button>
		</div>
	</form>
</Modal>
