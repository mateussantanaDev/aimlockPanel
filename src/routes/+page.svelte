<script lang="ts">
	import { onMount } from 'svelte';
	import { authState } from '#lib/auth.svelte';
	import {
		callFn,
		formatDate,
		formatMoney,
		formatNumber,
		formatRelative,
		formatShortDay,
		statusClass,
		statusLabel
	} from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';
	import StatCard from '#lib/components/StatCard.svelte';
	import BarChart from '#lib/components/BarChart.svelte';
	import Donut from '#lib/components/Donut.svelte';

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

	let adminActivePercent = $derived(
		adminData?.keys?.total ? Math.round((adminData.keys.active / adminData.keys.total) * 100) : 0
	);
	let resellerActivePercent = $derived(
		resellerData?.counts?.total ? Math.round((resellerData.counts.active / resellerData.counts.total) * 100) : 0
	);
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Dashboard</h1>
			<p class="page-sub">
				{authState.role === 'admin'
					? 'Visão geral de vendas, keys, revendedores e clientes.'
					: 'Acompanhe suas keys, vendas, clientes e valores a receber.'}
			</p>
		</div>
		<div class="flex items-center gap-2">
			<button type="button" onclick={load} class="btn-secondary" disabled={loading}>
				<Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar
			</button>
			{#if authState.role === 'admin'}
				<a href="/sales?new=1" class="btn-primary"><Icon name="plus" size={17} /> Nova venda</a>
			{:else}
				<a href="/my-keys" class="btn-primary"><Icon name="plus" size={17} /> Comprar keys</a>
			{/if}
		</div>
	</div>

	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}

	{#if loading && !adminData && !resellerData}
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			{#each Array(4) as _}
				<div class="h-36 animate-pulse rounded-[26px] bg-white/[0.04]"></div>
			{/each}
		</div>
		<div class="grid gap-4 xl:grid-cols-3">
			<div class="h-80 animate-pulse rounded-[26px] bg-white/[0.04] xl:col-span-2"></div>
			<div class="h-80 animate-pulse rounded-[26px] bg-white/[0.04]"></div>
		</div>
	{:else if authState.role === 'admin' && adminData}
		{#if !adminData.pixConfigured}
			<div class="alert-info">
				<Icon name="qr" size={18} class="mt-0.5 shrink-0" />
				<span>
					Nenhuma chave PIX configurada ainda. Os pedidos dos revendedores ficam pendentes sem QR Code até você cadastrar a chave em
					<a href="/settings" class="font-bold underline">Configurações</a>.
				</span>
			</div>
		{/if}

		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<StatCard
				tone="dark"
				label="Receita total"
				value={formatMoney(adminData.revenue.total)}
				subtitle="Este mês: {formatMoney(adminData.revenue.month)}"
				icon="dollar"
			/>
			<StatCard
				label="Vendas realizadas"
				value={formatNumber(adminData.sales.count)}
				subtitle="{formatNumber(adminData.sales.monthCount)} neste mês · {formatMoney(adminData.sales.monthAmount)}"
				icon="cart"
				tone="soft"
				badge={formatMoney(adminData.sales.paidAmount)}
			/>
			<StatCard
				label="Clientes"
				value={formatNumber(adminData.clients)}
				subtitle="Keys ativas: {formatNumber(adminData.keys.active)} de {formatNumber(adminData.keys.total)}"
				icon="users"
				tone="soft"
			/>
			<StatCard
				label="Keys ativas"
				value={formatNumber(adminData.keys.active)}
				subtitle="Não usadas: {formatNumber(adminData.keys.unused)} · Expiradas: {formatNumber(adminData.keys.expired)}"
				icon="key"
				tone="soft"
			/>
		</div>

		<div class="grid gap-4 xl:grid-cols-3">
			<section class="card p-5 xl:col-span-2">
				<div class="mb-4 flex flex-wrap items-start justify-between gap-2">
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">Receita nos últimos 7 dias</h2>
						<p class="mt-0.5 text-xs text-slate-400">Pedidos PIX pagos + vendas diretas</p>
					</div>
					<div class="rounded-xl bg-violet-50 px-3 py-2 text-right">
						<div class="text-[10px] font-bold uppercase tracking-wide text-violet-500">No período</div>
						<div class="text-sm font-extrabold text-[#f0e9ff]">
							{formatMoney(adminData.chart.reduce((a: number, b: any) => a + b.value, 0))}
						</div>
					</div>
				</div>
				<BarChart data={adminData.chart} height={190} format="money" />
				<div class="mt-4 grid grid-cols-2 gap-3 border-t border-violet-50 pt-4 sm:grid-cols-4">
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Receita de pedidos</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatMoney(adminData.revenue.orders)}</div>
					</div>
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Vendas diretas</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatMoney(adminData.revenue.direct)}</div>
					</div>
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Keys p/ revendedores</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatNumber(adminData.keysSoldToResellers)}</div>
					</div>
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Lucro vendas diretas</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatMoney(adminData.sales.profitPaid)}</div>
					</div>
				</div>
			</section>

			<section class="card flex flex-col p-5">
				<div class="mb-3 flex items-start justify-between">
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">Saúde das keys</h2>
						<p class="mt-0.5 text-xs text-slate-400">Distribuição por status</p>
					</div>
					<a href="/keys" class="text-xs font-bold text-violet-400 hover:text-violet-300">Ver todas →</a>
				</div>
				<div class="flex flex-1 flex-col items-center justify-center gap-3 py-2">
					<Donut percent={adminActivePercent} label="{adminActivePercent}%" sub="keys ativas" size={156} />
					<div class="grid w-full grid-cols-2 gap-2 text-xs">
						<div class="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2">
							<span class="font-semibold text-emerald-700">Ativas</span>
							<span class="font-extrabold text-emerald-800">{adminData.keys.active}</span>
						</div>
						<div class="flex items-center justify-between rounded-xl bg-violet-50 px-3 py-2">
							<span class="font-semibold text-violet-300">Não usadas</span>
							<span class="font-extrabold text-violet-300">{adminData.keys.unused}</span>
						</div>
						<div class="flex items-center justify-between rounded-xl bg-orange-50 px-3 py-2">
							<span class="font-semibold text-orange-700">Expiradas</span>
							<span class="font-extrabold text-orange-800">{adminData.keys.expired}</span>
						</div>
						<div class="flex items-center justify-between rounded-xl bg-red-50 px-3 py-2">
							<span class="font-semibold text-red-700">Revogadas</span>
							<span class="font-extrabold text-red-800">{adminData.keys.revoked}</span>
						</div>
					</div>
				</div>
			</section>
		</div>

		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<StatCard
				label="A receber"
				value={formatMoney(adminData.receivables.total)}
				subtitle="Vendas pendentes {formatMoney(adminData.receivables.salesPending)} · PIX {formatMoney(adminData.receivables.ordersPending)}"
				icon="wallet"
				tone="soft"
			/>
			<StatCard
				label="Pedidos PIX pendentes"
				value={formatNumber(adminData.orders.pendingCount)}
				subtitle="{formatMoney(adminData.orders.pendingAmount)} aguardando confirmação"
				icon="qr"
				tone="soft"
			/>
			<StatCard
				label="Receita de revendedores"
				value={formatMoney(adminData.orders.paidRevenue)}
				subtitle="{formatNumber(adminData.orders.paidCount)} pedidos pagos · {formatNumber(adminData.orders.keysSold)} keys"
				icon="store"
				tone="soft"
			/>
			<StatCard
				label="Revendedores"
				value={formatNumber(adminData.resellers)}
				subtitle="Produtos cadastrados: {formatNumber(adminData.products)} · Release {adminData.currentRelease || '—'}"
				icon="users"
				tone="soft"
			/>
		</div>

		<div class="grid gap-4 xl:grid-cols-3">
			<section class="card p-5">
				<div class="mb-4 flex items-center justify-between">
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Pedidos PIX recentes</h2>
					<a href="/orders" class="text-xs font-bold text-violet-400 hover:text-violet-300">Gerenciar →</a>
				</div>
				<div class="space-y-2.5">
					{#each adminData.recentOrders as o}
						<a href="/orders?search={o.number}" class="flex items-center gap-3 rounded-2xl border border-violet-50 bg-[#11151d] px-3.5 py-3 transition hover:border-violet-200 hover:bg-violet-50/50">
							<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-300">
								<Icon name="qr" size={17} />
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate text-sm font-bold text-slate-800">#{o.number} · {o.resellerName}</div>
								<div class="truncate text-[11px] text-slate-400">{o.productName} × {o.quantity} · {formatShortDay(o.createdAt)}</div>
							</div>
							<div class="text-right">
								<div class="text-sm font-extrabold text-slate-800">{formatMoney(o.total)}</div>
								<span class="badge mt-1 {statusClass(o.status)}">{statusLabel(o.status, 'order')}</span>
							</div>
						</a>
					{:else}
						<div class="rounded-2xl border border-dashed border-violet-100 p-6 text-center text-sm text-slate-400">
							Nenhum pedido PIX ainda.
						</div>
					{/each}
				</div>
			</section>

			<section class="card p-5">
				<div class="mb-4 flex items-center justify-between">
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Top revendedores</h2>
					<a href="/resellers" class="text-xs font-bold text-violet-400 hover:text-violet-300">Ver todos →</a>
				</div>
				<div class="space-y-2.5">
					{#each adminData.topResellers as r, i}
						<div class="flex items-center gap-3 rounded-2xl border border-violet-50 bg-[#11151d] px-3.5 py-3">
							<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl {i === 0 ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-300'} text-xs font-extrabold">
								{i + 1}
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate text-sm font-bold text-slate-800">{r.name}</div>
								<div class="truncate text-[11px] text-slate-400">
									{formatNumber(r.ordersPaidCount)} pedidos · {formatNumber(r.keysSold)} keys · {formatNumber(r.salesCount)} vendas a clientes
								</div>
							</div>
							<div class="text-right">
								<div class="text-sm font-extrabold text-violet-300">{formatMoney(r.ordersRevenue)}</div>
								{#if r.receivables > 0}
									<div class="text-[10px] font-semibold text-amber-600">a receber {formatMoney(r.receivables)}</div>
								{/if}
							</div>
						</div>
					{:else}
						<div class="rounded-2xl border border-dashed border-violet-100 p-6 text-center text-sm text-slate-400">
							Nenhum revendedor cadastrado.
						</div>
					{/each}
				</div>
			</section>

			<section class="card p-5">
				<div class="mb-4 flex items-center justify-between">
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Ativações recentes</h2>
					<a href="/activations" class="text-xs font-bold text-violet-400 hover:text-violet-300">Ver logs →</a>
				</div>
				<div class="space-y-2.5">
					{#each adminData.recentActivations as a}
						<div class="flex items-center gap-3 rounded-2xl border border-violet-50 bg-[#11151d] px-3.5 py-3">
							<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl {a.result === 'ok' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
								<Icon name={a.result === 'ok' ? 'checkCircle' : 'alert'} size={17} />
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate font-mono text-xs font-bold text-slate-700">{String(a.keyHash ?? '').slice(0, 10)}…</div>
								<div class="truncate text-[11px] text-slate-400">Loader {a.loaderVersion ?? '—'} · release {a.release ?? '—'}</div>
							</div>
							<div class="text-right">
								<span class="badge {statusClass(a.result)}">{a.result}</span>
								<div class="mt-1 text-[10px] text-slate-400">{formatRelative(a.createdAt)}</div>
							</div>
						</div>
					{:else}
						<div class="rounded-2xl border border-dashed border-violet-100 p-6 text-center text-sm text-slate-400">
							Nenhuma ativação registrada.
						</div>
					{/each}
				</div>
			</section>
		</div>

		<section class="card overflow-hidden">
			<div class="flex items-center justify-between px-5 py-4">
				<div>
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Vendas recentes</h2>
					<p class="mt-0.5 text-xs text-slate-400">Vendas diretas e dos seus revendedores</p>
				</div>
				<a href="/sales" class="text-xs font-bold text-violet-400 hover:text-violet-300">Ver todas →</a>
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
							<th class="th">Status</th>
						</tr>
					</thead>
					<tbody>
						{#each adminData.recentSales as s}
							<tr class="row">
								<td class="td">
									<div class="font-bold text-slate-800">#{s.number}</div>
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
									<span class="rounded-full {s.sellerRole === 'admin' ? 'bg-violet-50 text-violet-300' : 'bg-slate-100 text-slate-600'} px-2.5 py-1 text-[11px] font-bold">
										{s.sellerName}
									</span>
								</td>
								<td class="td font-extrabold text-slate-800">{formatMoney(s.amount)}</td>
								<td class="td"><span class="badge {statusClass(s.paymentStatus)}">{statusLabel(s.paymentStatus, 'sale')}</span></td>
							</tr>
						{:else}
							<tr><td colspan="6" class="td py-8 text-center text-slate-400">Nenhuma venda registrada ainda.</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{:else if authState.role === 'reseller' && resellerData}
		{#if !resellerData.pixConfigured}
			<div class="alert-info">
				<Icon name="qr" size={18} class="mt-0.5 shrink-0" />
				<span>O PIX ainda não foi configurado pelo administrador. Você pode registrar vendas normalmente, mas os pedidos de compra ficarão sem QR Code até a configuração.</span>
			</div>
		{/if}

		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<StatCard
				tone="dark"
				label="Total vendido"
				value={formatMoney(resellerData.sales.totalAmount)}
				subtitle="Este mês: {formatMoney(resellerData.sales.monthAmount)}"
				icon="cart"
			/>
			<StatCard
				label="A receber"
				value={formatMoney(resellerData.sales.receivables)}
				subtitle="{formatNumber(resellerData.sales.pendingCount)} venda(s) pendente(s)"
				icon="wallet"
				tone="soft"
			/>
			<StatCard
				label="Clientes"
				value={formatNumber(resellerData.clients.total)}
				subtitle="Ativos: {formatNumber(resellerData.clients.active)} · aguardando: {formatNumber(resellerData.clients.awaiting_activation)}"
				icon="users"
				tone="soft"
			/>
			<StatCard
				label="Keys disponíveis"
				value={formatNumber(resellerData.counts.available)}
				subtitle="Ativas: {formatNumber(resellerData.counts.active)} · vendidas: {formatNumber(resellerData.counts.sold)}"
				icon="key"
				tone="soft"
			/>
		</div>

		<div class="grid gap-4 xl:grid-cols-3">
			<section class="card p-5 xl:col-span-2">
				<div class="mb-4 flex flex-wrap items-start justify-between gap-2">
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">Suas vendas nos últimos 7 dias</h2>
						<p class="mt-0.5 text-xs text-slate-400">Valor total registrado por dia</p>
					</div>
					<div class="rounded-xl bg-violet-50 px-3 py-2 text-right">
						<div class="text-[10px] font-bold uppercase tracking-wide text-violet-500">No período</div>
						<div class="text-sm font-extrabold text-[#f0e9ff]">
							{formatMoney(resellerData.chart.reduce((a: number, b: any) => a + b.value, 0))}
						</div>
					</div>
				</div>
				<BarChart data={resellerData.chart} height={190} format="money" />
				<div class="mt-4 grid grid-cols-2 gap-3 border-t border-violet-50 pt-4 sm:grid-cols-4">
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Recebido</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatMoney(resellerData.sales.paidAmount)}</div>
					</div>
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Lucro recebido</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatMoney(resellerData.sales.profitPaid)}</div>
					</div>
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Keys ativas</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatNumber(resellerData.counts.active)}</div>
					</div>
					<div>
						<div class="text-[11px] font-semibold text-slate-400">Vendas no mês</div>
						<div class="mt-0.5 text-sm font-extrabold text-slate-800">{formatNumber(resellerData.sales.monthCount)}</div>
					</div>
				</div>
			</section>

			<section class="card flex flex-col p-5">
				<div class="mb-3 flex items-start justify-between">
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">Suas keys</h2>
						<p class="mt-0.5 text-xs text-slate-400">Status da sua carteira</p>
					</div>
					<a href="/my-keys" class="text-xs font-bold text-violet-400 hover:text-violet-300">Comprar →</a>
				</div>
				<div class="flex flex-1 flex-col items-center justify-center gap-3 py-2">
					<Donut percent={resellerActivePercent} label="{resellerActivePercent}%" sub="keys ativas" size={156} />
					<div class="grid w-full grid-cols-2 gap-2 text-xs">
						<div class="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2">
							<span class="font-semibold text-emerald-700">Ativas</span>
							<span class="font-extrabold text-emerald-800">{resellerData.counts.active}</span>
						</div>
						<div class="flex items-center justify-between rounded-xl bg-violet-50 px-3 py-2">
							<span class="font-semibold text-violet-300">Disponíveis</span>
							<span class="font-extrabold text-violet-300">{resellerData.counts.available}</span>
						</div>
						<div class="flex items-center justify-between rounded-xl bg-sky-50 px-3 py-2">
							<span class="font-semibold text-sky-700">Vendidas</span>
							<span class="font-extrabold text-sky-800">{resellerData.counts.sold}</span>
						</div>
						<div class="flex items-center justify-between rounded-xl bg-orange-50 px-3 py-2">
							<span class="font-semibold text-orange-700">Expiradas</span>
							<span class="font-extrabold text-orange-800">{resellerData.counts.expired}</span>
						</div>
					</div>
				</div>
			</section>
		</div>

		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<StatCard
				label="Pedidos PIX pendentes"
				value={formatNumber(resellerData.orders.pendingCount)}
				subtitle="{formatMoney(resellerData.orders.pendingAmount)} aguardando pagamento"
				icon="qr"
				tone="soft"
			/>
			<StatCard
				label="Keys compradas"
				value={formatNumber(resellerData.orders.paidKeys)}
				subtitle="Investido: {formatMoney(resellerData.orders.paidRevenue)}"
				icon="bag"
				tone="soft"
			/>
			<StatCard
				label="Keys vendidas"
				value={formatNumber(resellerData.counts.sold)}
				subtitle="Registradas para clientes"
				icon="tag"
				tone="soft"
			/>
			<StatCard
				label="Vendas pendentes"
				value={formatNumber(resellerData.sales.pendingCount)}
				subtitle="Valores a receber dos clientes"
				icon="clock"
				tone="soft"
			/>
		</div>

		<div class="grid gap-4 xl:grid-cols-3">
			<section class="card overflow-hidden xl:col-span-2">
				<div class="flex items-center justify-between px-5 py-4">
					<div>
						<h2 class="text-base font-extrabold tracking-tight text-slate-900">Vendas recentes</h2>
						<p class="mt-0.5 text-xs text-slate-400">Últimas vendas registradas por você</p>
					</div>
					<a href="/my-sales" class="text-xs font-bold text-violet-400 hover:text-violet-300">Ver todas →</a>
				</div>
				<div class="table-wrap">
					<table class="w-full text-left">
						<thead class="bg-[#0f1218]">
							<tr>
								<th class="th">Venda</th>
								<th class="th">Cliente</th>
								<th class="th">Produto</th>
								<th class="th">Valor</th>
								<th class="th">Status</th>
							</tr>
						</thead>
						<tbody>
							{#each resellerData.recentSales as s}
								<tr class="row">
									<td class="td">
										<div class="font-bold text-slate-800">#{s.number}</div>
										<div class="text-[11px] text-slate-400">{formatShortDay(s.createdAt)}</div>
									</td>
									<td class="td font-semibold text-slate-700">{s.clientName}</td>
									<td class="td">
										<div class="font-semibold text-slate-700">{s.productName}</div>
										<div class="font-mono text-[11px] text-slate-400">••••-{s.keyHint}</div>
									</td>
									<td class="td font-extrabold text-slate-800">{formatMoney(s.amount)}</td>
									<td class="td"><span class="badge {statusClass(s.paymentStatus)}">{statusLabel(s.paymentStatus, 'sale')}</span></td>
								</tr>
							{:else}
								<tr><td colspan="5" class="td py-8 text-center text-slate-400">Nenhuma venda registrada ainda.</td></tr>
							{/each}
						</tbody>
					</table>
				</div>
			</section>

			<section class="card p-5">
				<div class="mb-4 flex items-center justify-between">
					<h2 class="text-base font-extrabold tracking-tight text-slate-900">Meus pedidos PIX</h2>
					<a href="/my-keys" class="text-xs font-bold text-violet-400 hover:text-violet-300">Comprar →</a>
				</div>
				<div class="space-y-2.5">
					{#each resellerData.recentOrders as o}
						<a href="/my-keys?order={o.id}" class="flex items-center gap-3 rounded-2xl border border-violet-50 bg-[#11151d] px-3.5 py-3 transition hover:border-violet-200 hover:bg-violet-50/50">
							<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-300">
								<Icon name="qr" size={17} />
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate text-sm font-bold text-slate-800">#{o.number} · {o.productName}</div>
								<div class="truncate text-[11px] text-slate-400">Qtd {o.quantity} · {formatShortDay(o.createdAt)}</div>
							</div>
							<div class="text-right">
								<div class="text-sm font-extrabold text-slate-800">{formatMoney(o.total)}</div>
								<span class="badge mt-1 {statusClass(o.status)}">{statusLabel(o.status, 'order')}</span>
							</div>
						</a>
					{:else}
						<div class="rounded-2xl border border-dashed border-violet-100 p-6 text-center text-sm text-slate-400">
							Você ainda não fez pedidos de keys.
						</div>
					{/each}
				</div>
				<div class="mt-4 rounded-2xl bg-violet-50/70 p-3.5 text-xs leading-relaxed text-violet-300">
					<strong>Como funciona:</strong> escolha o produto e a quantidade; geramos um PIX na hora com o seu preço de revendedor. Após o pagamento confirmado, as keys ficam disponíveis para você vender aos seus clientes.
				</div>
			</section>
		</div>
	{/if}
</div>
