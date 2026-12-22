<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { authState } from '#lib/auth.svelte';
	import { initials } from '#lib/api';
	import Icon from '#lib/components/Icon.svelte';

	let { children }: LayoutProps = $props();
	let email = $state('');
	let password = $state('');
	let submitting = $state(false);
	let loginError = $state('');
	let search = $state('');

	onMount(() => {
		authState.init();
	});

	type NavItem = { href: string; label: string; icon: string };
	const adminNav: Array<{ section: string; items: NavItem[] }> = [
		{
			section: 'Menu',
			items: [
				{ href: '/', label: 'Dashboard', icon: 'dashboard' },
				{ href: '/products', label: 'Produtos', icon: 'package' },
				{ href: '/sales', label: 'Vendas', icon: 'cart' },
				{ href: '/orders', label: 'Pedidos PIX', icon: 'qr' },
				{ href: '/keys', label: 'Keys', icon: 'key' },
				{ href: '/clients', label: 'Clientes', icon: 'users' }
			]
		},
		{
			section: 'Gestão',
			items: [
				{ href: '/resellers', label: 'Revendedores', icon: 'store' },
				{ href: '/activations', label: 'Ativações', icon: 'activity' },
				{ href: '/releases', label: 'Releases', icon: 'rocket' },
				{ href: '/audit', label: 'Auditoria', icon: 'scroll' },
				{ href: '/settings', label: 'Configurações', icon: 'settings' }
			]
		}
	];
	const resellerNav: Array<{ section: string; items: NavItem[] }> = [
		{
			section: 'Menu',
			items: [
				{ href: '/', label: 'Dashboard', icon: 'dashboard' },
				{ href: '/my-keys', label: 'Comprar Keys', icon: 'key' },
				{ href: '/my-sales', label: 'Minhas Vendas', icon: 'cart' },
				{ href: '/my-clients', label: 'Meus Clientes', icon: 'users' }
			]
		},
		{
			section: 'Conta',
			items: [{ href: '/account', label: 'Alterar Senha', icon: 'lock' }]
		}
	];

	let nav = $derived(authState.role === 'admin' ? adminNav : resellerNav);
	let currentPath = $derived(page.url.pathname);
	let flatNav = $derived(nav.flatMap((g) => g.items));
	let currentLabel = $derived(flatNav.find((i) => i.href === currentPath)?.label ?? 'Dashboard');
	let todayLabel = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).format(new Date());

	async function handleLogin(e: SubmitEvent) {
		e.preventDefault();
		loginError = '';
		submitting = true;
		try {
			await authState.login(email, password);
		} catch (err: any) {
			loginError = translateAuthError(err);
		} finally {
			submitting = false;
		}
	}

	function translateAuthError(err: any): string {
		const code = String(err?.code ?? '');
		if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
			return 'E-mail ou senha incorretos.';
		}
		if (code.includes('too-many-requests')) return 'Muitas tentativas. Aguarde alguns minutos.';
		if (code.includes('network')) return 'Falha de conexão. Verifique sua internet.';
		return err?.message || 'Falha no login.';
	}

	function submitSearch(e: SubmitEvent) {
		e.preventDefault();
		const q = search.trim();
		if (typeof window === 'undefined') return;
		const base = authState.role === 'admin' ? '/keys' : '/my-keys';
		window.location.href = q ? `${base}?search=${encodeURIComponent(q)}` : base;
	}

	function isActive(href: string): boolean {
		if (href === '/') return currentPath === '/';
		return currentPath === href || currentPath.startsWith(href + '/');
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>AIMLOCK · Painel de Gestão</title>
</svelte:head>

{#if authState.loading}
	<div class="flex min-h-screen items-center justify-center bg-[#080A0C] text-slate-500">
		<div class="flex flex-col items-center gap-3">
			<div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg">
				<Icon name="shield" size={22} />
			</div>
			<span class="text-sm font-medium">Carregando painel…</span>
		</div>
	</div>
{:else if !authState.user}
	<main class="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080A0C] p-4 sm:p-8">
		<div class="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-violet-300/35 blur-3xl"></div>
		<div class="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-fuchsia-300/30 blur-3xl"></div>
		<div class="relative grid w-full max-w-5xl overflow-hidden rounded-[32px] border border-white/10 bg-[#0d1016] shadow-[0_40px_90px_-40px_rgba(76,29,149,0.5)] lg:grid-cols-[1.05fr_0.95fr]">
			<section class="card-dark relative hidden flex-col justify-between overflow-hidden rounded-none p-10 lg:flex">
				<div class="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl"></div>
				<div class="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl"></div>
				<div class="relative">
					<div class="flex items-center gap-3">
						<div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur">
							<Icon name="shield" size={22} />
						</div>
						<div>
							<div class="text-lg font-extrabold tracking-tight text-white">AIMLOCK</div>
							<div class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">Painel de Gestão</div>
						</div>
					</div>
					<h1 class="mt-12 max-w-sm text-[34px] font-extrabold leading-[1.12] tracking-tight text-white">
						Controle total de keys, vendas e revendedores.
					</h1>
					<p class="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
						Produtos, PIX com desconto de revendedor, clientes, vendas e métricas em um só lugar — com visual limpo e profissional.
					</p>
				</div>
				<div class="relative mt-10 grid gap-3">
					<div class="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
						<Icon name="qr" size={18} class="text-violet-300" />
						<span class="text-sm font-medium text-white/90">PIX gerado na hora com o valor do revendedor</span>
					</div>
					<div class="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
						<Icon name="chart" size={18} class="text-violet-300" />
						<span class="text-sm font-medium text-white/90">Métricas de keys, clientes e valores a receber</span>
					</div>
					<div class="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
						<Icon name="users" size={18} class="text-violet-300" />
						<span class="text-sm font-medium text-white/90">Portal exclusivo para cada revendedor</span>
					</div>
				</div>
			</section>

			<section class="flex flex-col justify-center p-7 sm:p-10">
				<div class="mb-8 flex items-center gap-3 lg:hidden">
					<div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-600 text-white">
						<Icon name="shield" size={22} />
					</div>
					<div>
						<div class="text-lg font-extrabold tracking-tight text-slate-900">AIMLOCK</div>
						<div class="text-[11px] font-semibold uppercase tracking-[0.15em] text-violet-500">Painel de Gestão</div>
					</div>
				</div>
				<div>
					<h2 class="text-[26px] font-extrabold tracking-tight text-slate-900">Bem-vindo de volta</h2>
					<p class="mt-1 text-sm text-slate-500">Entre com sua conta de administrador ou revendedor.</p>
				</div>
				<form onsubmit={handleLogin} class="mt-7 space-y-4">
					<label class="block">
						<span class="label">E-mail</span>
						<input
							type="email"
							bind:value={email}
							required
							autocomplete="username"
							placeholder="voce@email.com"
							class="input"
						/>
					</label>
					<label class="block">
						<span class="label">Senha</span>
						<input
							type="password"
							bind:value={password}
							required
							autocomplete="current-password"
							placeholder="Sua senha"
							class="input"
						/>
					</label>
					{#if loginError || authState.error}
						<p class="alert-error">
							<Icon name="alert" size={17} class="mt-0.5 shrink-0" />
							<span>{loginError || authState.error}</span>
						</p>
					{/if}
					<button type="submit" disabled={submitting} class="btn-primary w-full py-3">
						{#if submitting}
							<Icon name="loader" size={17} class="animate-spin" /> Entrando…
						{:else}
							Entrar no painel <Icon name="arrowRight" size={17} />
						{/if}
					</button>
				</form>
				<p class="mt-8 text-center text-[11px] text-slate-400">Acesso restrito · AIMLOCK Management</p>
			</section>
		</div>
	</main>
{:else}
	<div class="flex min-h-screen gap-4 p-3 lg:p-4">
		<aside class="sticky top-4 hidden h-[calc(100vh-2rem)] w-[248px] shrink-0 flex-col rounded-[28px] border border-white/10 bg-[#0d1016] p-4 shadow-[0_20px_50px_-32px_rgba(76,29,149,0.4)] lg:flex">
			<div class="flex items-center gap-3 px-2 pb-5 pt-1">
				<div class="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-[#250a4d] text-white shadow-[0_12px_20px_-10px_rgba(124,58,237,0.9)]">
					<Icon name="shield" size={20} />
				</div>
				<div class="min-w-0">
					<div class="text-[17px] font-extrabold leading-none tracking-tight text-slate-900">AIMLOCK</div>
					<div class="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-400">Gestão</div>
				</div>
			</div>

			<nav class="flex-1 space-y-5 overflow-y-auto pr-1">
				{#each nav as group}
					<div>
						<div class="mb-2 px-3.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300">{group.section}</div>
						<div class="space-y-1">
							{#each group.items as item}
								<a href={item.href} class="nav-link {isActive(item.href) ? 'nav-link-active' : ''}">
									<Icon name={item.icon} size={18} />
									<span class="truncate">{item.label}</span>
									{#if isActive(item.href)}
										<span class="ml-auto h-2 w-2 rounded-full bg-white/80"></span>
									{/if}
								</a>
							{/each}
						</div>
					</div>
				{/each}
			</nav>

			<div class="card-dark mt-4 overflow-hidden p-4">
				<div class="pointer-events-none absolute"></div>
				<div class="flex items-center gap-2 text-xs font-bold text-white">
					<Icon name="sparkles" size={15} class="text-violet-300" />
					{ authState.role === 'admin' ? 'Visão administrativa' : 'Portal do revendedor' }
				</div>
				<p class="mt-1.5 text-[11px] leading-relaxed text-white/70">
					{ authState.role === 'admin'
						? 'Acompanhe receita, pedidos PIX, revendedores e clientes em tempo real.'
						: 'Compre keys com desconto, registre vendas e acompanhe seus recebíveis.' }
				</p>
			</div>
		</aside>

		<div class="flex min-w-0 flex-1 flex-col gap-4">
			<header class="rounded-[26px] border border-white/10 bg-[#0d1016] px-4 py-3.5 shadow-[0_20px_50px_-36px_rgba(76,29,149,0.4)] sm:px-5">
				<div class="flex items-center gap-3">
					<div class="flex items-center gap-2.5 lg:hidden">
						<div class="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
							<Icon name="shield" size={18} />
						</div>
						<span class="text-sm font-extrabold tracking-tight text-slate-900">AIMLOCK</span>
					</div>
					<div class="hidden min-w-0 lg:block">
						<div class="text-[11px] font-semibold text-slate-400">{todayLabel}</div>
						<div class="truncate text-sm font-extrabold tracking-tight text-slate-900">{currentLabel}</div>
					</div>
					<form onsubmit={submitSearch} class="relative ml-auto hidden w-full max-w-xs md:block">
						<span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
							<Icon name="search" size={16} />
						</span>
						<input
							type="text"
							bind:value={search}
							placeholder="Buscar key, cliente, venda…"
							class="w-full rounded-xl border border-violet-100/80 bg-[#0f1218] py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-[#131720] focus:ring-4 focus:ring-violet-500/10"
						/>
					</form>
					<div class="ml-auto flex items-center gap-2.5 md:ml-0">
						<a
							href={authState.role === 'reseller' ? '/' : '/orders'}
							class="hidden h-10 w-10 items-center justify-center rounded-xl border border-violet-100 bg-[#0d1016] text-slate-500 transition hover:bg-violet-50 hover:text-violet-300 sm:flex"
							title={authState.role === 'admin' ? 'Pedidos PIX' : 'Meus pedidos'}
						>
							<Icon name="bell" size={18} />
						</a>
						<a href="/account" class="flex items-center gap-2.5 rounded-xl border border-violet-100 bg-[#0d1016] py-1.5 pl-1.5 pr-3 transition hover:border-violet-200 hover:bg-violet-50/60">
							<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-violet-700 text-[11px] font-extrabold text-white">
								{initials(authState.email)}
							</span>
							<span class="hidden min-w-0 sm:block">
								<span class="block max-w-[150px] truncate text-xs font-bold text-slate-800">{authState.email}</span>
								<span class="block text-[10px] font-bold uppercase tracking-wide text-violet-500">
									{authState.role === 'admin' ? 'Administrador' : 'Revendedor'}
								</span>
							</span>
						</a>
						<button
							type="button"
							onclick={() => authState.logout()}
							class="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-100 bg-[#0d1016] text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
							title="Sair"
							aria-label="Sair"
						>
							<Icon name="logout" size={18} />
						</button>
					</div>
				</div>
				<div class="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
					{#each flatNav as item}
						<a
							href={item.href}
							class="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition {isActive(item.href)
								? 'bg-violet-600 text-white'
								: 'bg-violet-50/60 text-slate-600'}"
						>
							<Icon name={item.icon} size={14} />
							{item.label}
						</a>
					{/each}
				</div>
			</header>

			<main class="min-w-0 flex-1">
				{#if authState.role !== 'admin' && authState.role !== 'reseller'}
					<div class="alert-error">
						<Icon name="alert" size={18} class="mt-0.5 shrink-0" />
						<span>{authState.error || 'Conta sem permissão de acesso.'}</span>
					</div>
				{:else}
					{@render children()}
				{/if}
			</main>
		</div>
	</div>
{/if}
