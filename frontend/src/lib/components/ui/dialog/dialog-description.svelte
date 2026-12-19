<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';
	import type { Snippet } from 'svelte';

	let { class: className, children, ...restProps }: { class?: string; children?: Snippet } = $props();
</script>

<DialogPrimitive.Description
	class={cn('text-xs text-muted-foreground', className)}
	{...restProps}
>
	{@render children?.()}
</DialogPrimitive.Description>
