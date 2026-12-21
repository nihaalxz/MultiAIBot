<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';

	export const alertVariants = tv({
		base: 'relative w-full rounded-xl border px-4 py-3 text-xs flex items-start gap-2.5 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:mt-0.5',
		variants: {
			variant: {
				default: 'border-border bg-card text-card-foreground',
				destructive:
					'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400 [&>svg]:text-rose-600 dark:[&>svg]:text-rose-400',
				success:
					'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 [&>svg]:text-emerald-600 dark:[&>svg]:text-emerald-400',
				warning:
					'border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300 [&>svg]:text-amber-600 dark:[&>svg]:text-amber-400'
			}
		},
		defaultVariants: {
			variant: 'default'
		}
	});

	export type AlertVariant = VariantProps<typeof alertVariants>['variant'];
</script>

<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	let {
		class: className,
		variant = 'default',
		children,
		...restProps
	}: HTMLAttributes<HTMLDivElement> & { variant?: AlertVariant } = $props();
</script>

<div role="alert" class={cn(alertVariants({ variant }), className)} {...restProps}>
	{@render children?.()}
</div>
