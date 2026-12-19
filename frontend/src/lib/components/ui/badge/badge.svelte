<script lang="ts" module>
	import { type VariantProps, tv } from 'tailwind-variants';

	export const badgeVariants = tv({
		base: 'inline-flex items-center justify-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium w-fit whitespace-nowrap shrink-0 transition-colors',
		variants: {
			variant: {
				default: 'border-transparent bg-primary text-primary-foreground',
				secondary: 'border-transparent bg-secondary text-secondary-foreground',
				outline: 'border-border bg-card text-foreground',
				success:
					'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
				warning:
					'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
				destructive:
					'border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400',
				brand:
					'border-brand/20 bg-brand/10 text-brand'
			}
		},
		defaultVariants: {
			variant: 'secondary'
		}
	});

	export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	let {
		class: className,
		variant = 'secondary',
		children,
		...restProps
	}: HTMLAttributes<HTMLSpanElement> & {
		variant?: BadgeVariant;
	} = $props();
</script>

<span class={cn(badgeVariants({ variant }), className)} {...restProps}>
	{@render children?.()}
</span>
