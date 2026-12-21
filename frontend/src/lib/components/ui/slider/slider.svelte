<script lang="ts">
	import { Slider as SliderPrimitive } from 'bits-ui';
	import { cn } from '$lib/utils.js';

	let {
		ref = $bindable(null),
		value = $bindable(0),
		min = 0,
		max = 100,
		step = 1,
		disabled = false,
		id,
		class: className,
		onValueChange,
		'aria-label': ariaLabel
	}: {
		ref?: HTMLElement | null;
		value?: number;
		min?: number;
		max?: number;
		step?: number;
		disabled?: boolean;
		id?: string;
		class?: string;
		onValueChange?: (value: number) => void;
		'aria-label'?: string;
	} = $props();
</script>

<SliderPrimitive.Root
	type="single"
	bind:ref
	bind:value
	{min}
	{max}
	{step}
	{disabled}
	{id}
	{onValueChange}
	aria-label={ariaLabel}
	class={cn(
		'relative flex w-full touch-none select-none items-center py-2 data-[disabled]:opacity-50',
		className
	)}
>
	{#snippet children({ thumbItems })}
		<span class="relative h-1.5 w-full grow overflow-hidden rounded-full bg-secondary">
			<SliderPrimitive.Range class="absolute h-full bg-brand" />
		</span>
		{#each thumbItems as thumb (thumb.index)}
			<SliderPrimitive.Thumb
				index={thumb.index}
				class="block size-4 rounded-full border-2 border-brand bg-background shadow-sm ring-offset-background transition-colors hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none cursor-grab active:cursor-grabbing"
			/>
		{/each}
	{/snippet}
</SliderPrimitive.Root>
