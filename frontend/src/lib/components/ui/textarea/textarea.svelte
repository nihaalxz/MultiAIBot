<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	type Props = HTMLTextareaAttributes & {
		value?: string | null;
	};

	let { class: className, value = $bindable(), ...restProps }: Props = $props();
</script>

<textarea
	bind:value
	class={cn(
		'flex min-h-16 w-full rounded-xl border border-input bg-card px-3 py-2 text-[13px] text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
		className
	)}
	{...restProps}
></textarea>
