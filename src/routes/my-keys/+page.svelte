<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, copyText, downloadCsv, formatDate, formatDay, statusClass } from '#lib/api';

	let keys = $state<any[]>([]);
	let reseller = $state<any>(null);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let count = $state(1);
	let sku = $state('');
	let notes = $state('');
	let generated = $state<any[]>([]);
	let generatedBatch = $state('');
	let totalCost = $state(0);

	let skus = $derived(Object.keys(reseller?.priceTable ?? {}));

	async function load() {
		loading = true;
		error = '';
		try {
			const [dash, list] = await Promise.all([callFn('resellerDashboard'), callFn('resellerListKeys')]);
			reseller = dash.reseller;
			keys = list.keys ?? [];
			if (!sku && skus.length) sku = skus.includes('30d') ? '30d' : skus[0];
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar keys.';
		} finally {
			loading = false;
		}
	}

	async function generate() {
		busy = true;
		error = '';
		success = '';
		try {
			const res = await callFn('resellerGenerateKeys', {
				count: Number(count),
				sku,
				notes
			});
			generated = res.keys ?? [];
			generatedBatch = res.batchId;
			totalCost = res.totalCost ?? 0;
			success = `${generated.length} key(s) geradas. Saldo restante: ${res.remainingCredits} créditos.`;
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao gerar keys.';
		} finally {
			busy = false;
		}
	}

	async function revoke(k: any) {
		if (!confirm(`Revogar a key ••••-${k.keyHint}?`)) return;
		error = '';
		try {
			await callFn('resellerRevokeKey', { keyHash: k.keyHash, reason: 'revogada pelo revendedor' });
			success = 'Key revogada.';
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao revogar key.';
		}
	}

	async function resetHwid(k: any) {
		if (!confirm(`Resetar HWID da key ••••-${k.keyHint}?`)) return;
		error = '';
		try {
			await callFn('resellerResetHwid', { keyHash: k.keyHash });
			success = 'HWID resetado.';
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao resetar HWID.';
		}
	}

	async function copyKeys() {
		await copyText(generated.map((k) => k.key).join('\n'));
		success = 'Keys copiadas.';
	}

	function exportCsv() {
		downloadCsv(
			`nver-reseller-keys-${generatedBatch.slice(0, 8)}.csv`,
			['key', 'keyHint', 'sku', 'durationDays'],
			generated.map((k) => [k.key, k.keyHint, k.sku, k.durationDays])
		);
	}

	onMount(load);
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h1 class="text-2xl font-semibold">Minhas Keys</h1>
			<p class="text-sm text-slate-400">Gerar, acompanhar e revogar suas keys</p>
		</div>
		<div class="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-sm">
			Saldo: <span class="font-semibold text-violet-300">{reseller?.credits ?? '—'}</span> créditos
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
		{#if reseller && !skus.length}
			<div class="text-sm text-amber-300">Nenhum plano configurado para sua conta. Fale com o administrador.</div>
		{:else}
			<div class="grid gap-4 md:grid-cols-4">
				<label class="text-sm">
					<span class="mb-1 block text-slate-300">Quantidade</span>
					<input type="number" min="1" max="50" bind:value={count} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
				</label>
				<label class="text-sm">
					<span class="mb-1 block text-slate-300">Plano</span>
					<select bind:value={sku} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
						{#each skus as s}
							<option value={s}>{s} — {reseller?.priceTable?.[s]} créditos</option>
						{/each}
					</select>
				</label>
				<label class="text-sm md:col-span-2">
					<span class="mb-1 block text-slate-300">Observação</span>
					<input type="text" bind:value={notes} maxlength="300" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
				</label>
			</div>
			<div class="mt-2 text-xs text-slate-500">
				Custo estimado: {reseller?.priceTable?.[sku] ? reseller.priceTable[sku] * Number(count) : 0} créditos
			</div>
			<button onclick={generate} disabled={busy || !sku} class="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500 disabled:opacity-50">
				{busy ? 'Gerando…' : 'Gerar keys'}
			</button>

			{#if generated.length}
				<div class="mt-5 rounded-lg border border-violet-500/30 bg-violet-950/20 p-4">
					<div class="mb-2 flex flex-wrap items-center justify-between gap-2">
						<div class="text-sm font-medium text-violet-200">Keys geradas (custo {totalCost} créditos) — copie agora</div>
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
		{/if}
	</section>

	<section class="rounded-xl border border-slate-800 bg-slate-900">
		<div class="flex items-center justify-between border-b border-slate-800 px-4 py-3">
			<div class="text-sm font-medium text-slate-300">Suas keys</div>
			<button onclick={load} class="rounded border border-slate-700 px-2.5 py-1 text-xs hover:bg-slate-800">Atualizar</button>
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
							<tr class="border-t border-slate-800/70">
								<td class="px-4 py-2 font-mono">••••-{k.keyHint}</td>
								<td class="px-4 py-2">{k.sku}</td>
								<td class="px-4 py-2">
									<span class="rounded-full border px-2 py-0.5 text-xs {statusClass(k.status)}">{k.status}</span>
								</td>
								<td class="px-4 py-2 font-mono text-xs text-slate-400">{k.boundHwidMasked ?? '—'}</td>
								<td class="px-4 py-2 text-slate-400">{k.durationDays === 0 && !k.expiresAt ? 'lifetime' : formatDay(k.expiresAt)}</td>
								<td class="px-4 py-2 text-slate-400">{formatDate(k.createdAt)}</td>
								<td class="max-w-40 truncate px-4 py-2 text-slate-400">{k.notes || '—'}</td>
								<td class="px-4 py-2">
									<div class="flex flex-wrap gap-1.5">
										{#if k.status !== 'revoked'}
											<button onclick={() => revoke(k)} class="rounded border border-red-500/40 px-2 py-1 text-xs text-red-300 hover:bg-red-500/10">Revogar</button>
											{#if k.hasBoundHwid}
												<button onclick={() => resetHwid(k)} class="rounded border border-sky-500/40 px-2 py-1 text-xs text-sky-300 hover:bg-sky-500/10">Reset HWID</button>
											{/if}
										{/if}
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="8" class="px-4 py-6 text-center text-slate-500">Nenhuma key gerada ainda.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>
