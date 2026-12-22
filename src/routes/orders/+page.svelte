<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { callFn, copyText, downloadCsv, formatDate, formatMoney, formatNumber, formatShortDay, statusClass, statusLabel } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import PixBox from '#lib/components/PixBox.svelte';
	import StatCard from '#lib/components/StatCard.svelte';

	let orders = $state<any[]>([]);
	let summary = $state<any>({ pendingCount: 0, pendingAmount: 0, paidCount: 0, paidRevenue: 0 });
	let pixConfigured = $state(true);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let statusFilter = $state('');
	let search = $state(page.url.searchParams.get('search') ?? '');

	let detail = $state<any>(null);
	let detailOpen = $state(false);
	let copiedKey = $state('');

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListOrders', {
				status: statusFilter || undefined,
				search: search.trim() || undefined,
				limit: 200
			});
			orders = res.orders ?? [];
			summary = res.summary ?? summary;
			pixConfigured = res.pixConfigured !== false;
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar pedidos.';
		} finally {
			loading = false;
		}
	}

	function openDetail(o: any) {
		detail = o;
		detailOpen = true;
	}

	function syncDetail(updated: any) {
		orders = orders.map((o) => (o.id === updated.id ? updated : o));
		if (detail?.id === updated.id) detail = updated;
	}

	async function confirmPayment(o: any) {
		if (!confirm(`Confirmar o pagamento do pedido #${o.number} (${formatMoney(o.total)}) e liberar ${o.quantity} key(s)?`)) return;
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('adminUpdateOrder', { orderId: o.id, action: 'confirmPayment' });
			syncDetail(res.order);
			success = `Pagamento do pedido #${o.number} confirmado. ${res.order.keys?.length ?? o.quantity} key(s) liberada(s) para ${o.resellerName}.`;
			await load();
			if (detailOpen) detail = res.order;
		} catch (e: any) {
			error = e?.message || 'Falha ao confirmar pagamento.';
		} finally {
			busy = false;
		}
	}

	async function cancelOrder(o: any) {
		const reason = prompt(`Motivo do cancelamento do pedido #${o.number}:`, 'cancelado pelo administrador');
		if (reason === null) return;
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('adminUpdateOrder', { orderId: o.id, action: 'cancel', reason });
			syncDetail(res.order);
			success = `Pedido #${o.number} cancelado.`;
			await load();
			if (detailOpen) detail = res.order;
		} catch (e: any) {
			error = e?.message || 'Falha ao cancelar pedido.';
		} finally {
			busy = false;
		}
	}

	async function copyKey(k: string) {
		await copyText(k);
		copiedKey = k;
		setTimeout(() => {
			if (copiedKey === k) copiedKey = '';
		}, 2000);
	}

	async function copyAllKeys(o: any) {
		await copyText((o.keys ?? []).map((k: any) => k.key).join('\n'));
		success = 'Keys copiadas para a área de transferência.';
	}

	function exportKeysCsv(o: any) {
		downloadCsv(
			`pedido-${o.number}-keys.csv`,
			['key', 'keyHint', 'sku', 'produto', 'revendedor'],
			(o.keys ?? []).map((k: any) => [k.key, k.keyHint, o.sku, o.productName, o.resellerName])
		);
	}

	onMount(load);
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Pedidos PIX</h1>
			<p class="page-sub">Pedidos de keys feitos pelos revendedores com PIX imediato e desconto aplicado.</p>
		</div>
		<button type="button" onclick={load} class="btn-secondary" disabled={loading}>
			<Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar
		</button>
	</div>

	{#if !pixConfigured}
		<div class="alert-info">
			<Icon name="qr" size={18} class="mt-0.5 shrink-0" />
			<span>Nenhuma chave PIX cadastrada. Os pedidos pendentes não exibem QR Code até você configurar em <a href="/settings" class="font-bold underline">Configurações</a>.</span>
		</div>
	{/if}
	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<StatCard tone="dark" label="A receber em PIX" value={formatMoney(summary.pendingAmount)} subtitle="{formatNumber(summary.pendingCount)} pedido(s) aguardando" icon="qr" />
		<StatCard label="Pedidos pendentes" value={formatNumber(summary.pendingCount)} subtitle="Aguardando confirmação do pagamento" icon="clock" tone="soft" />
		<StatCard label="Pedidos pagos" value={formatNumber(summary.paidCount)} subtitle="Keys já liberadas aos revendedores" icon="checkCircle" tone="soft" />
		<StatCard label="Receita confirmada" value={formatMoney(summary.paidRevenue)} subtitle="Total de pedidos pagos" icon="dollar" tone="soft" />
	</div>

	<section class="card overflow-hidden">
		<div class="flex flex-wrap items-end gap-3 border-b border-violet-50 p-4">
			<label class="block">
				<span class="label">Status</span>
				<select bind:value={statusFilter} onchange={load} class="select min-w-44">
					<option value="">Todos</option>
					<option value="pending">Aguardando PIX</option>
					<option value="paid">Pago</option>
					<option value="cancelled">Cancelado</option>
				</select>
			</label>
			<label class="block flex-1 min-w-52">
				<span class="label">Buscar</span>
				<input type="text" bind:value={search} placeholder="nº do pedido, revendedor, produto…" class="input" />
			</label>
			<button type="button" onclick={load} class="btn-soft"><Icon name="filter" size={15} /> Filtrar</button>
			<span class="ml-auto pb-2 text-xs font-semibold text-slate-400">{orders.length} pedido(s)</span>
		</div>

		<div class="table-wrap">
			<table class="w-full text-left">
				<thead class="bg-[#0f1218]">
					<tr>
						<th class="th">Pedido</th>
						<th class="th">Revendedor</th>
						<th class="th">Produto</th>
						<th class="th">Qtd</th>
						<th class="th">Valor c/ desconto</th>
						<th class="th">Status</th>
						<th class="th">Criado</th>
						<th class="th text-right">Ações</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="8" class="td py-8 text-center text-slate-400">Carregando pedidos…</td></tr>
					{:else}
						{#each orders as o}
							<tr class="row">
								<td class="td">
									<button type="button" onclick={() => openDetail(o)} class="font-extrabold text-violet-300 hover:underline">#{o.number}</button>
									<div class="font-mono text-[10px] text-slate-400">{o.pixTxid || '—'}</div>
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{o.resellerName}</div>
									<div class="text-[11px] text-slate-400">{o.resellerEmail || '—'}</div>
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{o.productName}</div>
									<div class="text-[11px] text-slate-400">{o.sku} · lista {formatMoney(o.listPrice)}</div>
								</td>
								<td class="td font-bold text-slate-700">{o.quantity}</td>
								<td class="td">
									<div class="font-extrabold text-slate-900">{formatMoney(o.total)}</div>
									<div class="text-[11px] font-semibold text-emerald-600">-{o.discountPercent}% · economizou {formatMoney(o.savings)}</div>
								</td>
								<td class="td"><span class="badge {statusClass(o.status)}">{statusLabel(o.status, 'order')}</span></td>
								<td class="td text-xs text-slate-400">{formatDate(o.createdAt)}</td>
								<td class="td">
									<div class="flex flex-wrap justify-end gap-1.5">
										<button type="button" onclick={() => openDetail(o)} class="btn-xs"><Icon name="eye" size={13} /> Detalhes</button>
										{#if o.status === 'pending'}
											<button type="button" onclick={() => confirmPayment(o)} disabled={busy} class="btn-success"><Icon name="check" size={13} /> Confirmar PIX</button>
											<button type="button" onclick={() => cancelOrder(o)} disabled={busy} class="btn-danger"><Icon name="x" size={13} /></button>
										{/if}
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="8" class="td py-10 text-center text-slate-400">Nenhum pedido encontrado.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>

<Modal open={detailOpen} title={detail ? `Pedido #${detail.number}` : 'Pedido'} subtitle={detail ? `${detail.resellerName} · ${detail.productName} × ${detail.quantity}` : ''} onclose={() => (detailOpen = false)} size="lg">
	{#if detail}
		<div class="space-y-4">
			<div class="flex flex-wrap items-center gap-2">
				<span class="badge {statusClass(detail.status)}">{statusLabel(detail.status, 'order')}</span>
				<span class="text-xs text-slate-400">Criado em {formatDate(detail.createdAt)}</span>
				{#if detail.paidAt}<span class="text-xs text-emerald-600">Pago em {formatDate(detail.paidAt)}</span>{/if}
			</div>

			<div class="grid gap-3 sm:grid-cols-3">
				<div class="rounded-2xl bg-[#0f1218] p-3.5">
					<div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Preço de lista</div>
					<div class="mt-1 text-base font-extrabold text-slate-700">{formatMoney(detail.listPrice)} × {detail.quantity}</div>
				</div>
				<div class="rounded-2xl bg-violet-50/80 p-3.5">
					<div class="text-[10px] font-bold uppercase tracking-wide text-violet-500">Desconto revendedor</div>
					<div class="mt-1 text-base font-extrabold text-violet-300">{detail.discountPercent}%</div>
				</div>
				<div class="rounded-2xl bg-emerald-50/80 p-3.5">
					<div class="text-[10px] font-bold uppercase tracking-wide text-emerald-600">Total com desconto</div>
					<div class="mt-1 text-base font-extrabold text-emerald-800">{formatMoney(detail.total)}</div>
				</div>
			</div>

			{#if detail.status === 'pending'}
				<div class="rounded-2xl border border-violet-100 p-4">
					<PixBox payload={detail.pixPayload} amount={detail.total} txid={detail.pixTxid} expiresAt={detail.pixExpiresAt} />
				</div>
				<div class="flex flex-wrap gap-2">
					<button type="button" onclick={() => confirmPayment(detail)} disabled={busy} class="btn-primary">
						<Icon name="checkCircle" size={17} /> Confirmar pagamento e liberar {detail.quantity} key(s)
					</button>
					<button type="button" onclick={() => cancelOrder(detail)} disabled={busy} class="btn-secondary"><Icon name="x" size={16} /> Cancelar pedido</button>
				</div>
			{:else if detail.status === 'paid'}
				<div class="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
					<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
						<div>
							<div class="text-sm font-extrabold text-emerald-800">Keys liberadas ({detail.keys?.length ?? 0})</div>
							<div class="text-[11px] text-emerald-600">Disponíveis também no portal do revendedor.</div>
						</div>
						<div class="flex gap-2">
							<button type="button" onclick={() => copyAllKeys(detail)} class="btn-xs"><Icon name="copy" size={13} /> Copiar todas</button>
							<button type="button" onclick={() => exportKeysCsv(detail)} class="btn-xs"><Icon name="download" size={13} /> CSV</button>
						</div>
					</div>
					<div class="max-h-56 space-y-1.5 overflow-y-auto">
						{#each detail.keys ?? [] as k}
							<div class="flex items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-[#0d1016] px-3 py-2">
								<span class="select-all break-all font-mono text-xs text-slate-700">{k.key}</span>
								<button type="button" onclick={() => copyKey(k.key)} class="btn-xs shrink-0">
									<Icon name={copiedKey === k.key ? 'check' : 'copy'} size={13} /> {copiedKey === k.key ? 'Copiado' : 'Copiar'}
								</button>
							</div>
						{/each}
					</div>
				</div>
			{:else}
				<div class="rounded-2xl border border-red-100 bg-red-50/60 p-4 text-sm text-red-700">
					Pedido cancelado em {formatDate(detail.cancelledAt)}{#if detail.cancelReason} · {detail.cancelReason}{/if}
				</div>
			{/if}

			{#if detail.notes}
				<div class="rounded-2xl bg-[#0f1218] p-3.5 text-xs text-slate-500">
					<span class="font-bold text-slate-600">Observação:</span> {detail.notes}
				</div>
			{/if}
		</div>
	{/if}
</Modal>
