<script lang="ts">
	import { cn } from '$lib/utils.js';

	let {
		class: className,
		value = 0,
		max = 100,
		indicatorClass = ''
	}: {
		class?: string;
		value?: number;
		max?: number;
		indicatorClass?: string;
	} = $props();

	const pct = $derived(Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0)));
</script>

<div
	role="progressbar"
	aria-valuenow={value}
	aria-valuemin={0}
	aria-valuemax={max}
	class={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-secondary', className)}
>
	<div
		class={cn('h-full rounded-full bg-primary transition-all duration-500 ease-out', indicatorClass)}
		style="width: {pct}%"
	></div>
</div>
