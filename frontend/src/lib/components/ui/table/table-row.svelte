<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLTableRowElement> = $props();
</script>

<tr
	class={cn('border-b border-border/70 transition-colors hover:bg-muted/40', className)}
	{...restProps}
>
	{@render children?.()}
</tr>
