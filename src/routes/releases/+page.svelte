<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate } from '#lib/api';

	let releases = $state<any[]>([]);
	let currentRelease = $state<string | null>(null);
	let loading = $state(true);
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	let version = $state('');
	let minLoaderVersion = $state('1.0.0');
	let notes = $state('');
	let overwrite = $state(false);
	let driverFile = $state<File | null>(null);
	let cheatFile = $state<File | null>(null);
	let iqvw64eFile = $state<File | null>(null);
	let uploading = $state(false);
	let uploadStatus = $state('');

	const UPLOAD_FILES = [
		{ kind: 'driver', label: 'driver.sys', get: () => driverFile },
		{ kind: 'cheat', label: 'cheat.bin', get: () => cheatFile },
		{ kind: 'iqvw64e', label: 'iqvw64e.sys', get: () => iqvw64eFile }
	] as const;

	async function load() {
		loading = true;
		error = '';
		try {
			const res = await callFn('adminListReleases');
			releases = res.releases ?? [];
			currentRelease = res.currentRelease ?? null;
		} catch (e: any) {
			error = e?.message || 'Falha ao carregar releases.';
		} finally {
			loading = false;
		}
	}

	function fileEntries(r: any): Array<[string, any]> {
		return Object.entries((r?.files ?? {}) as Record<string, any>);
	}

	async function publish(v: string) {
		if (!confirm(`Definir a release ${v} como atual?`)) return;
		busy = true;
		error = '';
		success = '';
		try {
			await callFn('adminPublishRelease', { version: v });
			success = `Release ${v} publicada como atual.`;
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao publicar release.';
		} finally {
			busy = false;
		}
	}

	async function uploadRelease() {
		if (uploading) return;
		error = '';
		success = '';
		const v = version.trim();
		if (!v) {
			error = 'Informe a versão da release.';
			return;
		}
		for (const item of UPLOAD_FILES) {
			if (!item.get()) {
				error = `Selecione o arquivo ${item.label}.`;
				return;
			}
		}

		uploading = true;
		uploadStatus = 'Preparando upload…';
		try {
			const prep = await callFn<{
				version: string;
				uploads: Record<string, { path: string; url: string }>;
			}>('adminPrepareReleaseUpload', { version: v, overwrite });

			for (let i = 0; i < UPLOAD_FILES.length; i++) {
				const item = UPLOAD_FILES[i];
				const file = item.get()!;
				const target = prep.uploads?.[item.kind];
				if (!target?.url) throw new Error(`URL de upload ausente para ${item.label}.`);
				uploadStatus = `Enviando ${item.label} (${i + 1}/${UPLOAD_FILES.length})…`;
				const res = await fetch(target.url, {
					method: 'PUT',
					headers: { 'Content-Type': 'application/octet-stream' },
					body: file
				});
				if (!res.ok) {
					throw new Error(`Falha ao enviar ${item.label} (HTTP ${res.status}).`);
				}
			}

			uploadStatus = 'Finalizando release (calculando hashes)…';
			await callFn('adminFinalizeRelease', {
				version: v,
				minLoaderVersion: minLoaderVersion.trim() || '1.0.0',
				notes: notes.trim()
			});

			success = `Release ${v} enviada e cadastrada (não publicada). Use "Publicar" para torná-la atual.`;
			version = '';
			minLoaderVersion = '1.0.0';
			notes = '';
			overwrite = false;
			driverFile = null;
			cheatFile = null;
			iqvw64eFile = null;
			await load();
		} catch (e: any) {
			error = e?.message || 'Falha ao enviar release.';
		} finally {
			uploading = false;
			uploadStatus = '';
		}
	}

	onMount(load);
</script>

<div class="mx-auto max-w-6xl space-y-6">
	<div>
		<h1 class="text-2xl font-semibold">Releases</h1>
		<p class="text-sm text-slate-400">Versões de driver/cheat/iqvw64e no Storage e release ativa</p>
	</div>

	{#if error}
		<div class="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>
	{/if}
	{#if success}
		<div class="rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">{success}</div>
	{/if}

	<form onsubmit={(e) => { e.preventDefault(); uploadRelease(); }} class="rounded-xl border border-slate-800 bg-slate-900 p-4">
		<div class="mb-3 text-sm font-medium text-slate-300">Enviar nova release</div>
		<div class="grid gap-3 md:grid-cols-3">
			<label class="block">
				<span class="mb-1 block text-xs text-slate-400">Versão</span>
				<input
					type="text"
					bind:value={version}
					placeholder="1.0.1"
					disabled={uploading}
					required
					maxlength="64"
					pattern="[0-9A-Za-z._\-]+"
					class="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 disabled:opacity-50"
				/>
			</label>
			<label class="block">
				<span class="mb-1 block text-xs text-slate-400">Loader mínimo</span>
				<input
					type="text"
					bind:value={minLoaderVersion}
					placeholder="1.0.0"
					disabled={uploading}
					maxlength="32"
					class="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 disabled:opacity-50"
				/>
			</label>
			<label class="block">
				<span class="mb-1 block text-xs text-slate-400">Observações</span>
				<input
					type="text"
					bind:value={notes}
					placeholder="Notas da versão"
					disabled={uploading}
					maxlength="1000"
					class="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-200 disabled:opacity-50"
				/>
			</label>
		</div>

		<div class="mt-3 grid gap-3 md:grid-cols-3">
			<label class="block">
				<span class="mb-1 block text-xs text-slate-400">driver.sys</span>
				<input
					type="file"
					accept=".sys,application/octet-stream"
					disabled={uploading}
					onchange={(e) => { driverFile = (e.currentTarget as HTMLInputElement).files?.[0] ?? null; }}
					class="block w-full text-xs text-slate-400 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2 file:py-1 file:text-xs file:text-slate-200 disabled:opacity-50"
				/>
				{#if driverFile}<span class="mt-1 block truncate text-[11px] text-slate-500">{driverFile.name} · {driverFile.size} bytes</span>{/if}
			</label>
			<label class="block">
				<span class="mb-1 block text-xs text-slate-400">cheat.bin</span>
				<input
					type="file"
					accept=".bin,application/octet-stream"
					disabled={uploading}
					onchange={(e) => { cheatFile = (e.currentTarget as HTMLInputElement).files?.[0] ?? null; }}
					class="block w-full text-xs text-slate-400 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2 file:py-1 file:text-xs file:text-slate-200 disabled:opacity-50"
				/>
				{#if cheatFile}<span class="mt-1 block truncate text-[11px] text-slate-500">{cheatFile.name} · {cheatFile.size} bytes</span>{/if}
			</label>
			<label class="block">
				<span class="mb-1 block text-xs text-slate-400">iqvw64e.sys</span>
				<input
					type="file"
					accept=".sys,application/octet-stream"
					disabled={uploading}
					onchange={(e) => { iqvw64eFile = (e.currentTarget as HTMLInputElement).files?.[0] ?? null; }}
					class="block w-full text-xs text-slate-400 file:mr-2 file:rounded file:border-0 file:bg-slate-800 file:px-2 file:py-1 file:text-xs file:text-slate-200 disabled:opacity-50"
				/>
				{#if iqvw64eFile}<span class="mt-1 block truncate text-[11px] text-slate-500">{iqvw64eFile.name} · {iqvw64eFile.size} bytes</span>{/if}
			</label>
		</div>

		<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
			<label class="flex items-center gap-2 text-xs text-slate-400">
				<input type="checkbox" bind:checked={overwrite} disabled={uploading} class="rounded border-slate-700 bg-slate-950" />
				Sobrescrever se a versão já existir
			</label>
			<div class="flex items-center gap-3">
				{#if uploading && uploadStatus}
					<span class="text-xs text-slate-400">{uploadStatus}</span>
				{/if}
				<button
					type="submit"
					disabled={uploading || busy}
					class="rounded border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-200 hover:bg-sky-500/20 disabled:opacity-50"
				>
					{uploading ? 'Enviando…' : 'Enviar release'}
				</button>
			</div>
		</div>
	</form>

	<div class="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
		O upload envia os arquivos para o Storage, calcula SHA-256 e cadastra a release no Firestore (como não publicada).
		Depois use o botão <strong>Publicar</strong> abaixo para torná-la a release atual.
	</div>

	<div class="rounded-xl border border-slate-800 bg-slate-900">
		<div class="flex items-center justify-between border-b border-slate-800 px-4 py-3">
			<div class="text-sm font-medium text-slate-300">Releases cadastradas</div>
			<button onclick={load} disabled={uploading} class="rounded border border-slate-700 px-2.5 py-1 text-xs hover:bg-slate-800 disabled:opacity-50">Atualizar</button>
		</div>
		{#if loading}
			<div class="p-6 text-center text-sm text-slate-500">Carregando…</div>
		{:else if !releases.length}
			<div class="p-6 text-center text-sm text-slate-500">Nenhuma release cadastrada.</div>
		{:else}
			<div class="divide-y divide-slate-800">
				{#each releases as r}
					<div class="p-4">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-3">
								<span class="text-lg font-semibold">{r.version ?? r.id}</span>
								{#if currentRelease === (r.version ?? r.id)}
									<span class="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-300">atual</span>
								{/if}
								<span class="text-xs text-slate-500">publicada: {r.published ? 'sim' : 'não'} · loader mínimo {r.minLoaderVersion ?? '—'}</span>
							</div>
							<div class="flex items-center gap-2">
								<span class="text-xs text-slate-500">{formatDate(r.createdAt)}</span>
								{#if currentRelease !== (r.version ?? r.id)}
									<button onclick={() => publish(r.version ?? r.id)} disabled={busy || uploading} class="rounded border border-violet-500/40 px-3 py-1 text-xs text-violet-200 hover:bg-violet-500/10 disabled:opacity-50">
										Publicar
									</button>
								{/if}
							</div>
						</div>
						<div class="mt-3 grid gap-2 text-xs md:grid-cols-3">
							{#each fileEntries(r) as [name, f]}
								<div class="rounded-lg border border-slate-800 bg-slate-950 p-3">
									<div class="mb-1 font-semibold uppercase tracking-wide text-slate-400">{name}</div>
									<div class="truncate font-mono text-slate-300" title={f.path}>{f.path}</div>
									<div class="mt-1 text-slate-500">{f.size} bytes</div>
									<div class="mt-1 break-all font-mono text-[11px] text-slate-500">{f.sha256}</div>
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
