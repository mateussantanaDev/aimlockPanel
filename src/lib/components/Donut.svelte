<script lang="ts">
	let {
		percent = 0,
		label = '',
		sub = '',
		size = 150
	}: { percent?: number; label?: string; sub?: string; size?: number } = $props();

	const stroke = 14;
	let radius = $derived((size - stroke) / 2);
	let circumference = $derived(2 * Math.PI * radius);
	let clamped = $derived(Math.max(0, Math.min(100, Number(percent) || 0)));
	let offset = $derived(circumference * (1 - clamped / 100));
</script>

<div class="relative inline-flex items-center justify-center" style="width: {size}px; height: {size}px">
	<svg width={size} height={size} viewBox="0 0 {size} {size}" class="-rotate-90">
		<circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1edfb" stroke-width={stroke} />
		<circle
			cx={size / 2}
			cy={size / 2}
			r={radius}
			fill="none"
			stroke="url(#donutGrad)"
			stroke-width={stroke}
			stroke-linecap="round"
			stroke-dasharray={circumference}
			stroke-dashoffset={offset}
		/>
		<defs>
			<linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">
				<stop offset="0%" stop-color="#a78bfa" />
				<stop offset="100%" stop-color="#6d28d9" />
			</linearGradient>
		</defs>
	</svg>
	<div class="absolute inset-0 flex flex-col items-center justify-center text-center">
		<div class="text-2xl font-extrabold tracking-tight text-slate-900">{label}</div>
		{#if sub}<div class="mt-0.5 px-4 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{sub}</div>{/if}
	</div>
</div>
