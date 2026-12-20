<script lang="ts">
	import { callFn } from '#lib/api';
	import { authState } from '#lib/auth.svelte';
	import Icon from '#lib/components/Icon.svelte';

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
			success = 'Senha atualizada com sucesso.';
			newPassword = '';
			confirmPassword = '';
		} catch (err: any) {
			error = err?.message || 'Falha ao atualizar senha.';
		} finally {
			busy = false;
		}
	}
</script>

<div class="page-wrap max-w-lg">
	<div>
		<h1 class="page-title">Alterar senha</h1>
		<p class="page-sub">Conta {authState.email} · {authState.role === 'admin' ? 'Administrador' : 'Revendedor'}</p>
	</div>

	{#if error}
		<div class="alert-error"><Icon name="alert" size={18} class="mt-0.5 shrink-0" /><span>{error}</span></div>
	{/if}
	{#if success}
		<div class="alert-success"><Icon name="checkCircle" size={18} class="mt-0.5 shrink-0" /><span>{success}</span></div>
	{/if}

	<form onsubmit={changePassword} class="card space-y-4 p-6">
		<div class="flex items-start gap-3 rounded-2xl bg-violet-50/70 p-3.5 text-xs leading-relaxed text-violet-700">
			<Icon name="lock" size={16} class="mt-0.5 shrink-0" />
			<span>Use uma senha forte com pelo menos 8 caracteres, letras e números. Ela é usada para acessar este painel.</span>
		</div>
		<label class="block">
			<span class="label">Nova senha</span>
			<input type="password" bind:value={newPassword} required minlength="8" autocomplete="new-password" class="input" placeholder="Mínimo 8 caracteres" />
		</label>
		<label class="block">
			<span class="label">Confirmar nova senha</span>
			<input type="password" bind:value={confirmPassword} required minlength="8" autocomplete="new-password" class="input" placeholder="Repita a nova senha" />
		</label>
		<button type="submit" disabled={busy} class="btn-primary w-full">
			{#if busy}<Icon name="loader" size={16} class="animate-spin" />{/if}
			{busy ? 'Salvando…' : 'Salvar nova senha'}
		</button>
	</form>
</div>
