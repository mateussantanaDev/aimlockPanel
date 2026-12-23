<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { callFn, copyText, downloadCsv, effectiveHours, formatDate, formatDuration, formatMoney, statusClass, statusLabel } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';

	let keys = $state<any[]>([]);
	let products = $state<any[]>([]);
	let resellers = $state<any[]>([]);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let statusFilter = $state('');
	let productFilter = $state('');
	let resellerFilter = $state(page.url.searchParams.get('reseller') ?? '');
	let search = $state(page.url.searchParams.get('search') ?? '');

	let count = $state(1);
	let productId = $state('');
	let resellerId = $state(page.url.searchParams.get('reseller') ?? '');
	let clientName = $state('');
	let clientContact = $state('');
	let notes = $state('');
	let generated = $state<any[]>([]);
	let generatedBatch = $state('');

	async function loadMeta() {
		try {
			const [prodRes, resRes] = await Promise.all([callFn('adminListProducts'), callFn('adminListResellers')]);
			products = prodRes.products ?? [];
			resellers = resRes.resellers ?? [];
			if (!productId && products.length) {
				productId = (products.find((p) => p.id === '30d') ?? products[0]).id;
			}
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar produtos/revendedores.';
		}
	}

	async function loadKeys() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListKeys', {
				status: statusFilter || undefined,
				productId: productFilter || undefined,
				resellerId: resellerFilter || undefined,
				search: search.trim() || undefined,
				limit: 300
			});
			keys = res.keys ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao listar keys.';
		} finally {
			loading = false;
		}
	}

	async function generate(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('adminGenerateKeys', {
				count: Number(count),
				productId,
				notes,
				resellerId: resellerId || undefined,
				clientName: clientName.trim() || undefined,
				clientContact: clientContact.trim() || undefined
			});
			generated = res.keys ?? [];
			generatedBatch = res.batchId;
			success = `${generated.length} key(s) geradas${resellerId ? ' para o revendedor selecionado' : ''}. Copie agora: o texto completo não é exibido novamente.`;
			clientName = '';
			clientContact = '';
			notes = '';
			await loadKeys();
		} catch (err: any) {
			error = err?.message || 'Falha ao gerar keys.';
		} finally {
			busy = false;
		}
	}

	async function keyAction(keyHash: string, action: string, extra: Record<string, any> = {}) {
		error = '';
		success = '';
		try {
			await callFn('adminUpdateKey', { keyHash, action, ...extra });
			success = 'Key atualizada.';
			await loadKeys();
		} catch (e: any) {
			error = e?.message || 'Falha ao atualizar key.';
		}
	}

	async function revoke(k: any) {
		const reason = prompt('Motivo da revogação:', 'revogada pelo admin');
		if (reason === null) return;
		await keyAction(k.keyHash, 'revoke', { reason });
	}

	async function resetHwid(k: any) {
		if (!confirm(`Resetar o HWID da key ••••-${k.keyHint}?`)) return;
		await keyAction(k.keyHash, 'resetHwid');
	}

	async function setExpiry(k: any) {
		const current = k.expiresAt ? new Date(k.expiresAt).toISOString().slice(0, 10) : '';
		const input = prompt('Nova data de expiração (AAAA-MM-DD) ou vazio para sem expiração:', current);
		if (input === null) return;
		let expiresAt: number | null = null;
		if (input.trim()) {
			const d = new Date(input + 'T23:59:59');
			if (Number.isNaN(d.getTime())) {
				error = 'Data inválida.';
				return;
			}
			expiresAt = d.getTime();
		}
		await keyAction(k.keyHash, 'setExpiry', { expiresAt });
	}

	async function removeKey(k: any) {
		if (!confirm(`Excluir permanentemente a key ••••-${k.keyHint}?`)) return;
		error = '';
		success = '';
		try {
			await callFn('adminDeleteKey', { keyHash: k.keyHash });
			success = 'Key excluída.';
			await loadKeys();
		} catch (e: any) {
			error = e?.message || 'Falha ao excluir key.';
		}
	}

	async function copyKeys() {
		await copyText(generated.map((k) => k.key).join('\n'));
		success = 'Keys copiadas para a área de transferência.';
	}

	function exportCsv() {
		downloadCsv(
			`aimlock-keys-${generatedBatch.slice(0, 8)}.csv`,
			['key', 'keyHint', 'sku', 'durationDays', 'durationHours'],
			generated.map((k) => [k.key, k.keyHint, k.sku, k.durationDays, k.durationHours])
		);
	}

	let selectedProduct = $derived(products.find((p) => p.id === productId));

	onMount(async () => {
		await Promise.all([loadMeta(), loadKeys()]);
	});
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Keys</h1>
			<p class="page-sub">Geração, revogação, reset de HWID e validade de todas as keys.</p>
		</div>
		<button type="button" onclick={loadKeys} class="btn-secondary" disabled={loading}>
			<Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar
		</button>
	</div>

	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	<section class="card p-5">
		<div class="mb-4 flex items-start gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-400"><Icon name="key" size={19} /></div>
			<div>
				<h2 class="text-base font-extrabold tracking-tight text-slate-900">Gerar keys</h2>
				<p class="mt-0.5 text-xs text-slate-400">Escolha o produto cadastrado. Opcionalmente vincule a um revendedor ou cliente.</p>
			</div>
		</div>
		<form onsubmit={generate} class="space-y-4">
			<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
				<label class="block">
					<span class="label">Produto</span>
					<select bind:value={productId} required class="select">
						{#each products as p}
							<option value={p.id}>{p.name} · {p.price > 0 ? formatMoney(p.price) : 'Grátis'}</option>
						{/each}
					</select>
					{#if selectedProduct}
						<span class="mt-1 block text-[11px] text-slate-400">
							{formatDuration(selectedProduct.durationDays, selectedProduct.durationHours)} · revendedor paga {formatMoney(selectedProduct.resellerPrice)}
						</span>
					{/if}
				</label>
				<label class="block">
					<span class="label">Quantidade</span>
					<input type="number" min="1" max="100" bind:value={count} required class="input" />
				</label>
				<label class="block">
					<span class="label">Vincular ao revendedor (opcional)</span>
					<select bind:value={resellerId} class="select">
						<option value="">Sem revendedor (admin)</option>
						{#each resellers as r}
							<option value={r.uid}>{r.displayName || r.email}</option>
						{/each}
					</select>
				</label>
				<label class="block">
					<span class="label">Nome do cliente (opcional)</span>
					<input type="text" bind:value={clientName} maxlength="80" placeholder="Cria o cliente vinculado (qtd 1)" class="input" />
				</label>
				<label class="block">
					<span class="label">Contato do cliente (opcional)</span>
					<input type="text" bind:value={clientContact} maxlength="120" placeholder="WhatsApp, Discord…" class="input" />
				</label>
				<label class="block md:col-span-2 xl:col-span-3">
					<span class="label">Observação</span>
					<input type="text" bind:value={notes} maxlength="300" placeholder="lote, campanha, etc." class="input" />
				</label>
			</div>
			<button type="submit" disabled={busy || !productId} class="btn-primary">
				{#if busy}<Icon name="loader" size={16} class="animate-spin" />{:else}<Icon name="plus" size={16} />{/if}
				{busy ? 'Gerando…' : 'Gerar keys'}
			</button>
		</form>

		{#if generated.length}
			<div class="mt-5 rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
				<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
					<div class="text-sm font-extrabold text-violet-300">Keys geradas — copie agora</div>
					<div class="flex gap-2">
						<button type="button" onclick={copyKeys} class="btn-xs"><Icon name="copy" size={13} /> Copiar todas</button>
						<button type="button" onclick={exportCsv} class="btn-xs"><Icon name="download" size={13} /> Baixar CSV</button>
					</div>
				</div>
				<div class="max-h-52 space-y-1.5 overflow-auto rounded-xl border border-violet-100 bg-[#0d1016] p-3">
					{#each generated as g}
						<div class="select-all font-mono text-xs text-violet-300">{g.key}</div>
					{/each}
				</div>
			</div>
		{/if}
	</section>

	<section class="card overflow-hidden">
		<div class="flex flex-wrap items-end gap-3 border-b border-violet-50 p-4">
			<label class="block">
				<span class="label">Status</span>
				<select bind:value={statusFilter} onchange={loadKeys} class="select min-w-36">
					<option value="">Todos</option>
					<option value="unused">Não usada</option>
					<option value="active">Ativa</option>
					<option value="expired">Expirada</option>
					<option value="revoked">Revogada</option>
				</select>
			</label>
			<label class="block">
				<span class="label">Produto</span>
				<select bind:value={productFilter} onchange={loadKeys} class="select min-w-36">
					<option value="">Todos</option>
					{#each products as p}<option value={p.id}>{p.name}</option>{/each}
				</select>
			</label>
			<label class="block">
				<span class="label">Revendedor</span>
				<select bind:value={resellerFilter} onchange={loadKeys} class="select min-w-40">
					<option value="">Todos</option>
					<option value="__none__">Sem revendedor</option>
					{#each resellers as r}<option value={r.uid}>{r.displayName || r.email}</option>{/each}
				</select>
			</label>
			<label class="block min-w-48 flex-1">
				<span class="label">Buscar</span>
				<input type="text" bind:value={search} placeholder="hint, cliente, nota, sku, hash" class="input" />
			</label>
			<button type="button" onclick={loadKeys} class="btn-soft"><Icon name="filter" size={15} /> Filtrar</button>
			<span class="ml-auto pb-2 text-xs font-semibold text-slate-400">{keys.length} key(s)</span>
		</div>
		<div class="table-wrap">
			<table class="w-full text-left">
				<thead class="bg-[#0f1218]">
					<tr>
						<th class="th">Key</th>
						<th class="th">Produto</th>
						<th class="th">Origem / Cliente</th>
						<th class="th">Status</th>
						<th class="th">HWID</th>
						<th class="th">Expira</th>
						<th class="th">Criada</th>
						<th class="th text-right">Ações</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="8" class="td py-8 text-center text-slate-400">Carregando keys…</td></tr>
					{:else}
						{#each keys as k}
							<tr class="row align-top">
								<td class="td">
									<div class="font-mono font-bold text-slate-800">••••-{k.keyHint}</div>
									{#if k.notes}<div class="mt-0.5 max-w-40 truncate text-[11px] text-slate-400" title={k.notes}>{k.notes}</div>{/if}
								</td>
								<td class="td">
									<div class="font-semibold text-slate-700">{k.productName || k.sku}</div>
									<div class="text-[11px] text-slate-400">{formatDuration(k.durationDays, k.durationHours)}</div>
								</td>
								<td class="td">
									{#if k.resellerId}
										<span class="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-300">{k.resellerName || 'Revendedor'}</span>
									{:else}
										<span class="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">Admin</span>
									{/if}
									{#if k.clientName}<div class="mt-1 text-[11px] font-semibold text-slate-600">{k.clientName}</div>{/if}
								</td>
								<td class="td">
									<span class="badge {statusClass(k.status)}">{statusLabel(k.status, 'key')}</span>
									{#if k.status === 'revoked' && k.revokeReason}<div class="mt-1 max-w-36 truncate text-[11px] text-red-400">{k.revokeReason}</div>{/if}
								</td>
								<td class="td font-mono text-xs text-slate-400">{k.boundHwidMasked ?? '—'}</td>
								<td class="td text-xs text-slate-500">{#if k.expiresAt}{formatDate(k.expiresAt)}{:else if !effectiveHours(k.durationDays, k.durationHours)}Lifetime{:else}—{/if}</td>
								<td class="td text-xs text-slate-400">{formatDate(k.createdAt)}</td>
								<td class="td">
									<div class="flex flex-wrap justify-end gap-1.5">
										{#if k.status === 'revoked'}
											<button type="button" onclick={() => keyAction(k.keyHash, 'unrevoke')} class="btn-success"><Icon name="check" size={13} /> Reativar</button>
										{:else}
											<button type="button" onclick={() => revoke(k)} class="btn-danger">Revogar</button>
											{#if k.hasBoundHwid}
												<button type="button" onclick={() => resetHwid(k)} class="btn-xs"><Icon name="refresh" size={13} /> Reset HWID</button>
											{/if}
											<button type="button" onclick={() => setExpiry(k)} class="btn-xs"><Icon name="calendar" size={13} /> Validade</button>
										{/if}
										<button type="button" onclick={() => removeKey(k)} class="btn-xs text-slate-400"><Icon name="trash" size={13} /></button>
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="8" class="td py-10 text-center text-slate-400">Nenhuma key encontrada.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>
