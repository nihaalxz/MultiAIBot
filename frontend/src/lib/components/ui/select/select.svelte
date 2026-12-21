<script lang="ts">
	import { ChevronDown } from 'lucide-svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { cn } from '$lib/utils.js';

	export interface SelectOption {
		value: string;
		label: string;
		disabled?: boolean;
	}

	let {
		id,
		value = $bindable(''),
		options = [],
		placeholder = 'Select...',
		disabled = false,
		class: className,
		contentClass,
		onValueChange,
		'aria-label': ariaLabel
	}: {
		id?: string;
		value?: string;
		options: SelectOption[];
		placeholder?: string;
		disabled?: boolean;
		class?: string;
		contentClass?: string;
		onValueChange?: (value: string) => void;
		'aria-label'?: string;
	} = $props();

	const selectedLabel = $derived(
		options.find((o) => o.value === (value ?? ''))?.label ?? (value ? value : placeholder)
	);
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		{id}
		{disabled}
		aria-label={ariaLabel}
		class={cn(
			'flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 text-left text-[13px] font-medium text-foreground shadow-xs transition-colors hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
			className
		)}
	>
		<span class="truncate {!value && options.length === 0 ? 'text-muted-foreground' : ''}">
			{selectedLabel}
		</span>
		<ChevronDown class="size-3.5 shrink-0 text-muted-foreground" />
	</DropdownMenu.Trigger>

	<DropdownMenu.Content
		align="start"
		class={cn('min-w-(--bits-dropdown-menu-anchor-width)', contentClass)}
	>
		{#if options.length === 0}
			<div class="px-2.5 py-2 text-xs text-muted-foreground">{placeholder}</div>
		{:else}
			<DropdownMenu.RadioGroup
				value={value ?? ''}
				onValueChange={(next) => {
					value = next;
					onValueChange?.(next);
				}}
			>
				{#each options as opt (opt.value)}
					<DropdownMenu.RadioItem value={opt.value} disabled={opt.disabled}>
						{opt.label}
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>
