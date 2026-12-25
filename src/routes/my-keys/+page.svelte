<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		callFn,
		copyText,
		downloadCsv,
		effectiveHours,
		formatDate,
		formatDay,
		formatDuration,
		formatMoney,
		formatNumber,
		formatPercent,
		statusClass,
		statusLabel
	} from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import PixBox from '#lib/components/PixBox.svelte';
	import StatCard from '#lib/components/StatCard.svelte';

	let dash = $state<any>(null);
	let orders = $state<any[]>([]);
	let keys = $state<any[]>([]);
	let pixConfigured = $state(true);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let statusFilter = $state('');
	let search = $state(page.url.searchParams.get('search') ?? '');

	// Compra
	let buyOpen = $state(false);
	let buyProduct = $state<any>(null);
	let buyQty = $state(1);
	let buyNotes = $state('');

	// Pedido / PIX
	let orderOpen = $state(false);
	let activeOrder = $state<any>(null);
	let copiedKey = $state('');

	// Venda
	let saleOpen = $state(false);
	let saleKey = $state<any>(null);
	let saleForm = $state({
		clientName: '',
		clientContact: '',
		amount: '',
		paymentStatus: 'pending',
		paymentMethod: 'pix',
		notes: ''
	});

	const paymentMethods = [
		{ value: 'pix', label: 'PIX' },
		{ value: 'cash', label: 'Dinheiro' },
		{ value: 'card', label: 'Cartão' },
		{ value: 'transfer', label: 'Transferência' },
		{ value: 'other', label: 'Outro' }
	];

	let filteredKeys = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return keys.filter((k) => {
			if (statusFilter && k.status !== statusFilter) return false;
			if (!q) return true;
			const hay = `${k.keyHint ?? ''} ${k.keyPlain ?? ''} ${k.productName ?? ''} ${k.sku ?? ''} ${k.clientName ?? ''} ${k.notes ?? ''}`.toLowerCase();
			return hay.includes(q);
		});
	});

	let buyTotal = $derived(buyProduct ? buyProduct.resellerPrice * Number(buyQty || 0) : 0);
	let buyListTotal = $derived(buyProduct ? buyProduct.listPrice * Number(buyQty || 0) : 0);
	let buySavings = $derived(buyProduct ? buyProduct.savings * Number(buyQty || 0) : 0);

	async function load() {
		loading = true;
		error = '';
		try {
			const [d, o, k] = await Promise.all([
				callFn('resellerDashboard'),
				callFn('resellerListOrders'),
				callFn('resellerListKeys')
			]);
			dash = d;
			orders = o.orders ?? [];
			pixConfigured = o.pixConfigured !== false && d.pixConfigured !== false;
			keys = k.keys ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar suas keys.';
		} finally {
			loading = false;
		}
	}

	async function reloadData() {
		const [d, o, k] = await Promise.all([callFn('resellerDashboard'), callFn('resellerListOrders'), callFn('resellerListKeys')]);
		dash = d;
		orders = o.orders ?? [];
		keys = k.keys ?? [];
	}

	function openBuy(p: any) {
		buyProduct = p;
		buyQty = 1;
		buyNotes = '';
		buyOpen = true;
		error = '';
		success = '';
	}

	async function createOrder(e: SubmitEvent) {
		e.preventDefault();
		if (!buyProduct) return;
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('resellerCreateOrder', {
				productId: buyProduct.id,
				quantity: Number(buyQty),
				notes: buyNotes
			});
			pixConfigured = res.pixConfigured !== false;
			buyOpen = false;
			activeOrder = res.order;
			orderOpen = true;
			success = `Pedido #${res.order.number} criado. Pague o PIX para liberar suas keys.`;
			await reloadData();
		} catch (err: any) {
			error = err?.message || 'Falha ao gerar pedido PIX.';
		} finally {
			busy = false;
		}
	}

	function openOrder(o: any) {
		activeOrder = o;
		orderOpen = true;
	}

	async function cancelOrder(o: any) {
		if (!confirm(`Cancelar o pedido #${o.number}?`)) return;
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('resellerCancelOrder', { orderId: o.id });
			activeOrder = res.order;
			success = `Pedido #${o.number} cancelado.`;
			await reloadData();
		} catch (e: any) {
			error = e?.message || 'Falha ao cancelar pedido.';
		} finally {
			busy = false;
		}
	}

	async function copyKey(k: string) {
		if (!k) return;
		await copyText(k);
		copiedKey = k;
		setTimeout(() => {
			if (copiedKey === k) copiedKey = '';
		}, 2000);
	}

	async function copyOrderKeys(o: any) {
		await copyText((o.keys ?? []).map((k: any) => k.key).join('\n'));
		success = 'Keys copiadas para a área de transferência.';
	}

	function exportOrderKeysCsv(o: any) {
		downloadCsv(
			`pedido-${o.number}-keys.csv`,
			['key', 'keyHint', 'sku', 'produto'],
			(o.keys ?? []).map((k: any) => [k.key, k.keyHint, o.sku, o.productName])
		);
	}

	function openSale(k: any) {
		saleKey = k;
		const catalogItem = (dash?.catalog ?? []).find((p: any) => p.id === k.productId || p.sku === k.sku);
		saleForm = {
			clientName: k.clientName || '',
			clientContact: k.clientContact || '',
			amount: catalogItem ? String(catalogItem.price) : '',
			paymentStatus: 'pending',
			paymentMethod: 'pix',
			notes: ''
		};
		saleOpen = true;
		error = '';
		success = '';
	}

	async function createSale(e: SubmitEvent) {
		e.preventDefault();
		if (!saleKey) return;
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('resellerCreateSale', {
				keyHash: saleKey.keyHash,
				clientName: saleForm.clientName,
				clientContact: saleForm.clientContact,
				amount: Number(saleForm.amount),
				paymentStatus: saleForm.paymentStatus,
				paymentMethod: saleForm.paymentMethod,
				notes: saleForm.notes
			});
			success = `Venda #${res.sale.number} registrada para ${saleForm.clientName}. Acompanhe em "Minhas Vendas".`;
			saleOpen = false;
			await reloadData();
		} catch (err: any) {
			error = err?.message || 'Falha ao registrar venda.';
		} finally {
			busy = false;
		}
	}

	async function revoke(k: any) {
		if (!confirm(`Revogar a key ${k.keyPlain || `••••-${k.keyHint}`}?`)) return;
		error = '';
		success = '';
		try {
			await callFn('resellerRevokeKey', { keyHash: k.keyHash, reason: 'revogada pelo revendedor' });
			success = 'Key revogada.';
			await reloadData();
		} catch (e: any) {
			error = e?.message || 'Falha ao revogar key.';
		}
	}

	async function resetHwid(k: any) {
		if (!confirm(`Resetar o HWID da key ••••-${k.keyHint}?`)) return;
		error = '';
		success = '';
		try {
			await callFn('resellerResetHwid', { keyHash: k.keyHash });
			success = 'HWID resetado.';
			await reloadData();
		} catch (e: any) {
			error = e?.message || 'Falha ao resetar HWID.';
		}
	}

	onMount(async () => {
		await load();
		const orderId = page.url.searchParams.get('order');
		if (orderId) {
			const found = orders.find((o) => o.id === orderId);
			if (found) openOrder(found);
		}
	});
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Comprar Keys</h1>
			<p class="page-sub">Compre keys com o seu desconto de revendedor via PIX, acompanhe pedidos e gerencie suas keys.</p>
		</div>
		<button type="button" onclick={load} class="btn-secondary" disabled={loading}>
			<Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar
		</button>
	</div>

	{#if !pixConfigured}
		<div class="alert-info">
			<Icon name="qr" size={18} class="mt-0.5 shrink-0" />
			<span>O administrador ainda não configurou a chave PIX. Você pode criar pedidos, mas o QR Code só aparecerá quando o PIX for configurado.</span>
		</div>
	{/if}
	{#if error && !buyOpen && !saleOpen}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success && !buyOpen && !saleOpen}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	{#if loading && !dash}
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			{#each Array(4) as _}<div class="h-32 animate-pulse rounded-[26px] bg-white/[0.04]"></div>{/each}
		</div>
	{:else if dash}
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<StatCard tone="dark" label="Keys disponíveis" value={formatNumber(dash.counts.available)} subtitle="Prontas para vender aos clientes" icon="key" />
			<StatCard label="Keys ativas" value={formatNumber(dash.counts.active)} subtitle="{formatNumber(dash.counts.total)} keys no total" icon="checkCircle" tone="soft" />
			<StatCard label="Pedidos PIX pendentes" value={formatNumber(dash.orders.pendingCount)} subtitle="{formatMoney(dash.orders.pendingAmount)} aguardando pagamento" icon="qr" tone="soft" />
			<StatCard label="Total investido" value={formatMoney(dash.orders.paidRevenue)} subtitle="{formatNumber(dash.orders.paidKeys)} keys compradas" icon="bag" tone="soft" />
		</div>

		<section>
			<div class="mb-3 flex items-end justify-between gap-2">
				<div>
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Catálogo de produtos</h2>
					<p class="mt-0.5 text-xs text-slate-400">
						{dash.reseller.discountPercent !== null && dash.reseller.discountPercent !== undefined
							? `Seu desconto individual é de ${formatPercent(dash.reseller.discountPercent)}.`
							: 'Os preços abaixo já incluem o desconto de revendedor de cada produto.'}
					</p>
				</div>
			</div>
			{#if !dash.catalog?.length}
				<div class="card p-8 text-center text-sm text-slate-400">Nenhum produto disponível no momento. Fale com o administrador.</div>
			{:else}
				<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
					{#each dash.catalog as p}
						<article class="card relative flex flex-col overflow-hidden p-5">
							<div class="absolute right-4 top-4 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
								-{formatPercent(p.effectiveDiscountPercent)}
							</div>
							<div class="flex items-center gap-3 pr-16">
								<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-[#250a4d] text-white">
									<Icon name="key" size={20} />
								</div>
								<div>
									<h3 class="text-base font-extrabold leading-tight tracking-tight text-slate-900">{p.name}</h3>
									<div class="mt-0.5 text-[11px] font-semibold text-slate-400">
										{formatDuration(p.durationDays, p.durationHours)} · SKU {p.sku}
									</div>
								</div>
							</div>
							{#if p.description}<p class="mt-3 text-xs leading-relaxed text-slate-500">{p.description}</p>{/if}
							<div class="mt-4 flex items-end gap-2">
								<div class="text-2xl font-extrabold tracking-tight text-[#f0e9ff]">{formatMoney(p.resellerPrice)}</div>
								<div class="pb-0.5 text-xs font-semibold text-slate-400 line-through">{formatMoney(p.listPrice)}</div>
							</div>
							<div class="mt-1 text-[11px] font-semibold text-emerald-600">Você economiza {formatMoney(p.savings)} por key</div>
							{#if p.customDiscount}
								<div class="mt-1 text-[10px] font-semibold text-violet-500">Desconto individual aplicado</div>
							{/if}
							<button type="button" onclick={() => openBuy(p)} class="btn-primary mt-4 w-full">
								<Icon name="qr" size={16} /> Comprar com PIX
							</button>
						</article>
					{/each}
				</div>
			{/if}
		</section>

		<section class="card overflow-hidden">
			<div class="flex items-center justify-between px-5 py-4">
				<div>
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Meus pedidos PIX</h2>
					<p class="mt-0.5 text-xs text-slate-400">Pedidos de compra de keys com o seu desconto</p>
				</div>
				<span class="text-xs font-semibold text-slate-400">{orders.length} pedido(s)</span>
			</div>
			<div class="table-wrap">
				<table class="w-full text-left">
					<thead class="bg-[#0f1218]">
						<tr>
							<th class="th">Pedido</th>
							<th class="th">Produto</th>
							<th class="th">Qtd</th>
							<th class="th">Valor com desconto</th>
							<th class="th">Status</th>
							<th class="th">Criado</th>
							<th class="th text-right">Ações</th>
						</tr>
					</thead>
					<tbody>
						{#each orders as o}
							<tr class="row">
								<td class="td">
									<button type="button" onclick={() => openOrder(o)} class="font-extrabold text-violet-300 hover:underline">#{o.number}</button>
									<div class="font-mono text-[10px] text-slate-400">{o.pixTxid || '—'}</div>
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{o.productName}</div>
									<div class="text-[11px] text-slate-400">{formatDuration(o.durationDays, o.durationHours)}</div>
								</td>
								<td class="td font-bold text-slate-700">{o.quantity}</td>
								<td class="td">
									<div class="font-extrabold text-slate-900">{formatMoney(o.total)}</div>
									<div class="text-[11px] font-semibold text-emerald-600">-{o.discountPercent}% · {formatMoney(o.savings)} de economia</div>
								</td>
								<td class="td"><span class="badge {statusClass(o.status)}">{statusLabel(o.status, 'order')}</span></td>
								<td class="td text-xs text-slate-400">{formatDate(o.createdAt)}</td>
								<td class="td">
									<div class="flex flex-wrap justify-end gap-1.5">
										{#if o.status === 'pending'}
											<button type="button" onclick={() => openOrder(o)} class="btn-primary !px-3 !py-1.5 !text-xs"><Icon name="qr" size={13} /> Pagar PIX</button>
											<button type="button" onclick={() => cancelOrder(o)} disabled={busy} class="btn-danger"><Icon name="x" size={13} /></button>
										{:else if o.status === 'paid'}
											<button type="button" onclick={() => openOrder(o)} class="btn-soft !px-3 !py-1.5 !text-xs"><Icon name="key" size={13} /> Ver keys</button>
										{:else}
											<button type="button" onclick={() => openOrder(o)} class="btn-xs"><Icon name="eye" size={13} /> Detalhes</button>
										{/if}
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="7" class="td py-10 text-center text-slate-400">Você ainda não fez pedidos. Escolha um produto acima e gere seu PIX.</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>

		<section class="card overflow-hidden">
			<div class="flex flex-wrap items-end gap-3 border-b border-violet-50 p-4">
				<div class="mr-auto">
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Minhas keys</h2>
					<p class="mt-0.5 text-xs text-slate-400">Copie as keys pagas, registre vendas aos clientes e gerencie HWID</p>
				</div>
				<label class="block">
					<span class="label">Status</span>
					<select bind:value={statusFilter} class="select min-w-36">
						<option value="">Todas</option>
						<option value="unused">Não usada</option>
						<option value="active">Ativa</option>
						<option value="expired">Expirada</option>
						<option value="revoked">Revogada</option>
					</select>
				</label>
				<label class="block min-w-48">
					<span class="label">Buscar</span>
					<input type="text" bind:value={search} placeholder="key, produto, cliente…" class="input" />
				</label>
				<span class="pb-2 text-xs font-semibold text-slate-400">{filteredKeys.length} key(s)</span>
			</div>
			<div class="table-wrap">
				<table class="w-full text-left">
					<thead class="bg-[#0f1218]">
						<tr>
							<th class="th">Key</th>
							<th class="th">Produto</th>
							<th class="th">Status</th>
							<th class="th">Cliente</th>
							<th class="th">HWID</th>
							<th class="th">Expira</th>
							<th class="th text-right">Ações</th>
						</tr>
					</thead>
					<tbody>
						{#each filteredKeys as k}
							<tr class="row align-top">
								<td class="td">
									{#if k.keyPlain}
										<div class="flex items-center gap-1.5">
											<span class="select-all break-all font-mono text-[11px] font-bold text-slate-800">{k.keyPlain}</span>
											<button type="button" onclick={() => copyKey(k.keyPlain)} class="btn-xs shrink-0 !px-2" title="Copiar key">
												<Icon name={copiedKey === k.keyPlain ? 'check' : 'copy'} size={12} />
											</button>
										</div>
									{:else}
										<div class="font-mono text-xs font-bold text-slate-700">••••-{k.keyHint}</div>
										<div class="text-[10px] text-slate-400">key completa disponível no pedido</div>
									{/if}
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{k.productName || k.sku}</div>
									<div class="text-[11px] text-slate-400">{formatDuration(k.durationDays, k.durationHours)}</div>
								</td>
								<td class="td"><span class="badge {statusClass(k.status)}">{statusLabel(k.status, 'key')}</span></td>
								<td class="td">
									<div class="font-semibold text-slate-700">{k.clientName || '—'}</div>
									{#if k.saleAmount !== null && k.saleAmount !== undefined}<div class="text-[11px] text-slate-400">{formatMoney(k.saleAmount)}</div>{/if}
								</td>
								<td class="td font-mono text-xs text-slate-400">{k.boundHwidMasked ?? '—'}</td>
								<td class="td text-xs text-slate-500">{#if k.expiresAt}{formatDate(k.expiresAt)}{:else if !effectiveHours(k.durationDays, k.durationHours)}Lifetime{:else}—{/if}</td>
								<td class="td">
									<div class="flex flex-wrap justify-end gap-1.5">
										{#if k.status === 'unused' && !k.saleId}
											<button type="button" onclick={() => openSale(k)} class="btn-soft !px-2.5 !py-1.5 !text-xs"><Icon name="plus" size={13} /> Registrar venda</button>
										{/if}
										{#if k.status !== 'revoked'}
											<button type="button" onclick={() => revoke(k)} class="btn-danger">Revogar</button>
											{#if k.hasBoundHwid}
												<button type="button" onclick={() => resetHwid(k)} class="btn-xs"><Icon name="refresh" size={13} /> Reset HWID</button>
											{/if}
										{/if}
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="7" class="td py-10 text-center text-slate-400">Nenhuma key encontrada.</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}
</div>

<Modal open={buyOpen} title="Comprar keys com PIX" subtitle={buyProduct ? `${buyProduct.name} · seu preço ${formatMoney(buyProduct.resellerPrice)}` : ''} onclose={() => (buyOpen = false)} size="sm">
	{#if buyProduct}
		<form onsubmit={createOrder} class="space-y-4">
			{#if error}<div class="alert-error"><Icon name="alert" size={17} class="mt-0.5 shrink-0" /><span>{error}</span></div>{/if}
			<div class="grid gap-4 sm:grid-cols-2">
				<label class="block">
					<span class="label">Quantidade de keys</span>
					<input type="number" min="1" max="100" bind:value={buyQty} required class="input" />
				</label>
				<label class="block">
					<span class="label">Preço unitário</span>
					<input type="text" value={formatMoney(buyProduct.resellerPrice)} disabled class="input" />
				</label>
				<label class="block sm:col-span-2">
					<span class="label">Observação (opcional)</span>
					<input type="text" bind:value={buyNotes} maxlength="300" placeholder="Ex.: lote para cliente X" class="input" />
				</label>
			</div>
			<div class="rounded-2xl bg-violet-50/80 p-4">
				<div class="flex items-center justify-between text-xs text-slate-500">
					<span>Preço de lista</span>
					<span class="line-through">{formatMoney(buyListTotal)}</span>
				</div>
				<div class="mt-1 flex items-center justify-between text-xs font-semibold text-emerald-700">
					<span>Desconto de revendedor (-{formatPercent(buyProduct.effectiveDiscountPercent)})</span>
					<span>-{formatMoney(buySavings)}</span>
				</div>
				<div class="mt-2 flex items-end justify-between border-t border-violet-100 pt-2.5">
					<span class="text-sm font-bold text-violet-300">Total no PIX</span>
					<span class="text-2xl font-extrabold tracking-tight text-[#f0e9ff]">{formatMoney(buyTotal)}</span>
				</div>
			</div>
			<p class="text-[11px] leading-relaxed text-slate-400">
				Ao confirmar, geramos um PIX imediato com esse valor. As keys são liberadas após a confirmação do pagamento pelo administrador.
			</p>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (buyOpen = false)} class="btn-secondary">Cancelar</button>
				<button type="submit" disabled={busy} class="btn-primary">
					{#if busy}<Icon name="loader" size={16} class="animate-spin" />{:else}<Icon name="qr" size={16} />{/if}
					Gerar PIX de {formatMoney(buyTotal)}
				</button>
			</div>
		</form>
	{/if}
</Modal>

<Modal open={orderOpen} title={activeOrder ? `Pedido #${activeOrder.number}` : 'Pedido'} subtitle={activeOrder ? `${activeOrder.productName} × ${activeOrder.quantity} · ${formatMoney(activeOrder.total)}` : ''} onclose={() => (orderOpen = false)} size="lg">
	{#if activeOrder}
		<div class="space-y-4">
			{#if error}<div class="alert-error"><Icon name="alert" size={17} class="mt-0.5 shrink-0" /><span>{error}</span></div>{/if}
			<div class="flex flex-wrap items-center gap-2">
				<span class="badge {statusClass(activeOrder.status)}">{statusLabel(activeOrder.status, 'order')}</span>
				<span class="text-xs text-slate-400">Criado em {formatDate(activeOrder.createdAt)}</span>
				<span class="text-xs font-semibold text-emerald-600">Desconto {activeOrder.discountPercent}% · economia de {formatMoney(activeOrder.savings)}</span>
			</div>

			{#if activeOrder.status === 'pending'}
				<div class="rounded-2xl border border-violet-100 p-4">
					<PixBox payload={activeOrder.pixPayload} amount={activeOrder.total} txid={activeOrder.pixTxid} expiresAt={activeOrder.pixExpiresAt} />
				</div>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<p class="text-[11px] text-slate-400">Assim que o pagamento for confirmado, o pedido muda para “Pago” e as keys aparecem aqui e em “Minhas keys”.</p>
					<div class="flex gap-2">
						<button type="button" onclick={() => cancelOrder(activeOrder)} disabled={busy} class="btn-secondary"><Icon name="x" size={16} /> Cancelar pedido</button>
						<button type="button" onclick={() => { orderOpen = false; load(); }} class="btn-soft"><Icon name="refresh" size={15} /> Já paguei · atualizar</button>
					</div>
				</div>
			{:else if activeOrder.status === 'paid'}
				<div class="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
					<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
						<div>
							<div class="text-sm font-extrabold text-emerald-800">Suas keys ({activeOrder.keys?.length ?? 0})</div>
							<div class="text-[11px] text-emerald-600">Pagamento confirmado em {formatDate(activeOrder.paidAt)}</div>
						</div>
						<div class="flex gap-2">
							<button type="button" onclick={() => copyOrderKeys(activeOrder)} class="btn-xs"><Icon name="copy" size={13} /> Copiar todas</button>
							<button type="button" onclick={() => exportOrderKeysCsv(activeOrder)} class="btn-xs"><Icon name="download" size={13} /> CSV</button>
						</div>
					</div>
					<div class="max-h-64 space-y-1.5 overflow-y-auto">
						{#each activeOrder.keys ?? [] as k}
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
					Pedido cancelado em {formatDate(activeOrder.cancelledAt)}{#if activeOrder.cancelReason} · {activeOrder.cancelReason}{/if}
				</div>
			{/if}
			{#if activeOrder.notes}<div class="rounded-2xl bg-[#0f1218] p-3.5 text-xs text-slate-500"><span class="font-bold text-slate-600">Observação:</span> {activeOrder.notes}</div>{/if}
		</div>
	{/if}
</Modal>

<Modal open={saleOpen} title="Registrar venda ao cliente" subtitle={saleKey ? `${saleKey.productName || saleKey.sku} · key ${saleKey.keyPlain || `••••-${saleKey.keyHint}`}` : ''} onclose={() => (saleOpen = false)} size="md">
	<form onsubmit={createSale} class="space-y-4">
		{#if error}<div class="alert-error"><Icon name="alert" size={17} class="mt-0.5 shrink-0" /><span>{error}</span></div>{/if}
		<div class="grid gap-4 sm:grid-cols-2">
			<label class="block">
				<span class="label">Nome do cliente</span>
				<input type="text" bind:value={saleForm.clientName} required minlength="2" maxlength="80" placeholder="Nome do cliente" class="input" />
			</label>
			<label class="block">
				<span class="label">Contato (opcional)</span>
				<input type="text" bind:value={saleForm.clientContact} maxlength="120" placeholder="WhatsApp, Discord…" class="input" />
			</label>
			<label class="block">
				<span class="label">Valor cobrado do cliente (R$; 0 = grátis)</span>
				<input type="number" step="0.01" min="0" bind:value={saleForm.amount} required class="input" />
			</label>
			<label class="block">
				<span class="label">Forma de pagamento</span>
				<select bind:value={saleForm.paymentMethod} class="select">
					{#each paymentMethods as m}<option value={m.value}>{m.label}</option>{/each}
				</select>
			</label>
			<label class="block">
				<span class="label">Situação do pagamento</span>
				<select bind:value={saleForm.paymentStatus} class="select">
					<option value="pending">A receber (pendente)</option>
					<option value="paid">Recebido</option>
				</select>
			</label>
			<label class="block">
				<span class="label">Observações (opcional)</span>
				<input type="text" bind:value={saleForm.notes} maxlength="300" placeholder="Detalhes da venda" class="input" />
			</label>
		</div>
		<div class="rounded-2xl bg-violet-50/70 p-3.5 text-xs text-violet-300">
			O cliente será criado em <strong>Meus Clientes</strong> e a venda aparecerá em <strong>Minhas Vendas</strong> com o status escolhido. Você poderá marcar como recebida depois.
		</div>
		<div class="flex justify-end gap-2">
			<button type="button" onclick={() => (saleOpen = false)} class="btn-secondary">Cancelar</button>
			<button type="submit" disabled={busy} class="btn-primary">
				{#if busy}<Icon name="loader" size={16} class="animate-spin" />{/if}
				Registrar venda
			</button>
		</div>
	</form>
</Modal>
