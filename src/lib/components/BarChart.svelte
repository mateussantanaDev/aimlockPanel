<script lang="ts">
	import { formatMoney } from '#lib/api';

	let {
		data = [],
		height = 180,
		format = 'money'
	}: {
		data: Array<{ label: string; value: number }>;
		height?: number;
		format?: 'money' | 'number';
	} = $props();

	let max = $derived(Math.max(1, ...data.map((d) => Number(d.value) || 0)));

	function fmt(v: number): string {
		return format === 'money' ? formatMoney(v) : String(v);
	}

	function pct(v: number): number {
		if (!v) return 0;
		return Math.max(5, Math.round((v / max) * 100));
	}
</script>

<div class="flex items-end gap-2 sm:gap-4" style="height: {height}px">
	{#each data as d, i}
		{@const h = pct(Number(d.value) || 0)}
		<div class="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
			<div class="relative flex w-full max-w-[54px] flex-1 items-end justify-center">
				<div
					class="absolute inset-x-0 bottom-0 top-0 rounded-full opacity-60"
					style="background-image: repeating-linear-gradient(135deg, #1f2330 0px, #1f2330 4px, transparent 4px, transparent 9px);"
				></div>
				<div
					class="relative w-full max-w-[34px] rounded-full bg-gradient-to-t from-violet-700 via-violet-500 to-violet-300 transition-all duration-500"
					style="height: {h}%; min-height: {Number(d.value) > 0 ? '8px' : '0px'};"
					title="{d.label}: {fmt(Number(d.value) || 0)}"
				>
					<span
						class="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#241a35] px-2 py-1 text-[10px] font-bold text-white shadow-lg group-hover:block"
					>
						{fmt(Number(d.value) || 0)}
					</span>
				</div>
			</div>
			<div class="truncate text-[10px] font-semibold text-slate-400 sm:text-[11px]">{d.label}</div>
		</div>
	{/each}
</div>
