<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		callFn,
		copyText,
		downloadCsv,
		formatDate,
		formatMoney,
		formatNumber,
		paymentMethodLabel,
		statusClass,
		statusLabel
	} from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import StatCard from '#lib/components/StatCard.svelte';

	let sales = $state<any[]>([]);
	let summary = $state<any>({ count: 0, paidCount: 0, pendingCount: 0, totalAmount: 0, paidAmount: 0, pendingAmount: 0, profitPaid: 0 });
	let products = $state<any[]>([]);
	let resellers = $state<any[]>([]);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let statusFilter = $state('');
	let sellerFilter = $state(page.url.searchParams.get('reseller') ?? '');
	let productFilter = $state('');
	let search = $state(page.url.searchParams.get('search') ?? '');

	let detail = $state<any>(null);
	let detailOpen = $state(false);

	let newOpen = $state(false);
	let form = $state({
		productId: '',
		clientName: '',
		clientContact: '',
		amount: '',
		paymentStatus: 'paid',
		paymentMethod: 'pix',
		notes: ''
	});
	let createdSale = $state<any>(null);
	let copiedKey = $state(false);

	const paymentMethods = [
		{ value: 'pix', label: 'PIX' },
		{ value: 'cash', label: 'Dinheiro' },
		{ value: 'card', label: 'Cartão' },
		{ value: 'transfer', label: 'Transferência' },
		{ value: 'other', label: 'Outro' }
	];

	let selectedProduct = $derived(products.find((p) => p.id === form.productId));

	async function load() {
		loading = true;
		error = '';
		try {
			const [saleRes, prodRes, resRes] = await Promise.all([
				callFn('adminListSales', {
					status: statusFilter || undefined,
					resellerId: sellerFilter || undefined,
					productId: productFilter || undefined,
					search: search.trim() || undefined,
					limit: 300
				}),
				callFn('adminListProducts'),
				callFn('adminListResellers')
			]);
			sales = saleRes.sales ?? [];
			summary = saleRes.summary ?? summary;
			products = prodRes.products ?? [];
			resellers = resRes.resellers ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar vendas.';
		} finally {
			loading = false;
		}
	}

	function openNew() {
		error = '';
		success = '';
		createdSale = null;
		const first = products.find((p) => p.active !== false) ?? products[0];
		form = {
			productId: first?.id ?? '',
			clientName: '',
			clientContact: '',
			amount: first ? String(first.price) : '',
			paymentStatus: 'paid',
			paymentMethod: 'pix',
			notes: ''
		};
		newOpen = true;
	}

	function onProductChange() {
		if (selectedProduct) form.amount = String(selectedProduct.price);
	}

	async function createSale(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('adminCreateSale', {
				productId: form.productId,
				clientName: form.clientName,
				clientContact: form.clientContact,
				amount: Number(form.amount),
				paymentStatus: form.paymentStatus,
				paymentMethod: form.paymentMethod,
				notes: form.notes
			});
			createdSale = res;
			success = `Venda #${res.sale.number} registrada. Copie a key gerada agora.`;
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao registrar venda.';
		} finally {
			busy = false;
		}
	}

	async function copyCreatedKey() {
		if (!createdSale?.key) return;
		await copyText(createdSale.key);
		copiedKey = true;
		setTimeout(() => (copiedKey = false), 2000);
	}

	async function updateSale(s: any, action: 'markPaid' | 'markPending') {
		error = '';
		success = '';
		try {
			const res = await callFn('adminUpdateSale', { saleId: s.id, action });
			if (detail?.id === s.id) detail = res.sale;
			success = action === 'markPaid' ? `Venda #${s.number} marcada como recebida.` : `Venda #${s.number} marcada como pendente.`;
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao atualizar venda.';
		}
	}

	async function copySaleKey(s: any) {
		if (!s.keyPlain) return;
		await copyText(s.keyPlain);
		success = `Key da venda #${s.number} copiada.`;
	}

	function exportCsv() {
		downloadCsv(
			'vendas-aimlock.csv',
			['numero', 'data', 'cliente', 'contato', 'produto', 'sku', 'keyHint', 'vendedor', 'valor', 'custo', 'lucro', 'pagamento', 'status'],
			sales.map((s) => [
				s.number,
				formatDate(s.createdAt),
				s.clientName,
				s.clientContact || '',
				s.productName,
				s.sku,
				s.keyHint || '',
				s.sellerName || (s.sellerRole === 'admin' ? 'Venda direta' : 'Revendedor'),
				s.amount,
				s.cost,
				s.profit,
				paymentMethodLabel(s.paymentMethod),
				statusLabel(s.paymentStatus, 'sale')
			])
		);
	}

	onMount(async () => {
		await load();
		if (page.url.searchParams.get('new') === '1') openNew();
	});
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Vendas</h1>
			<p class="page-sub">Número de venda e detalhes das vendas próprias e dos seus revendedores.</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<button type="button" onclick={exportCsv} class="btn-secondary" disabled={!sales.length}><Icon name="download" size={16} /> Exportar CSV</button>
			<button type="button" onclick={load} class="btn-secondary" disabled={loading}><Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar</button>
			<button type="button" onclick={openNew} class="btn-primary"><Icon name="plus" size={17} /> Nova venda</button>
		</div>
	</div>

	{#if error && !newOpen}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success && !newOpen}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<StatCard tone="dark" label="Total vendido (filtro)" value={formatMoney(summary.totalAmount)} subtitle="{formatNumber(summary.count)} venda(s)" icon="cart" />
		<StatCard label="Recebido" value={formatMoney(summary.paidAmount)} subtitle="{formatNumber(summary.paidCount)} venda(s) pagas" icon="checkCircle" tone="soft" />
		<StatCard label="A receber" value={formatMoney(summary.pendingAmount)} subtitle="{formatNumber(summary.pendingCount)} venda(s) pendentes" icon="wallet" tone="soft" />
		<StatCard label="Lucro recebido" value={formatMoney(summary.profitPaid)} subtitle="Valor recebido menos custo" icon="trending" tone="soft" />
	</div>

	<section class="card overflow-hidden">
		<div class="flex flex-wrap items-end gap-3 border-b border-violet-50 p-4">
			<label class="block">
				<span class="label">Pagamento</span>
				<select bind:value={statusFilter} onchange={load} class="select min-w-36">
					<option value="">Todos</option>
					<option value="paid">Recebido</option>
					<option value="pending">Pendente</option>
				</select>
			</label>
			<label class="block">
				<span class="label">Vendedor</span>
				<select bind:value={sellerFilter} onchange={load} class="select min-w-44">
					<option value="">Todos</option>
					<option value="admin">Vendas diretas (admin)</option>
					{#each resellers as r}
						<option value={r.uid}>{r.displayName || r.email}</option>
					{/each}
				</select>
			</label>
			<label class="block">
				<span class="label">Produto</span>
				<select bind:value={productFilter} onchange={load} class="select min-w-36">
					<option value="">Todos</option>
					{#each products as p}
						<option value={p.id}>{p.name}</option>
					{/each}
				</select>
			</label>
			<label class="block min-w-52 flex-1">
				<span class="label">Buscar</span>
				<input type="text" bind:value={search} placeholder="nº, cliente, contato, key hint…" class="input" />
			</label>
			<button type="button" onclick={load} class="btn-soft"><Icon name="filter" size={15} /> Filtrar</button>
			<span class="ml-auto pb-2 text-xs font-semibold text-slate-400">{sales.length} venda(s)</span>
		</div>

		<div class="table-wrap">
			<table class="w-full text-left">
				<thead class="bg-[#0f1218]">
					<tr>
						<th class="th">Venda</th>
						<th class="th">Cliente</th>
						<th class="th">Produto</th>
						<th class="th">Vendedor</th>
						<th class="th">Valor</th>
						<th class="th">Lucro</th>
						<th class="th">Pagamento</th>
						<th class="th">Status</th>
						<th class="th text-right">Ações</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="9" class="td py-8 text-center text-slate-400">Carregando vendas…</td></tr>
					{:else}
						{#each sales as s}
							<tr class="row">
								<td class="td">
									<button type="button" onclick={() => { detail = s; detailOpen = true; }} class="font-extrabold text-violet-300 hover:underline">#{s.number}</button>
									<div class="text-[11px] text-slate-400">{formatDate(s.createdAt)}</div>
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{s.clientName}</div>
									<div class="text-[11px] text-slate-400">{s.clientContact || '—'}</div>
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{s.productName}</div>
									<div class="font-mono text-[11px] text-slate-400">••••-{s.keyHint}</div>
								</td>
								<td class="td">
									<span class="rounded-full px-2.5 py-1 text-[11px] font-bold {s.sellerRole === 'admin' ? 'bg-violet-50 text-violet-300' : 'bg-slate-100 text-slate-600'}">
										{s.sellerRole === 'admin' ? 'Venda direta' : s.sellerName || 'Revendedor'}
									</span>
								</td>
								<td class="td font-extrabold text-slate-900">{formatMoney(s.amount)}</td>
								<td class="td font-bold text-emerald-600">{formatMoney(s.profit)}</td>
								<td class="td text-xs font-semibold text-slate-500">{paymentMethodLabel(s.paymentMethod)}</td>
								<td class="td"><span class="badge {statusClass(s.paymentStatus)}">{statusLabel(s.paymentStatus, 'sale')}</span></td>
								<td class="td">
									<div class="flex flex-wrap justify-end gap-1.5">
										<button type="button" onclick={() => { detail = s; detailOpen = true; }} class="btn-xs"><Icon name="eye" size={13} /> Detalhes</button>
										{#if s.paymentStatus === 'pending'}
											<button type="button" onclick={() => updateSale(s, 'markPaid')} class="btn-success"><Icon name="check" size={13} /> Recebido</button>
										{:else}
											<button type="button" onclick={() => updateSale(s, 'markPending')} class="btn-xs"><Icon name="clock" size={13} /> Pendente</button>
										{/if}
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="9" class="td py-10 text-center text-slate-400">Nenhuma venda encontrada.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>

<Modal open={detailOpen} title={detail ? `Venda #${detail.number}` : 'Venda'} subtitle={detail ? `${detail.productName} · ${detail.sellerRole === 'admin' ? 'Venda direta' : detail.sellerName}` : ''} onclose={() => (detailOpen = false)}>
	{#if detail}
		<div class="space-y-4">
			<div class="flex flex-wrap items-center gap-2">
				<span class="badge {statusClass(detail.paymentStatus)}">{statusLabel(detail.paymentStatus, 'sale')}</span>
				<span class="text-xs text-slate-400">Registrada em {formatDate(detail.createdAt)}</span>
				{#if detail.paidAt}<span class="text-xs text-emerald-600">Recebida em {formatDate(detail.paidAt)}</span>{/if}
			</div>

			<div class="grid gap-3 sm:grid-cols-3">
				<div class="rounded-2xl bg-[#0f1218] p-3.5">
					<div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Valor da venda</div>
					<div class="mt-1 text-lg font-extrabold text-slate-900">{formatMoney(detail.amount)}</div>
				</div>
				<div class="rounded-2xl bg-[#0f1218] p-3.5">
					<div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Custo da key</div>
					<div class="mt-1 text-lg font-extrabold text-slate-700">{formatMoney(detail.cost)}</div>
				</div>
				<div class="rounded-2xl bg-emerald-50/70 p-3.5">
					<div class="text-[10px] font-bold uppercase tracking-wide text-emerald-600">Lucro</div>
					<div class="mt-1 text-lg font-extrabold text-emerald-800">{formatMoney(detail.profit)}</div>
				</div>
			</div>

			<dl class="grid gap-x-6 gap-y-3 rounded-2xl border border-violet-100 p-4 text-sm sm:grid-cols-2">
				<div><dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Cliente</dt><dd class="mt-0.5 font-semibold text-slate-800">{detail.clientName}</dd></div>
				<div><dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Contato</dt><dd class="mt-0.5 text-slate-600">{detail.clientContact || '—'}</dd></div>
				<div><dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Produto</dt><dd class="mt-0.5 text-slate-600">{detail.productName} ({detail.sku})</dd></div>
				<div><dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Vendedor</dt><dd class="mt-0.5 text-slate-600">{detail.sellerRole === 'admin' ? 'Venda direta (admin)' : detail.sellerName || 'Revendedor'}</dd></div>
				<div><dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Forma de pagamento</dt><dd class="mt-0.5 text-slate-600">{paymentMethodLabel(detail.paymentMethod)}</dd></div>
				<div><dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Key</dt><dd class="mt-0.5 font-mono text-xs text-slate-600">••••-{detail.keyHint}</dd></div>
				{#if detail.notes}<div class="sm:col-span-2"><dt class="text-[11px] font-bold uppercase tracking-wide text-slate-400">Observações</dt><dd class="mt-0.5 text-slate-600">{detail.notes}</dd></div>{/if}
			</dl>

			{#if detail.keyPlain}
				<div class="rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
					<div class="mb-2 flex items-center justify-between gap-2">
						<div class="text-xs font-extrabold text-violet-300">Key completa (venda direta)</div>
						<button type="button" onclick={() => copySaleKey(detail)} class="btn-xs"><Icon name="copy" size={13} /> Copiar key</button>
					</div>
					<div class="select-all break-all rounded-xl border border-violet-100 bg-[#0d1016] px-3 py-2.5 font-mono text-xs text-slate-700">{detail.keyPlain}</div>
				</div>
			{:else}
				<div class="rounded-2xl bg-[#0f1218] p-3.5 text-xs text-slate-500">
					A key completa desta venda está disponível na área de keys/pedido do revendedor.
				</div>
			{/if}

			<div class="flex flex-wrap justify-end gap-2">
				{#if detail.paymentStatus === 'pending'}
					<button type="button" onclick={() => updateSale(detail, 'markPaid')} class="btn-primary"><Icon name="check" size={16} /> Marcar como recebida</button>
				{:else}
					<button type="button" onclick={() => updateSale(detail, 'markPending')} class="btn-secondary"><Icon name="clock" size={16} /> Marcar como pendente</button>
				{/if}
				<button type="button" onclick={() => (detailOpen = false)} class="btn-secondary">Fechar</button>
			</div>
		</div>
	{/if}
</Modal>

<Modal open={newOpen} title="Nova venda direta" subtitle="Gera uma key na hora e registra a venda no seu nome." onclose={() => (newOpen = false)} size="md">
	{#if createdSale}
		<div class="space-y-4">
			<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>Venda #{createdSale.sale.number} registrada para {createdSale.sale.clientName}.</span></div>
			<div class="rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
				<div class="text-xs font-extrabold text-violet-300">Key gerada — copie agora, ela não fica salva em texto puro na listagem</div>
				<div class="mt-2 select-all break-all rounded-xl border border-violet-100 bg-[#0d1016] px-3 py-3 font-mono text-sm text-slate-800">{createdSale.key}</div>
				<button type="button" onclick={copyCreatedKey} class="btn-primary mt-3 w-full">
					<Icon name={copiedKey ? 'check' : 'copy'} size={16} /> {copiedKey ? 'Key copiada!' : 'Copiar key'}
				</button>
			</div>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (newOpen = false)} class="btn-secondary">Fechar</button>
				<button type="button" onclick={openNew} class="btn-primary"><Icon name="plus" size={16} /> Registrar outra venda</button>
			</div>
		</div>
	{:else}
		<form onsubmit={createSale} class="space-y-4">
			{#if error}<div class="alert-error"><Icon name="alert" size={17} class="mt-0.5 shrink-0" /><span>{error}</span></div>{/if}
			<div class="grid gap-4 sm:grid-cols-2">
				<label class="block sm:col-span-2">
					<span class="label">Produto</span>
					<select bind:value={form.productId} onchange={onProductChange} required class="select">
						{#each products.filter((p) => p.active !== false) as p}
							<option value={p.id}>{p.name} · {p.price > 0 ? formatMoney(p.price) : 'Grátis'}</option>
						{/each}
					</select>
				</label>
				<label class="block">
					<span class="label">Nome do cliente</span>
					<input type="text" bind:value={form.clientName} required minlength="2" maxlength="80" placeholder="Nome do cliente" class="input" />
				</label>
				<label class="block">
					<span class="label">Contato (opcional)</span>
					<input type="text" bind:value={form.clientContact} maxlength="120" placeholder="WhatsApp, Discord, e-mail…" class="input" />
				</label>
				<label class="block">
					<span class="label">Valor da venda (R$; 0 = grátis)</span>
					<input type="number" step="0.01" min="0" bind:value={form.amount} required class="input" />
				</label>
				<label class="block">
					<span class="label">Forma de pagamento</span>
					<select bind:value={form.paymentMethod} class="select">
						{#each paymentMethods as m}<option value={m.value}>{m.label}</option>{/each}
					</select>
				</label>
				<label class="block">
					<span class="label">Status do pagamento</span>
					<select bind:value={form.paymentStatus} class="select">
						<option value="paid">Recebido</option>
						<option value="pending">Pendente (a receber)</option>
					</select>
				</label>
				<label class="block">
					<span class="label">Observações (opcional)</span>
					<input type="text" bind:value={form.notes} maxlength="300" placeholder="Detalhes da venda" class="input" />
				</label>
			</div>
			<div class="flex justify-end gap-2 pt-1">
				<button type="button" onclick={() => (newOpen = false)} class="btn-secondary">Cancelar</button>
				<button type="submit" disabled={busy || !form.productId} class="btn-primary">
					{#if busy}<Icon name="loader" size={16} class="animate-spin" />{/if}
					Registrar venda e gerar key
				</button>
			</div>
		</form>
	{/if}
</Modal>
