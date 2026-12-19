<script lang="ts">
	import { callFn } from '#lib/api';

	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let busy = $state(false);
	let error = $state('');
	let success = $state('');

	async function changePassword(e: SubmitEvent) {
		e.preventDefault();
		error = '';
		success = '';
		if (newPassword.length < 8) {
			error = 'A nova senha precisa ter pelo menos 8 caracteres.';
			return;
		}
		if (newPassword !== confirmPassword) {
			error = 'As senhas novas não conferem.';
			return;
		}
		busy = true;
		try {
			await callFn('resellerUpdatePassword', { newPassword });
			success = 'Senha atualizada.';
			newPassword = '';
			confirmPassword = '';
			currentPassword = '';
		} catch (err: any) {
			error = err?.message || 'Falha ao atualizar senha.';
		} finally {
			busy = false;
		}
	}
</script>

<div class="mx-auto max-w-md space-y-6">
	<h1 class="text-2xl font-semibold">Alterar Senha</h1>
	{#if error}
		<div class="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>
	{/if}
	{#if success}
		<div class="rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">{success}</div>
	{/if}
	<form onsubmit={changePassword} class="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
		<label class="block text-sm">
			<span class="mb-1 block text-slate-300">Nova senha</span>
			<input type="password" bind:value={newPassword} required minlength="8" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
		</label>
		<label class="block text-sm">
			<span class="mb-1 block text-slate-300">Confirmar nova senha</span>
			<input type="password" bind:value={confirmPassword} required minlength="8" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
		</label>
		<button type="submit" disabled={busy} class="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium hover:bg-violet-500 disabled:opacity-50">
			{busy ? 'Salvando…' : 'Salvar nova senha'}
		</button>
	</form>
</div>
