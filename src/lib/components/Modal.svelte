<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	let {
		open = false,
		title = '',
		subtitle = '',
		onclose,
		children,
		size = 'md'
	}: {
		open?: boolean;
		title?: string;
		subtitle?: string;
		onclose: () => void;
		children: Snippet;
		size?: 'sm' | 'md' | 'lg' | 'xl';
	} = $props();

	const widths: Record<string, string> = {
		sm: 'max-w-md',
		md: 'max-w-xl',
		lg: 'max-w-3xl',
		xl: 'max-w-5xl'
	};
</script>

{#if open}
	<div
		class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:items-center"
		role="presentation"
		onclick={(e) => {
			if (e.target === e.currentTarget) onclose();
		}}
	>
		<div
			class="my-6 w-full {widths[size] ?? widths.md} rounded-[28px] border border-white/10 bg-[#0d1016] p-5 shadow-[0_40px_90px_-30px_rgba(46,16,101,0.55)] sm:p-6"
			role="dialog"
			aria-modal="true"
			aria-label={title}
			tabindex="-1"
		>
			<div class="mb-4 flex items-start justify-between gap-4">
				<div>
					{#if title}<h2 class="text-lg font-extrabold tracking-tight text-slate-900">{title}</h2>{/if}
					{#if subtitle}<p class="mt-0.5 text-xs text-slate-500">{subtitle}</p>{/if}
				</div>
				<button
					type="button"
					onclick={onclose}
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-100 text-slate-500 transition hover:bg-violet-50 hover:text-violet-300"
					aria-label="Fechar"
				>
					<Icon name="x" size={18} />
				</button>
			</div>
			{@render children()}
		</div>
	</div>
{/if}
