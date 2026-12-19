<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';
	import type { Snippet } from 'svelte';

	let {
		value = $bindable(''),
		class: className,
		children,
		...restProps
	}: {
		value?: string;
		class?: string;
		children?: Snippet;
	} = $props();
</script>

<TabsPrimitive.Root bind:value class={cn('flex flex-col gap-4', className)} {...restProps}>
	{@render children?.()}
</TabsPrimitive.Root>
