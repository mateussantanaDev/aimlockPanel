<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, copyText, downloadCsv, formatDate, formatDay, statusClass } from '#lib/api';

	let keys = $state<any[]>([]);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	// filtros
	let statusFilter = $state('');
	let search = $state('');

	// geração
	let count = $state(1);
	let sku = $state('30d');
	let durationDays = $state(30);
	let notes = $state('');
	let generated = $state<any[]>([]);
	let generatedBatch = $state('');

	const skuOptions = [
		{ value: '1d', label: '1 dia', days: 1 },
		{ value: '7d', label: '7 dias', days: 7 },
		{ value: '30d', label: '30 dias', days: 30 },
		{ value: '90d', label: '90 dias', days: 90 },
		{ value: 'lifetime', label: 'Lifetime (sem expiração)', days: 0 }
	];

	function onSkuChange() {
		const f = skuOptions.find((o) => o.value === sku);
		if (f) durationDays = f.days;
	}

	async function loadKeys() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListKeys', {
				status: statusFilter || undefined,
				search: search || undefined,
				limit: 200
			});
			keys = res.keys ?? [];
		} catch (e: any) {
			error = e?.message || 'Falha ao listar keys.';
		} finally {
			loading = false;
		}
	}

	async function generate() {
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('adminGenerateKeys', {
				count: Number(count),
				sku,
				durationDays: Number(durationDays),
				notes
			});
			generated = res.keys ?? [];
			generatedBatch = res.batchId;
			success = `${generated.length} key(s) geradas. Copie agora: elas não poderão ser exibidas novamente.`;
			await loadKeys();
		} catch (e: any) {
			error = e?.message || 'Falha ao gerar keys.';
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
		const input = prompt('Nova data de expiração (AAAA-MM-DD) ou vazio para sem expiração:', '');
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
			`nver-keys-${generatedBatch.slice(0, 8)}.csv`,
			['key', 'keyHint', 'sku', 'durationDays'],
			generated.map((k) => [k.key, k.keyHint, k.sku, k.durationDays])
		);
	}

	onMount(loadKeys);
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-semibold">Keys</h1>
			<p class="text-sm text-slate-400">Geração, revogação, reset de HWID e validade</p>
		</div>
	</div>

	{#if error}
		<div class="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>
	{/if}
	{#if success}
		<div class="rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">{success}</div>
	{/if}

	<section class="rounded-xl border border-slate-800 bg-slate-900 p-5">
		<h2 class="mb-4 text-lg font-medium">Gerar keys</h2>
		<div class="grid gap-4 md:grid-cols-5">
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">Quantidade</span>
				<input type="number" min="1" max="100" bind:value={count} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">Plano / SKU</span>
				<select bind:value={sku} onchange={onSkuChange} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
					{#each skuOptions as o}
						<option value={o.value}>{o.label}</option>
					{/each}
				</select>
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">Duração (dias; 0 = lifetime)</span>
				<input type="number" min="0" max="3650" bind:value={durationDays} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<label class="text-sm md:col-span-2">
				<span class="mb-1 block text-slate-300">Observação</span>
				<input type="text" bind:value={notes} maxlength="300" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" placeholder="lote, cliente, etc." />
			</label>
		</div>
		<button onclick={generate} disabled={busy} class="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500 disabled:opacity-50">
			{busy ? 'Gerando…' : 'Gerar keys'}
		</button>

		{#if generated.length}
			<div class="mt-5 rounded-lg border border-violet-500/30 bg-violet-950/20 p-4">
				<div class="mb-2 flex flex-wrap items-center justify-between gap-2">
					<div class="text-sm font-medium text-violet-200">Keys geradas (exibidas apenas agora)</div>
					<div class="flex gap-2">
						<button onclick={copyKeys} class="rounded border border-slate-700 px-2.5 py-1 text-xs hover:bg-slate-800">Copiar todas</button>
						<button onclick={exportCsv} class="rounded border border-slate-700 px-2.5 py-1 text-xs hover:bg-slate-800">Baixar CSV</button>
					</div>
				</div>
				<div class="max-h-52 overflow-auto rounded bg-slate-950 p-3 font-mono text-xs text-violet-200">
					{#each generated as g}
						<div class="select-all">{g.key}</div>
					{/each}
				</div>
			</div>
		{/if}
	</section>

	<section class="rounded-xl border border-slate-800 bg-slate-900">
		<div class="flex flex-wrap items-end gap-3 border-b border-slate-800 p-4">
			<label class="text-sm">
				<span class="mb-1 block text-slate-400">Status</span>
				<select bind:value={statusFilter} onchange={loadKeys} class="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
					<option value="">Todos</option>
					<option value="unused">unused</option>
					<option value="active">active</option>
					<option value="expired">expired</option>
					<option value="revoked">revoked</option>
				</select>
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-slate-400">Buscar</span>
				<input type="text" bind:value={search} placeholder="hint, nota, sku, hash" class="w-64 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<button onclick={loadKeys} class="rounded-lg border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800">Filtrar</button>
			<span class="ml-auto text-xs text-slate-500">{keys.length} key(s)</span>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="text-xs uppercase text-slate-500">
					<tr>
						<th class="px-4 py-2">Key Hint</th>
						<th class="px-4 py-2">SKU</th>
						<th class="px-4 py-2">Status</th>
						<th class="px-4 py-2">HWID</th>
						<th class="px-4 py-2">Expira</th>
						<th class="px-4 py-2">Criada</th>
						<th class="px-4 py-2">Notas</th>
						<th class="px-4 py-2">Ações</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="8" class="px-4 py-6 text-center text-slate-500">Carregando…</td></tr>
					{:else}
						{#each keys as k}
							<tr class="border-t border-slate-800/70 align-top">
								<td class="px-4 py-2 font-mono">••••-{k.keyHint}</td>
								<td class="px-4 py-2">{k.sku} <span class="text-xs text-slate-500">({k.durationDays}d)</span></td>
								<td class="px-4 py-2">
									<span class="rounded-full border px-2 py-0.5 text-xs {statusClass(k.status)}">{k.status}</span>
									{#if k.status === 'revoked' && k.revokeReason}
										<div class="mt-1 text-xs text-slate-500">{k.revokeReason}</div>
									{/if}
								</td>
								<td class="px-4 py-2 font-mono text-xs text-slate-400">{k.boundHwidMasked ?? '—'}</td>
								<td class="px-4 py-2 text-slate-400">{k.durationDays === 0 && !k.expiresAt ? 'lifetime' : formatDay(k.expiresAt)}</td>
								<td class="px-4 py-2 text-slate-400">{formatDate(k.createdAt)}</td>
								<td class="max-w-48 truncate px-4 py-2 text-slate-400">{k.notes || '—'}</td>
								<td class="px-4 py-2">
									<div class="flex flex-wrap gap-1.5">
										{#if k.status === 'revoked'}
											<button onclick={() => keyAction(k.keyHash, 'unrevoke')} class="rounded border border-emerald-500/40 px-2 py-1 text-xs text-emerald-300 hover:bg-emerald-500/10">Reativar</button>
										{:else}
											<button onclick={() => revoke(k)} class="rounded border border-red-500/40 px-2 py-1 text-xs text-red-300 hover:bg-red-500/10">Revogar</button>
											{#if k.hasBoundHwid}
												<button onclick={() => resetHwid(k)} class="rounded border border-sky-500/40 px-2 py-1 text-xs text-sky-300 hover:bg-sky-500/10">Reset HWID</button>
											{/if}
											<button onclick={() => setExpiry(k)} class="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800">Validade</button>
										{/if}
										<button onclick={() => removeKey(k)} class="rounded border border-slate-700 px-2 py-1 text-xs text-slate-400 hover:bg-slate-800">Excluir</button>
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="8" class="px-4 py-6 text-center text-slate-500">Nenhuma key encontrada.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>
