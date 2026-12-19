<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';
	import type { Snippet } from 'svelte';

	let { class: className, children, ...restProps }: { class?: string; children?: Snippet } = $props();
</script>

<DialogPrimitive.Title
	class={cn('text-base font-semibold tracking-tight text-foreground', className)}
	{...restProps}
>
	{@render children?.()}
</DialogPrimitive.Title>
