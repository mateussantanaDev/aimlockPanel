<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDuration, formatMoney, formatPercent } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';
	import Modal from '#lib/components/Modal.svelte';

	let products = $state<any[]>([]);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let modalOpen = $state(false);
	let editing = $state<any>(null);
	let form = $state({
		sku: '',
		name: '',
		description: '',
		durationAmount: 30,
		durationUnit: 'days' as 'days' | 'hours',
		price: 0,
		resellerDiscountPercent: 0,
		active: true
	});

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListProducts');
			products = res.products ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar produtos.';
		} finally {
			loading = false;
		}
	}

	function openNew() {
		editing = null;
		form = { sku: '', name: '', description: '', durationAmount: 30, durationUnit: 'days', price: 0, resellerDiscountPercent: 0, active: true };
		modalOpen = true;
		error = '';
		success = '';
	}

	function openEdit(p: any) {
		editing = p;
		const hours = Number(p.durationHours ?? 0);
		form = {
			sku: p.sku,
			name: p.name,
			description: p.description || '',
			durationAmount: hours > 0 ? hours : Number(p.durationDays ?? 0),
			durationUnit: hours > 0 ? 'hours' : 'days',
			price: Number(p.price ?? 0),
			resellerDiscountPercent: Number(p.resellerDiscountPercent ?? 0),
			active: p.active !== false
		};
		modalOpen = true;
		error = '';
		success = '';
	}

	let previewResellerPrice = $derived.by(() => {
		const price = Number(form.price) || 0;
		const discount = Math.min(95, Math.max(0, Number(form.resellerDiscountPercent) || 0));
		return price * (1 - discount / 100);
	});

	async function save(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		success = '';
		try {
			const durationAmount = Math.max(0, Math.trunc(Number(form.durationAmount) || 0));
			const payload: Record<string, any> = {
				name: form.name,
				description: form.description,
				durationDays: form.durationUnit === 'days' ? durationAmount : 0,
				durationHours: form.durationUnit === 'hours' ? durationAmount : 0,
				price: Number(form.price),
				resellerDiscountPercent: Number(form.resellerDiscountPercent),
				active: form.active
			};
			if (editing) payload.id = editing.id;
			else payload.sku = form.sku;
			await callFn('adminUpsertProduct', payload);
			success = editing ? 'Produto atualizado.' : 'Produto cadastrado.';
			modalOpen = false;
			await load();
		} catch (err: any) {
			error = err?.message || 'Falha ao salvar produto.';
		} finally {
			busy = false;
		}
	}

	async function remove(p: any) {
		if (!confirm(`Excluir o produto "${p.name}"? As keys já geradas continuam válidas.`)) return;
		error = '';
		success = '';
		try {
			await callFn('adminDeleteProduct', { id: p.id });
			success = 'Produto excluído.';
			await load();
		} catch (err: any) {
			error = err?.message || 'Falha ao excluir produto.';
		}
	}

	function durationLabel(days: number, hours?: number): string {
		return formatDuration(days, hours);
	}

	function priceLabel(value: number): string {
		return Number(value) > 0 ? formatMoney(value) : 'Grátis';
	}

	onMount(load);
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Produtos</h1>
			<p class="page-sub">Cadastro de planos, valores de venda e desconto para revendedores.</p>
		</div>
		<button type="button" onclick={openNew} class="btn-primary"><Icon name="plus" size={17} /> Novo produto</button>
	</div>

	{#if error && !modalOpen}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	{#if loading}
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
			{#each Array(3) as _}<div class="h-56 animate-pulse rounded-[26px] bg-white/[0.04]"></div>{/each}
		</div>
	{:else if !products.length}
		<div class="card flex flex-col items-center justify-center gap-3 p-12 text-center">
			<div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-400"><Icon name="package" size={26} /></div>
			<div>
				<h2 class="text-base font-extrabold text-slate-900">Nenhum produto cadastrado</h2>
				<p class="mt-1 text-sm text-slate-400">Cadastre os planos de key com valor e desconto de revendedor.</p>
			</div>
			<button type="button" onclick={openNew} class="btn-primary mt-1"><Icon name="plus" size={17} /> Cadastrar produto</button>
		</div>
	{:else}
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
			{#each products as p}
				<article class="card flex flex-col p-5">
					<div class="flex items-start justify-between gap-3">
						<div class="flex items-center gap-3">
							<div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-[#250a4d] text-white">
								<Icon name="package" size={20} />
							</div>
							<div>
								<h2 class="text-base font-extrabold leading-tight tracking-tight text-slate-900">{p.name}</h2>
								<div class="mt-0.5 flex items-center gap-2 text-[11px] font-semibold text-slate-400">
									<span class="rounded-full bg-violet-50 px-2 py-0.5 font-mono uppercase text-violet-400">{p.sku}</span>
									<span>{durationLabel(p.durationDays, p.durationHours)}</span>
								</div>
							</div>
						</div>
						<span class="badge {p.active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-500'}">
							{p.active ? 'Ativo' : 'Inativo'}
						</span>
					</div>

					{#if p.description}
						<p class="mt-3 text-xs leading-relaxed text-slate-500">{p.description}</p>
					{/if}

					<div class="mt-4 grid grid-cols-2 gap-3">
						<div class="rounded-2xl bg-[#0f1218] p-3.5">
							<div class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Preço de venda</div>
							<div class="mt-1 text-xl font-extrabold tracking-tight text-slate-900">{priceLabel(p.price)}</div>
						</div>
						<div class="rounded-2xl bg-violet-50/80 p-3.5">
							<div class="text-[10px] font-bold uppercase tracking-wide text-violet-500">Preço revendedor</div>
							<div class="mt-1 text-xl font-extrabold tracking-tight text-violet-300">{priceLabel(p.resellerPrice)}</div>
						</div>
					</div>

					<div class="mt-3 flex items-center justify-between rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-xs">
						<span class="font-semibold text-emerald-700">Desconto do revendedor</span>
						<span class="font-extrabold text-emerald-800">{formatPercent(p.resellerDiscountPercent)}</span>
					</div>

					<div class="mt-4 flex items-center gap-2">
						<button type="button" onclick={() => openEdit(p)} class="btn-soft flex-1"><Icon name="pencil" size={15} /> Editar</button>
						<button type="button" onclick={() => remove(p)} class="btn-danger"><Icon name="trash" size={14} /> Excluir</button>
					</div>
				</article>
			{/each}
		</div>
	{/if}
</div>

<Modal open={modalOpen} title={editing ? 'Editar produto' : 'Novo produto'} subtitle="Defina o valor de venda e o desconto aplicado aos revendedores." onclose={() => (modalOpen = false)}>
	<form onsubmit={save} class="space-y-4">
		{#if error}
			<div class="alert-error"><Icon name="alert" size={17} class="mt-0.5 shrink-0" /><span>{error}</span></div>
		{/if}
		<div class="grid gap-4 sm:grid-cols-2">
			<label class="block">
				<span class="label">SKU</span>
				<input
					type="text"
					bind:value={form.sku}
					disabled={!!editing}
					required
					placeholder="ex.: 30d"
					class="input font-mono uppercase"
					maxlength="20"
				/>
				{#if editing}<span class="mt-1 block text-[11px] text-slate-400">O SKU não pode ser alterado depois de criado.</span>{/if}
			</label>
			<label class="block">
				<span class="label">Nome do produto</span>
				<input type="text" bind:value={form.name} required placeholder="AIMLOCK — 30 Dias" class="input" maxlength="80" />
			</label>
			<label class="block">
				<span class="label">Duração (0 = Lifetime)</span>
				<input
					type="number"
					min="0"
					max={form.durationUnit === 'hours' ? 87600 : 3650}
					step="1"
					bind:value={form.durationAmount}
					required
					class="input"
				/>
			</label>
			<label class="block">
				<span class="label">Unidade da duração</span>
				<select bind:value={form.durationUnit} class="select">
					<option value="days">Dias</option>
					<option value="hours">Horas</option>
				</select>
				<span class="mt-1 block text-[11px] text-slate-400">Ex.: 3 horas para teste grátis; 30 dias para plano mensal.</span>
			</label>
			<label class="block">
				<span class="label">Preço de venda (R$; 0 = grátis)</span>
				<input type="number" step="0.01" min="0" bind:value={form.price} required class="input" />
			</label>
			<label class="block">
				<span class="label">Desconto para revendedor (%)</span>
				<input type="number" step="0.01" min="0" max="95" bind:value={form.resellerDiscountPercent} required class="input" />
			</label>
			<div class="rounded-2xl bg-violet-50/80 p-3.5">
				<div class="text-[10px] font-bold uppercase tracking-wide text-violet-500">Preço final do revendedor</div>
				<div class="mt-1 text-xl font-extrabold tracking-tight text-violet-300">{formatMoney(previewResellerPrice)}</div>
				<div class="mt-0.5 text-[11px] text-violet-500">Desconto de {formatPercent(Number(form.resellerDiscountPercent) || 0)} sobre {formatMoney(Number(form.price) || 0)}</div>
			</div>
			<label class="block sm:col-span-2">
				<span class="label">Descrição (opcional)</span>
				<textarea rows="2" bind:value={form.description} maxlength="300" class="textarea" placeholder="Detalhes do plano"></textarea>
			</label>
		</div>
		<label class="flex items-center gap-2.5 rounded-xl border border-violet-100 bg-[#0f1218] px-3.5 py-3 text-sm font-semibold text-slate-700">
			<input type="checkbox" bind:checked={form.active} class="h-4 w-4 accent-violet-600" />
			Produto ativo (disponível para compra e venda)
		</label>
		<div class="flex justify-end gap-2 pt-1">
			<button type="button" onclick={() => (modalOpen = false)} class="btn-secondary">Cancelar</button>
			<button type="submit" disabled={busy} class="btn-primary">
				{#if busy}<Icon name="loader" size={16} class="animate-spin" />{/if}
				{editing ? 'Salvar alterações' : 'Cadastrar produto'}
			</button>
		</div>
	</form>
</Modal>
