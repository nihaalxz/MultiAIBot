<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLTableSectionElement> =
		$props();
</script>

<thead class={cn('bg-muted/50 [&_tr]:border-b [&_tr]:border-border', className)} {...restProps}>
	{@render children?.()}
</thead>
