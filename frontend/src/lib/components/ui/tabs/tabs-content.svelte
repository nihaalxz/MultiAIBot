<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';
	import type { Snippet } from 'svelte';

	let {
		value,
		class: className,
		children,
		...restProps
	}: {
		value: string;
		class?: string;
		children?: Snippet;
	} = $props();
</script>

<TabsPrimitive.Content value={value} class={cn('outline-none', className)} {...restProps}>
	{@render children?.()}
</TabsPrimitive.Content>
