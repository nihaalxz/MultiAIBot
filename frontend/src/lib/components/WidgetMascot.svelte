<script lang="ts">
	let {
		type = 'icon',
		logoUrl = null,
		size = 26,
		class: className = ''
	}: {
		type?: string;
		logoUrl?: string | null;
		size?: number;
		class?: string;
	} = $props();
</script>

{#if type === 'custom' && logoUrl}
	<img src={logoUrl} alt="Bot mascot" class="w-full h-full object-contain {className}" />
{:else if type === 'robot'}
	<svg width={size} height={size} viewBox="0 0 64 64" fill="none" class={className}>
		<g class="wm-bob">
			<line x1="32" y1="7" x2="32" y2="15" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
			<circle cx="32" cy="6" r="3.5" fill="#fde047" />
		</g>
		<rect x="12" y="15" width="40" height="34" rx="12" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3" />
		<rect x="18" y="24" width="28" height="14" rx="7" fill="#0f172a" />
		<g class="wm-blink">
			<circle cx="26" cy="31" r="3" fill="#38bdf8" />
			<circle cx="38" cy="31" r="3" fill="#38bdf8" />
		</g>
		<path d="M25 43c2 2.4 12 2.4 14 0" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" />
		<rect x="7" y="26" width="4" height="12" rx="2" fill="currentColor" />
		<rect x="53" y="26" width="4" height="12" rx="2" fill="currentColor" />
	</svg>
{:else if type === 'spark'}
	<svg width={size} height={size} viewBox="0 0 64 64" fill="none" class={className}>
		<circle cx="32" cy="32" r="22" fill="rgba(255,255,255,0.18)" stroke="currentColor" stroke-width="2.5" />
		<path class="wm-twinkle" d="M32 14l4.2 13.8L50 32l-13.8 4.2L32 50l-4.2-13.8L14 32l13.8-4.2L32 14z" fill="#fde047" />
		<circle class="wm-bob" cx="48" cy="17" r="3" fill="#fff" />
	</svg>
{:else if type === 'owl'}
	<svg width={size} height={size} viewBox="0 0 64 64" fill="none" class={className}>
		<path d="M16 20l6-7 10 5 10-5 6 7v20c0 9-7.2 16-16 16s-16-7-16-16V20z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3" />
		<circle cx="24" cy="31" r="7" fill="#fff" />
		<circle cx="40" cy="31" r="7" fill="#fff" />
		<g class="wm-blink">
			<circle cx="24" cy="31" r="3.2" fill="#0f172a" />
			<circle cx="40" cy="31" r="3.2" fill="#0f172a" />
		</g>
		<path d="M29 39l3 5 3-5h-6z" fill="#f59e0b" />
	</svg>
{:else if type === 'fox'}
	<svg width={size} height={size} viewBox="0 0 64 64" fill="none" class={className}>
		<path d="M14 14l11 10h14l11-10 3 22c0 10-9.4 18-21 18S11 46 11 36l3-22z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3" />
		<g class="wm-blink">
			<circle cx="24" cy="33" r="2.8" fill="#0f172a" />
			<circle cx="40" cy="33" r="2.8" fill="#0f172a" />
		</g>
		<circle cx="32" cy="43" r="3" fill="#0f172a" />
	</svg>
{:else}
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class={className}>
		<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
	</svg>
{/if}

<style>
	@keyframes wm-blink {
		0%, 46%, 50%, 100% {
			transform: scaleY(1);
		}
		48% {
			transform: scaleY(0.1);
		}
	}
	@keyframes wm-bob {
		0%, 100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-2px);
		}
	}
	@keyframes wm-twinkle {
		0%, 100% {
			transform: scale(1) rotate(0deg);
		}
		50% {
			transform: scale(1.08) rotate(8deg);
		}
	}
	:global(.wm-blink) {
		transform-box: fill-box;
		transform-origin: center;
		animation: wm-blink 4s infinite;
	}
	:global(.wm-bob) {
		animation: wm-bob 2.2s ease-in-out infinite;
	}
	:global(.wm-twinkle) {
		transform-box: fill-box;
		transform-origin: center;
		animation: wm-twinkle 2.8s ease-in-out infinite;
	}
</style>
