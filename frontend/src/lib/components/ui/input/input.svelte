<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	type Props = HTMLInputAttributes & {
		value?: string | number | null;
		files?: FileList | null;
	};

	let {
		class: className,
		type = 'text',
		value = $bindable(),
		files = $bindable(),
		...restProps
	}: Props = $props();
</script>

{#if type === 'file'}
	<input
		type="file"
		bind:files
		class={cn(
			'flex h-9 w-full rounded-xl border border-input bg-card px-3 py-1.5 text-[13px] text-foreground shadow-xs transition-colors file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
			className
		)}
		{...restProps}
	/>
{:else}
	<input
		{type}
		bind:value
		class={cn(
			'flex h-9 w-full rounded-xl border border-input bg-card px-3 py-1 text-[13px] text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
			className
		)}
		{...restProps}
	/>
{/if}
