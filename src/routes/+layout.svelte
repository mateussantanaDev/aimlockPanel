<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { onMount } from 'svelte';
	import { authState } from '#lib/auth.svelte';

	let { children }: LayoutProps = $props();
	let email = $state('');
	let password = $state('');
	let submitting = $state(false);
	let loginError = $state('');

	onMount(() => {
		authState.init();
	});

	const adminNav = [
		{ href: '/', label: 'Dashboard' },
		{ href: '/keys', label: 'Keys' },
		{ href: '/resellers', label: 'Revendedores' },
		{ href: '/releases', label: 'Releases' },
		{ href: '/activations', label: 'Ativações' },
		{ href: '/audit', label: 'Auditoria' },
		{ href: '/settings', label: 'Configurações' }
	];
	const resellerNav = [
		{ href: '/', label: 'Dashboard' },
		{ href: '/my-keys', label: 'Minhas Keys' },
		{ href: '/account', label: 'Alterar Senha' }
	];

	let nav = $derived(authState.role === 'admin' ? adminNav : resellerNav);
	let currentPath = $state('/');

	$effect(() => {
		if (typeof window !== 'undefined') currentPath = window.location.pathname;
	});

	async function handleLogin(e: SubmitEvent) {
		e.preventDefault();
		loginError = '';
		submitting = true;
		try {
			await authState.login(email, password);
		} catch (err: any) {
			loginError = err?.message || 'Falha no login.';
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>NVER Panel</title>
</svelte:head>

{#if authState.loading}
	<div class="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
		Carregando painel…
	</div>
{:else if !authState.user}
	<main class="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-slate-100">
		<form
			onsubmit={handleLogin}
			class="w-full max-w-sm space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl"
		>
			<div>
				<h1 class="text-2xl font-semibold text-violet-400">NVER Panel</h1>
				<p class="mt-1 text-sm text-slate-400">Acesso administrativo / revendedores</p>
			</div>
			<label class="block text-sm">
				<span class="mb-1 block text-slate-300">E-mail</span>
				<input
					type="email"
					bind:value={email}
					required
					autocomplete="username"
					class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-violet-500"
				/>
			</label>
			<label class="block text-sm">
				<span class="mb-1 block text-slate-300">Senha</span>
				<input
					type="password"
					bind:value={password}
					required
					autocomplete="current-password"
					class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-violet-500"
				/>
			</label>
			{#if loginError || authState.error}
				<p class="rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-300">
					{loginError || authState.error}
				</p>
			{/if}
			<button
				type="submit"
				disabled={submitting}
				class="w-full rounded-lg bg-violet-600 px-4 py-2 font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
			>
				{submitting ? 'Entrando…' : 'Entrar'}
			</button>
		</form>
	</main>
{:else}
	<div class="flex min-h-screen bg-slate-950 text-slate-100">
		<aside class="flex w-60 shrink-0 flex-col border-r border-slate-800 bg-slate-900/70 p-4">
			<div class="mb-6">
				<div class="text-xl font-semibold text-violet-400">NVER Panel</div>
				<div class="mt-1 truncate text-xs text-slate-400">{authState.email}</div>
				<div class="mt-1 inline-flex rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[11px] uppercase tracking-wide text-violet-300">
					{authState.role}
				</div>
			</div>
			<nav class="flex-1 space-y-1">
				{#each nav as item}
					<a
						href={item.href}
						onclick={() => (currentPath = item.href)}
						class="block rounded-lg px-3 py-2 text-sm transition {currentPath === item.href
							? 'bg-violet-600/20 text-violet-200'
							: 'text-slate-300 hover:bg-slate-800'}"
					>
						{item.label}
					</a>
				{/each}
			</nav>
			<button
				onclick={() => authState.logout()}
				class="mt-4 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
			>
				Sair
			</button>
		</aside>
		<main class="min-w-0 flex-1 overflow-auto p-6">
			{#if authState.role !== 'admin' && authState.role !== 'reseller'}
				<div class="rounded-xl border border-red-500/30 bg-red-950/40 p-5 text-red-200">
					{authState.error || 'Conta sem permissão de acesso.'}
				</div>
			{:else}
				{@render children()}
			{/if}
		</main>
	</div>
{/if}
