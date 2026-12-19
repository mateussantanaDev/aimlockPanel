<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, copyText, formatDate } from '#lib/api';

	let resellers = $state<any[]>([]);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');
	let createdCreds = $state<{ email: string; password: string } | null>(null);

	let email = $state('');
	let displayName = $state('');
	let password = $state('');
	let credits = $state(50);
	let priceTableJson = $state('{\n  "1d": 1,\n  "7d": 5,\n  "30d": 10,\n  "90d": 25\n}');
	let maxKeysPerDay = $state(100);
	let canResetHwid = $state(true);

	async function loadResellers() {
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

	async function createOrUpdate() {
		busy = true;
		error = '';
		success = '';
		createdCreds = null;
		let priceTable: any;
		try {
			priceTable = JSON.parse(priceTableJson);
		} catch {
			error = 'Tabela de preços JSON inválida.';
			busy = false;
			return;
		}
		try {
			const res = await callFn('adminUpsertReseller', {
				email,
				displayName: displayName || undefined,
				password: password || undefined,
				credits: Number(credits),
				priceTable,
				limits: { maxKeysPerDay: Number(maxKeysPerDay), canResetHwid }
			});
			if (res.created && res.password) {
				createdCreds = { email, password: res.password };
				success = 'Revendedor criado. Guarde a senha exibida abaixo: ela não será mostrada novamente.';
			} else {
				success = 'Revendedor atualizado.';
			}
			await loadResellers();
		} catch (e: any) {
			error = e?.message || 'Falha ao salvar revendedor.';
		} finally {
			busy = false;
		}
	}

	async function adjustCredits(r: any) {
		const input = prompt(`Créditos para ${r.email} (use - para remover, ex: 50 ou -10):`, '10');
		if (input === null) return;
		const delta = Number(input);
		if (!Number.isFinite(delta) || !Number.isInteger(delta)) {
			error = 'Valor inválido.';
			return;
		}
		error = '';
		try {
			await callFn('adminUpdateReseller', { uid: r.uid, creditsDelta: delta });
			success = 'Créditos atualizados.';
			await loadResellers();
		} catch (e: any) {
			error = e?.message || 'Falha ao ajustar créditos.';
		}
	}

	async function toggleActive(r: any) {
		error = '';
		try {
			await callFn('adminUpdateReseller', { uid: r.uid, active: !r.active });
			success = r.active ? 'Revendedor desativado.' : 'Revendedor reativado.';
			await loadResellers();
		} catch (e: any) {
			error = e?.message || 'Falha ao atualizar revendedor.';
		}
	}

	async function copyCreated() {
		if (!createdCreds) return;
		await copyText(`email=${createdCreds.email}\npassword=${createdCreds.password}`);
		success = 'Credenciais copiadas.';
	}

	onMount(loadResellers);
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<h1 class="text-2xl font-semibold">Revendedores</h1>

	{#if error}
		<div class="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>
	{/if}
	{#if success}
		<div class="rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">{success}</div>
	{/if}
	{#if createdCreds}
		<div class="rounded-xl border border-violet-500/40 bg-violet-950/30 p-4">
			<div class="mb-2 text-sm font-medium text-violet-200">Credenciais do novo revendedor (uma única exibição)</div>
			<div class="grid gap-2 font-mono text-sm">
				<div>E-mail: <span class="select-all text-violet-100">{createdCreds.email}</span></div>
				<div>Senha: <span class="select-all text-violet-100">{createdCreds.password}</span></div>
			</div>
			<button onclick={copyCreated} class="mt-3 rounded border border-violet-500/40 px-2.5 py-1 text-xs text-violet-200 hover:bg-violet-500/10">Copiar credenciais</button>
		</div>
	{/if}

	<section class="rounded-xl border border-slate-800 bg-slate-900 p-5">
		<h2 class="mb-4 text-lg font-medium">Criar / atualizar revendedor</h2>
		<div class="grid gap-4 md:grid-cols-2">
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">E-mail</span>
				<input type="email" bind:value={email} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">Nome</span>
				<input type="text" bind:value={displayName} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">Senha (vazio = gerar aleatória)</span>
				<input type="text" bind:value={password} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">Créditos iniciais</span>
				<input type="number" min="0" bind:value={credits} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<label class="text-sm md:col-span-2">
				<span class="mb-1 block text-slate-300">Tabela de preços (JSON: SKU → créditos)</span>
				<textarea rows="6" bind:value={priceTableJson} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs"></textarea>
			</label>
			<label class="text-sm">
				<span class="mb-1 block text-slate-300">Máx. keys por dia</span>
				<input type="number" min="0" bind:value={maxKeysPerDay} class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
			</label>
			<label class="flex items-center gap-2 pt-6 text-sm text-slate-300">
				<input type="checkbox" bind:checked={canResetHwid} />
				Pode resetar HWID
			</label>
		</div>
		<button onclick={createOrUpdate} disabled={busy} class="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500 disabled:opacity-50">
			{busy ? 'Salvando…' : 'Salvar revendedor'}
		</button>
	</section>

	<section class="rounded-xl border border-slate-800 bg-slate-900">
		<div class="flex items-center justify-between border-b border-slate-800 px-4 py-3">
			<div class="text-sm font-medium text-slate-300">Revendedores cadastrados</div>
			<button onclick={loadResellers} class="rounded border border-slate-700 px-2.5 py-1 text-xs hover:bg-slate-800">Atualizar</button>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="text-xs uppercase text-slate-500">
					<tr>
						<th class="px-4 py-2">E-mail</th>
						<th class="px-4 py-2">Nome</th>
						<th class="px-4 py-2">Status</th>
						<th class="px-4 py-2">Créditos</th>
						<th class="px-4 py-2">Preços</th>
						<th class="px-4 py-2">Criado</th>
						<th class="px-4 py-2">Ações</th>
					</tr>
				</thead>
				<tbody>
					{#if loading}
						<tr><td colspan="7" class="px-4 py-6 text-center text-slate-500">Carregando…</td></tr>
					{:else}
						{#each resellers as r}
							<tr class="border-t border-slate-800/70">
								<td class="px-4 py-2">{r.email}</td>
								<td class="px-4 py-2">{r.displayName || '—'}</td>
								<td class="px-4 py-2">
									<span class="rounded-full border px-2 py-0.5 text-xs {r.active ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-red-500/30 bg-red-500/10 text-red-300'}">
										{r.active ? 'ativo' : 'inativo'}
									</span>
								</td>
								<td class="px-4 py-2 font-semibold text-violet-300">{r.credits}</td>
								<td class="px-4 py-2 font-mono text-xs text-slate-400">
									{Object.entries(r.priceTable ?? {}).map(([k, v]) => `${k}=${v}`).join(' · ') || '—'}
								</td>
								<td class="px-4 py-2 text-slate-400">{formatDate(r.createdAt)}</td>
								<td class="px-4 py-2">
									<div class="flex flex-wrap gap-1.5">
										<button onclick={() => adjustCredits(r)} class="rounded border border-sky-500/40 px-2 py-1 text-xs text-sky-300 hover:bg-sky-500/10">Créditos</button>
										<button onclick={() => toggleActive(r)} class="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800">
											{r.active ? 'Desativar' : 'Ativar'}
										</button>
									</div>
								</td>
							</tr>
						{:else}
							<tr><td colspan="7" class="px-4 py-6 text-center text-slate-500">Nenhum revendedor cadastrado.</td></tr>
						{/each}
					{/if}
				</tbody>
			</table>
		</div>
	</section>
</div>
