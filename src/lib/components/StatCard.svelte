<script lang="ts">
	import Icon from './Icon.svelte';

	let {
		label,
		value,
		subtitle = '',
		icon = 'dollar',
		tone = 'light',
		badge = ''
	}: {
		label: string;
		value: string | number;
		subtitle?: string;
		icon?: string;
		tone?: 'light' | 'dark' | 'soft' | 'white';
		badge?: string;
	} = $props();
</script>

{#if tone === 'dark'}
	<div class="card-dark relative overflow-hidden p-5">
		<div class="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
		<div class="pointer-events-none absolute -bottom-16 left-10 h-36 w-36 rounded-full bg-fuchsia-400/20 blur-2xl"></div>
		<div class="relative flex items-start justify-between gap-3">
			<div class="text-xs font-semibold text-white/70">{label}</div>
			<div class="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white">
				<Icon name={icon} size={17} />
			</div>
		</div>
		<div class="relative mt-3 text-[30px] font-extrabold leading-none tracking-tight text-white">{value}</div>
		{#if subtitle}
			<div class="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-white/85">
				<Icon name="trending" size={12} />
				{subtitle}
			</div>
		{/if}
	</div>
{:else}
	<div class="kpi-card">
		<div class="flex items-start justify-between gap-3">
			<div class="kpi-label">{label}</div>
			<div
				class="flex h-9 w-9 items-center justify-center rounded-full border {tone === 'soft'
					? 'border-violet-100 bg-violet-50 text-violet-400'
					: 'border-slate-100 bg-slate-50 text-slate-500'}"
			>
				<Icon name={icon} size={17} />
			</div>
		</div>
		<div class="kpi-value">{value}</div>
		{#if subtitle}
			<div class="kpi-sub flex items-center gap-1.5">
				{#if badge}
					<span class="rounded-full bg-violet-50 px-2 py-0.5 font-bold text-violet-400">{badge}</span>
				{/if}
				{subtitle}
			</div>
		{/if}
	</div>
{/if}
