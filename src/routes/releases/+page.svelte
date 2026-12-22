<script lang="ts">
	import { onMount } from 'svelte';
	import { callFn, formatDate } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';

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
	let loaderFile = $state<File | null>(null);
	let loaderVersion = $state('');
	let uploading = $state(false);
	let uploadStatus = $state('');

	const UPLOAD_FILES = [
		{ kind: 'driver', label: 'driver.sys', accept: '.sys,application/octet-stream', get: () => driverFile },
		{ kind: 'cheat', label: 'cheat.bin', accept: '.bin,application/octet-stream', get: () => cheatFile },
		{ kind: 'iqvw64e', label: 'iqvw64e.sys', accept: '.sys,application/octet-stream', get: () => iqvw64eFile }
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

	async function uploadRelease(e: SubmitEvent) {
		e.preventDefault();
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
		if (loaderFile && !/^\d+(\.\d+){1,3}$/.test(loaderVersion.trim())) {
			error = 'Informe a versão do loader (ex.: 1.1.0) para enviar aimlock_loader.exe.';
			return;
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
				if (!res.ok) throw new Error(`Falha ao enviar ${item.label} (HTTP ${res.status}).`);
			}

			if (loaderFile) {
				const target = prep.uploads?.loader;
				if (!target?.url) throw new Error('URL de upload ausente para aimlock_loader.exe.');
				uploadStatus = 'Enviando aimlock_loader.exe (atualização do loader)…';
				const res = await fetch(target.url, {
					method: 'PUT',
					headers: { 'Content-Type': 'application/octet-stream' },
					body: loaderFile
				});
				if (!res.ok) throw new Error(`Falha ao enviar aimlock_loader.exe (HTTP ${res.status}).`);
			}

			uploadStatus = 'Finalizando release (calculando hashes)…';
			await callFn('adminFinalizeRelease', {
				version: v,
				minLoaderVersion: minLoaderVersion.trim() || '1.0.0',
				notes: notes.trim(),
				loaderVersion: loaderFile ? loaderVersion.trim() : undefined
			});

			success = `Release ${v} enviada e cadastrada (não publicada). Use "Publicar" para torná-la atual.`;
			version = '';
			minLoaderVersion = '1.0.0';
			notes = '';
			overwrite = false;
			driverFile = null;
			cheatFile = null;
			iqvw64eFile = null;
			loaderFile = null;
			loaderVersion = '';
			await load();
		} catch (err: any) {
			error = err?.message || 'Falha ao enviar release.';
		} finally {
			uploading = false;
			uploadStatus = '';
		}
	}

	onMount(load);
</script>

<div class="page-wrap">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<h1 class="page-title">Releases</h1>
			<p class="page-sub">Versões de driver, cheat, iqvw64e e loader no Storage e release ativa.</p>
		</div>
		<button type="button" onclick={load} class="btn-secondary" disabled={uploading}>
			<Icon name="refresh" size={16} class={loading ? 'animate-spin' : ''} /> Atualizar
		</button>
	</div>

	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	<form onsubmit={uploadRelease} class="card p-5">
		<div class="mb-4 flex items-start gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-400"><Icon name="rocket" size={19} /></div>
			<div>
				<h2 class="text-base font-extrabold tracking-tight text-slate-900">Enviar nova release</h2>
				<p class="mt-0.5 text-xs text-slate-400">Os arquivos vão para o Storage, têm SHA-256 calculado e ficam cadastrados como não publicados.</p>
			</div>
		</div>

		<div class="grid gap-3 md:grid-cols-3">
			<label class="block">
				<span class="label">Versão</span>
				<input type="text" bind:value={version} placeholder="1.0.4" disabled={uploading} required maxlength="64" pattern="[0-9A-Za-z._\-]+" class="input" />
			</label>
			<label class="block">
				<span class="label">Loader mínimo</span>
				<input type="text" bind:value={minLoaderVersion} placeholder="1.0.0" disabled={uploading} maxlength="32" class="input" />
			</label>
			<label class="block">
				<span class="label">Observações</span>
				<input type="text" bind:value={notes} placeholder="Notas da versão" disabled={uploading} maxlength="1000" class="input" />
			</label>
		</div>

		<div class="mt-4 grid gap-3 md:grid-cols-3">
			{#each UPLOAD_FILES as item}
				<label class="block rounded-2xl border border-violet-100 bg-[#0f1218] p-3.5">
					<span class="label">{item.label} <span class="text-red-500">*</span></span>
					<input
						type="file"
						accept={item.accept}
						disabled={uploading}
						onchange={(e) => {
							const file = (e.currentTarget as HTMLInputElement).files?.[0] ?? null;
							if (item.kind === 'driver') driverFile = file;
							else if (item.kind === 'cheat') cheatFile = file;
							else iqvw64eFile = file;
						}}
						class="block w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-violet-100 file:px-2.5 file:py-1.5 file:text-xs file:font-bold file:text-violet-300 disabled:opacity-50"
					/>
					{#if item.get()}<span class="mt-1.5 block truncate text-[11px] font-semibold text-violet-400">{item.get()!.name} · {item.get()!.size} bytes</span>{/if}
				</label>
			{/each}
		</div>

		<div class="mt-4 grid gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 md:grid-cols-3">
			<label class="block">
				<span class="label text-violet-300">aimlock_loader.exe (opcional — self-update)</span>
				<input
					type="file"
					accept=".exe,application/octet-stream"
					disabled={uploading}
					onchange={(e) => { loaderFile = (e.currentTarget as HTMLInputElement).files?.[0] ?? null; }}
					class="block w-full text-xs text-slate-500 file:mr-2 file:rounded-lg file:border-0 file:bg-violet-600 file:px-2.5 file:py-1.5 file:text-xs file:font-bold file:text-white disabled:opacity-50"
				/>
				{#if loaderFile}<span class="mt-1.5 block truncate text-[11px] font-semibold text-violet-400">{loaderFile.name} · {loaderFile.size} bytes</span>{/if}
			</label>
			<label class="block">
				<span class="label text-violet-300">Versão do loader (se enviar loader)</span>
				<input type="text" bind:value={loaderVersion} placeholder="1.1.0" disabled={uploading || !loaderFile} maxlength="32" class="input bg-[#0d1016]" />
			</label>
			<div class="flex items-end pb-1 text-[11px] leading-snug text-violet-400">
				Ao publicar esta release, loaders antigos baixam este EXE, validam SHA-256/assinatura e se atualizam sozinhos.
			</div>
		</div>

		<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
			<label class="flex items-center gap-2 text-xs font-semibold text-slate-500">
				<input type="checkbox" bind:checked={overwrite} disabled={uploading} class="h-4 w-4 accent-violet-600" />
				Sobrescrever se a versão já existir
			</label>
			<div class="flex items-center gap-3">
				{#if uploading && uploadStatus}<span class="text-xs font-semibold text-violet-400">{uploadStatus}</span>{/if}
				<button type="submit" disabled={uploading || busy} class="btn-primary">
					{#if uploading}<Icon name="loader" size={16} class="animate-spin" />{:else}<Icon name="rocket" size={16} />{/if}
					{uploading ? 'Enviando…' : 'Enviar release'}
				</button>
			</div>
		</div>
	</form>

	<section class="space-y-4">
		<div class="flex items-end justify-between gap-2">
			<div>
				<h2 class="text-base font-extrabold tracking-tight text-slate-900">Releases cadastradas</h2>
				<p class="mt-0.5 text-xs text-slate-400">Use "Publicar" para tornar uma release atual para os loaders.</p>
			</div>
		</div>
		{#if loading}
			<div class="card p-8 text-center text-sm text-slate-400">Carregando releases…</div>
		{:else if !releases.length}
			<div class="card p-8 text-center text-sm text-slate-400">Nenhuma release cadastrada.</div>
		{:else}
			<div class="space-y-4">
				{#each releases as r}
					<article class="card p-5">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="flex flex-wrap items-center gap-2.5">
								<span class="text-lg font-extrabold tracking-tight text-slate-900">{r.version ?? r.id}</span>
								{#if currentRelease === (r.version ?? r.id)}
									<span class="badge border-emerald-200 bg-emerald-50 text-emerald-700">atual</span>
								{/if}
								<span class="badge {r.published ? 'border-violet-200 bg-violet-50 text-violet-300' : 'border-slate-200 bg-slate-50 text-slate-500'}">
									{r.published ? 'publicada' : 'não publicada'}
								</span>
								<span class="text-xs text-slate-400">loader mínimo {r.minLoaderVersion ?? '-'} · loader {r.loaderVersion ?? '-'}</span>
							</div>
							<div class="flex items-center gap-2">
								<span class="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
								{#if currentRelease !== (r.version ?? r.id)}
									<button type="button" onclick={() => publish(r.version ?? r.id)} disabled={busy || uploading} class="btn-soft">
										<Icon name="rocket" size={14} /> Publicar
									</button>
								{/if}
							</div>
						</div>
						{#if r.notes}<p class="mt-2 text-xs text-slate-500">{r.notes}</p>{/if}
						<div class="mt-3 grid gap-2 text-xs md:grid-cols-2 xl:grid-cols-4">
							{#each fileEntries(r) as [name, f]}
								<div class="rounded-2xl border border-violet-100 bg-[#0f1218] p-3">
									<div class="mb-1 text-[10px] font-bold uppercase tracking-wide text-violet-500">{name}</div>
									<div class="truncate font-mono text-slate-600" title={f.path}>{f.path}</div>
									<div class="mt-1 text-slate-400">{f.size} bytes</div>
									<div class="mt-1 break-all font-mono text-[10px] text-slate-400">{f.sha256}</div>
								</div>
							{/each}
						</div>
					</article>
				{/each}
			</div>
		{/if}
	</section>
</div>
