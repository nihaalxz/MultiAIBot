<script lang="ts">
	import type { HTMLTableAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	let { class: className, children, ...restProps }: HTMLTableAttributes = $props();
</script>

<div class="relative w-full overflow-x-auto">
	<table class={cn('w-full caption-bottom text-[13px]', className)} {...restProps}>
		{@render children?.()}
	</table>
</div>
