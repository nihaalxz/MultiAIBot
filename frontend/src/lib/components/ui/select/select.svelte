<script lang="ts">
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import { ChevronDown } from 'lucide-svelte';
	import { cn } from '$lib/utils.js';

	type Props = HTMLSelectAttributes & {
		value?: string;
	};

	let { class: className, value = $bindable(), children, ...restProps }: Props = $props();
</script>

<div class="relative flex w-full items-center">
	<select
		bind:value
		class={cn(
			'flex h-9 w-full appearance-none rounded-xl border border-input bg-card pr-8 pl-3 text-[13px] font-medium text-foreground shadow-xs transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
			className
		)}
		{...restProps}
	>
		{@render children?.()}
	</select>
	<ChevronDown class="pointer-events-none absolute right-2.5 size-3.5 text-muted-foreground" />
</div>
