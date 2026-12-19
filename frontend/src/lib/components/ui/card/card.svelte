<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div
	class={cn(
		'rounded-2xl border border-border bg-card text-card-foreground apple-shadow',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>
