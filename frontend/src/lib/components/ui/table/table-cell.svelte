<script lang="ts">
	import type { HTMLTdAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	let { class: className, children, ...restProps }: HTMLTdAttributes = $props();
</script>

<td class={cn('px-4 py-3 align-middle text-[13px]', className)} {...restProps}>
	{@render children?.()}
</td>
