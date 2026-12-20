<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, copyText, formatDate, formatMoney, formatNumber, formatPercent } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import StatCard from '#lib/components/StatCard.svelte';

	let resellers = $state<any[]>([]);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');
	let createdCreds = $state<{ email: string; password: string } | null>(null);

	let modalOpen = $state(false);
	let editing = $state<any>(null);
	let form = $state({
		email: '',
		displayName: '',
		password: '',
		discountPercent: '',
		contact: '',
		notes: '',
		active: true
	});

	let totals = $derived.by(() => {
		let active = 0;
		let ordersRevenue = 0;
		let receivables = 0;
		let salesRevenue = 0;
		for (const r of resellers) {
			if (r.active) active++;
			ordersRevenue += Number(r.metrics?.ordersRevenue ?? 0);
			receivables += Number(r.metrics?.receivables ?? 0);
			salesRevenue += Number(r.metrics?.salesRevenue ?? 0);
		}
		return { active, ordersRevenue, receivables, salesRevenue };
	});

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListResellers');
			resellers = res.resellers ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao listar revendedores.';
		} finally {
			loading = false;
		}
	}

	function openNew() {
		editing = null;
		form = { email: '', displayName: '', password: '', discountPercent: '', contact: '', notes: '', active: true };
		modalOpen = true;
		error = '';
		success = '';
		createdCreds = null;
	}

	function openEdit(r: any) {
		editing = r;
		form = {
			email: r.email || '',
			displayName: r.displayName || '',
			password: '',
			discountPercent: r.discountPercent !== null && r.discountPercent !== undefined ? String(r.discountPercent) : '',
			contact: r.contact || '',
			notes: r.notes || '',
			active: r.active !== false
		};
		modalOpen = true;
		error = '';
		success = '';
	}

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		success = '';
		createdCreds = null;
		try {
			const discount = form.discountPercent === '' ? null : Number(form.discountPercent);
			if (editing) {
				await callFn('adminUpdateReseller', {
					uid: editing.uid,
					displayName: form.displayName || form.email,
					discountPercent: discount,
					contact: form.contact,
					notes: form.notes
				});
				if (form.password.trim()) {
					await callFn('adminUpsertReseller', {
						email: editing.email,
						displayName: form.displayName || form.email,
						password: form.password.trim(),
						discountPercent: discount,
						contact: form.contact,
						notes: form.notes
					});
					if (editing.active === false) {
						await callFn('adminUpdateReseller', { uid: editing.uid, active: false });
					}
				}
				success = 'Revendedor atualizado.';
				modalOpen = false;
			} else {
				const res = await callFn('adminUpsertReseller', {
					email: form.email,
					displayName: form.displayName || undefined,
					password: form.password.trim() || undefined,
					discountPercent: discount,
					contact: form.contact,
					notes: form.notes
				});
				if (res.created && res.password) {
					createdCreds = { email: form.email, password: res.password };
					success = 'Revendedor criado. Guarde a senha exibida: ela não será mostrada novamente.';
				} else {
					success = 'Revendedor atualizado.';
				}
				modalOpen = false;
			}
			await load();
		} catch (err: any) {
			error = err?.message || 'Falha ao salvar revendedor.';
		} finally {
			busy = false;
		}
	}

	async function toggleActive(r: any) {
		error = '';
		success = '';
		try {
			await callFn('adminUpdateReseller', { uid: r.uid, active: !r.active });
			success = r.active ? `${r.displayName || r.email} foi desativado.` : `${r.displayName || r.email} foi reativado.`;
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao atualizar revendedor.';
		}
	}

	async function copyCreated() {
		if (!createdCreds) return;
		await copyText(`email=${createdCreds.email}\npassword=${createdCreds.password}`);
		success = 'Credenciais copiadas.';
	}

	onMount(load);
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Revendedores</h1>
			<p class="page-sub">Cadastro de vendedores, desconto individual e métricas de cada parceiro.</p>
		</div>
		<div class="flex gap-2">
			<button type="button" onclick={load} class="btn-secondary" disabled={loading}><Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar</button>
			<button type="button" onclick={openNew} class="btn-primary"><Icon name="userPlus" size={17} /> Novo revendedor</button>
		</div>
	</div>

	{#if error && !modalOpen}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}
	{#if createdCreds}
		<div class="card border-violet-200 bg-violet-50/60 p-4">
			<div class="mb-2 text-sm font-extrabold text-violet-800">Credenciais do novo revendedor — exibição única</div>
			<div class="grid gap-1.5 font-mono text-sm text-violet-900">
				<div>E-mail: <span class="select-all">{createdCreds.email}</span></div>
				<div>Senha: <span class="select-all">{createdCreds.password}</span></div>
			</div>
			<button type="button" onclick={copyCreated} class="btn-soft mt-3"><Icon name="copy" size={15} /> Copiar credenciais</button>
		</div>
	{/if}

	<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
		<StatCard tone="dark" label="Revendedores ativos" value="{totals.active} / {resellers.length}" subtitle="Parceiros cadastrados" icon="store" />
		<StatCard label="Receita de pedidos" value={formatMoney(totals.ordersRevenue)} subtitle="PIX pagos pelos revendedores" icon="dollar" tone="soft" />
		<StatCard label="Vendas a clientes" value={formatMoney(totals.salesRevenue)} subtitle="Vendas recebidas pelos revendedores" icon="cart" tone="soft" />
		<StatCard label="A receber dos clientes" value={formatMoney(totals.receivables)} subtitle="Vendas pendentes dos revendedores" icon="wallet" tone="soft" />
	</div>

	{#if loading}
		<div class="card p-8 text-center text-sm text-slate-400">Carregando revendedores…</div>
	{:else if !resellers.length}
		<div class="card flex flex-col items-center justify-center gap-3 p-12 text-center">
			<div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"><Icon name="store" size={26} /></div>
			<div>
				<h2 class="text-base font-extrabold text-slate-900">Nenhum revendedor cadastrado</h2>
				<p class="mt-1 text-sm text-slate-400">Cadastre vendedores para que comprem keys com desconto via PIX e revendam aos clientes.</p>
			</div>
			<button type="button" onclick={openNew} class="btn-primary mt-1"><Icon name="userPlus" size={17} /> Cadastrar revendedor</button>
		</div>
	{:else}
		<div class="grid gap-4 xl:grid-cols-2">
			{#each resellers as r}
				{@const m = r.metrics ?? {}}
				<article class="card p-5">
					<div class="flex items-start justify-between gap-3">
						<div class="flex min-w-0 items-center gap-3">
							<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-[#3b0f7a] text-sm font-extrabold text-white">
								{(r.displayName || r.email || 'R').slice(0, 2).toUpperCase()}
							</div>
							<div class="min-w-0">
								<h2 class="truncate text-base font-extrabold tracking-tight text-slate-900">{r.displayName || 'Sem nome'}</h2>
								<div class="truncate text-xs text-slate-400">{r.email}</div>
							</div>
						</div>
						<span class="badge {r.active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-600'}">
							{r.active ? 'Ativo' : 'Inativo'}
						</span>
					</div>

					<div class="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
						<span class="rounded-full bg-violet-50 px-2.5 py-1 text-violet-700">
							{r.discountPercent !== null && r.discountPercent !== undefined ? `Desconto individual ${formatPercent(r.discountPercent)}` : 'Desconto padrão do produto'}
						</span>
						{#if r.contact}<span class="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{r.contact}</span>{/if}
						<span class="rounded-full bg-slate-100 px-2.5 py-1 text-slate-500">Desde {formatDate(r.createdAt)}</span>
					</div>

					<div class="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
						<div class="rounded-2xl bg-[#fbfaff] p-3">
							<div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Keys</div>
							<div class="mt-1 text-lg font-extrabold text-slate-900">{formatNumber(m.keysTotal)}</div>
							<div class="text-[10px] text-slate-400">{m.keysAvailable ?? 0} disp. · {m.keysActive ?? 0} ativas</div>
						</div>
						<div class="rounded-2xl bg-[#fbfaff] p-3">
							<div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Clientes</div>
							<div class="mt-1 text-lg font-extrabold text-slate-900">{formatNumber(m.clientsCount)}</div>
							<div class="text-[10px] text-slate-400">{m.salesCount ?? 0} venda(s)</div>
						</div>
						<div class="rounded-2xl bg-violet-50/70 p-3">
							<div class="text-[10px] font-bold uppercase tracking-wide text-violet-500">Receita pedidos</div>
							<div class="mt-1 text-base font-extrabold text-violet-800">{formatMoney(m.ordersRevenue)}</div>
							<div class="text-[10px] text-violet-500">{m.ordersPaidCount ?? 0} pedido(s) pago(s)</div>
						</div>
						<div class="rounded-2xl bg-amber-50/70 p-3">
							<div class="text-[10px] font-bold uppercase tracking-wide text-amber-600">A receber</div>
							<div class="mt-1 text-base font-extrabold text-amber-800">{formatMoney(m.receivables)}</div>
							<div class="text-[10px] text-amber-600">{m.pendingOrders ?? 0} pedido(s) PIX pendente(s)</div>
						</div>
					</div>

					<div class="mt-4 flex flex-wrap items-center gap-2">
						<button type="button" onclick={() => openEdit(r)} class="btn-soft"><Icon name="pencil" size={15} /> Editar</button>
						<a href="/sales?reseller={r.uid}" class="btn-xs"><Icon name="cart" size={13} /> Vendas</a>
						<a href="/keys?reseller={r.uid}" class="btn-xs"><Icon name="key" size={13} /> Keys</a>
						<button type="button" onclick={() => toggleActive(r)} class={r.active ? 'btn-danger ml-auto' : 'btn-success ml-auto'}>
							<Icon name={r.active ? 'x' : 'check'} size={13} /> {r.active ? 'Desativar' : 'Reativar'}
						</button>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</div>

<Modal open={modalOpen} title={editing ? 'Editar revendedor' : 'Novo revendedor'} subtitle="O desconto individual substitui o desconto padrão dos produtos para este vendedor." onclose={() => (modalOpen = false)} size="md">
	<form onsubmit={save} class="space-y-4">
		{#if error}<div class="alert-error"><Icon name="alert" size={17} class="mt-0.5 shrink-0" /><span>{error}</span></div>{/if}
		<div class="grid gap-4 sm:grid-cols-2">
			<label class="block">
				<span class="label">E-mail de acesso</span>
				<input type="email" bind:value={form.email} required disabled={!!editing} placeholder="revendedor@email.com" class="input" />
			</label>
			<label class="block">
				<span class="label">Nome / apelido</span>
				<input type="text" bind:value={form.displayName} placeholder="Nome do vendedor" maxlength="80" class="input" />
			</label>
			<label class="block">
				<span class="label">{editing ? 'Nova senha (opcional)' : 'Senha (vazio = gerar aleatória)'}</span>
				<input type="text" bind:value={form.password} placeholder={editing ? 'Deixe vazio para manter' : 'Mínimo 8 caracteres'} class="input" autocomplete="new-password" />
			</label>
			<label class="block">
				<span class="label">Desconto individual (%)</span>
				<input type="number" step="0.01" min="0" max="95" bind:value={form.discountPercent} placeholder="Vazio = padrão do produto" class="input" />
				<span class="mt-1 block text-[11px] text-slate-400">Deixe vazio para usar o desconto cadastrado em cada produto.</span>
			</label>
			<label class="block">
				<span class="label">Contato (opcional)</span>
				<input type="text" bind:value={form.contact} placeholder="WhatsApp, Telegram…" maxlength="120" class="input" />
			</label>
			<label class="block">
				<span class="label">Observações (opcional)</span>
				<input type="text" bind:value={form.notes} maxlength="300" placeholder="Anotações internas" class="input" />
			</label>
		</div>
		<div class="flex justify-end gap-2 pt-1">
			<button type="button" onclick={() => (modalOpen = false)} class="btn-secondary">Cancelar</button>
			<button type="submit" disabled={busy} class="btn-primary">
				{#if busy}<Icon name="loader" size={16} class="animate-spin" />{/if}
				{editing ? 'Salvar alterações' : 'Cadastrar revendedor'}
			</button>
		</div>
	</form>
</Modal>
