<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';
	import type { Snippet } from 'svelte';

	let {
		class: className,
		children,
		...restProps
	}: {
		class?: string;
		children?: Snippet;
	} = $props();
</script>

<TabsPrimitive.List
	class={cn(
		'inline-flex h-9 w-fit items-center justify-center rounded-xl bg-muted p-1 text-muted-foreground border border-border/60',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</TabsPrimitive.List>
