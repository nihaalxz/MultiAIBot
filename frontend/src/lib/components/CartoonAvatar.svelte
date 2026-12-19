<script lang="ts">
	import type { AvatarId } from '$lib/avatars.svelte';
	import { cn } from '$lib/utils.js';

	let {
		id = 'bot',
		class: className = 'size-8'
	}: {
		id?: AvatarId;
		class?: string;
	} = $props();
</script>

<div class={cn('relative inline-flex shrink-0 overflow-hidden rounded-full select-none', className)}>
	{#if id === 'bot'}
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-bot-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#34d399" />
					<stop offset="100%" stop-color="#0d9488" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-bot-bg)" />
			<rect x="30" y="9" width="4" height="9" rx="2" fill="#ffffff" opacity="0.9" />
			<circle cx="32" cy="8" r="4" fill="#fde047" />
			<rect x="14" y="20" width="36" height="28" rx="11" fill="#ffffff" />
			<rect x="10" y="29" width="4" height="10" rx="2" fill="#d1fae5" />
			<rect x="50" y="29" width="4" height="10" rx="2" fill="#d1fae5" />
			<rect x="19" y="26" width="26" height="16" rx="7" fill="#0f172a" />
			<circle cx="26" cy="34" r="3.2" fill="#34d399" />
			<circle cx="38" cy="34" r="3.2" fill="#34d399" />
			<circle cx="27" cy="32.8" r="1" fill="#ffffff" />
			<circle cx="39" cy="32.8" r="1" fill="#ffffff" />
			<path d="M27 38.5 Q32 42 37 38.5" stroke="#5eead4" stroke-width="2" fill="none" stroke-linecap="round" />
			<rect x="21" y="51" width="22" height="15" rx="7" fill="#065f46" opacity="0.35" />
		</svg>
	{:else if id === 'astronaut'}
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-astro-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#38bdf8" />
					<stop offset="100%" stop-color="#1d4ed8" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-astro-bg)" />
			<circle cx="14" cy="14" r="1.5" fill="#fff" opacity="0.8" />
			<circle cx="51" cy="16" r="1.2" fill="#fff" opacity="0.7" />
			<circle cx="48" cy="44" r="1.4" fill="#fff" opacity="0.6" />
			<ellipse cx="32" cy="58" rx="18" ry="12" fill="#e2e8f0" />
			<rect x="27" y="50" width="10" height="5" rx="2" fill="#38bdf8" />
			<circle cx="32" cy="32" r="18" fill="#ffffff" />
			<rect x="19" y="21" width="26" height="20" rx="9.5" fill="#0f172a" />
			<path d="M22 25 Q27 21 34 23" stroke="#7dd3fc" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.7" />
			<circle cx="27" cy="31" r="2.6" fill="#f8fafc" />
			<circle cx="37" cy="31" r="2.6" fill="#f8fafc" />
			<circle cx="24" cy="35" r="2" fill="#fb7185" opacity="0.6" />
			<circle cx="40" cy="35" r="2" fill="#fb7185" opacity="0.6" />
			<path d="M28.5 35.5 Q32 38.5 35.5 35.5" stroke="#f8fafc" stroke-width="1.8" fill="none" stroke-linecap="round" />
		</svg>
	{:else if id === 'fox'}
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-fox-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#fbbf24" />
					<stop offset="100%" stop-color="#ea580c" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-fox-bg)" />
			<polygon points="15,28 19,10 30,22" fill="#c2410c" />
			<polygon points="18,26 20,15 27,22" fill="#fef3c7" />
			<polygon points="49,28 45,10 34,22" fill="#c2410c" />
			<polygon points="46,26 44,15 37,22" fill="#fef3c7" />
			<ellipse cx="32" cy="58" rx="18" ry="12" fill="#0ea5e9" />
			<rect x="20" y="45" width="24" height="6" rx="3" fill="#0284c7" />
			<path d="M14 34 Q14 19 32 19 Q50 19 50 34 Q50 47 32 49 Q14 47 14 34 Z" fill="#f97316" />
			<path d="M14 35 Q22 33 32 44 Q42 33 50 35 Q48 47 32 49 Q16 47 14 35 Z" fill="#fff7ed" />
			<circle cx="25" cy="31" r="2.6" fill="#1c1917" />
			<circle cx="39" cy="31" r="2.6" fill="#1c1917" />
			<circle cx="25.8" cy="30" r="0.9" fill="#ffffff" />
			<circle cx="39.8" cy="30" r="0.9" fill="#ffffff" />
			<polygon points="29,37 35,37 32,41" fill="#1c1917" />
			<path d="M29.5 41.5 Q32 43.5 34.5 41.5" stroke="#9a3412" stroke-width="1.5" fill="none" stroke-linecap="round" />
		</svg>
	{:else if id === 'cat'}
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-cat-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#c084fc" />
					<stop offset="100%" stop-color="#6d28d9" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-cat-bg)" />
			<polygon points="15,30 17,11 29,22" fill="#1e1b4b" />
			<polygon points="18,28 19,16 26,22" fill="#f5d0fe" />
			<polygon points="49,30 47,11 35,22" fill="#1e1b4b" />
			<polygon points="46,28 45,16 38,22" fill="#f5d0fe" />
			<ellipse cx="32" cy="59" rx="18" ry="12" fill="#312e81" />
			<circle cx="32" cy="34" r="17" fill="#1e1b4b" />
			<ellipse cx="32" cy="40" rx="10" ry="7" fill="#f8fafc" />
			<!-- Cute round glasses -->
			<circle cx="25" cy="31" r="5.5" fill="#e0e7ff" fill-opacity="0.3" stroke="#fbbf24" stroke-width="2" />
			<circle cx="39" cy="31" r="5.5" fill="#e0e7ff" fill-opacity="0.3" stroke="#fbbf24" stroke-width="2" />
			<line x1="30.5" y1="31" x2="33.5" y2="31" stroke="#fbbf24" stroke-width="2" />
			<circle cx="25" cy="31" r="2.2" fill="#f8fafc" />
			<circle cx="39" cy="31" r="2.2" fill="#f8fafc" />
			<polygon points="30,38 34,38 32,40.5" fill="#f472b6" />
			<path d="M29 42.5 Q32 44.5 35 42.5" stroke="#475569" stroke-width="1.5" fill="none" stroke-linecap="round" />
		</svg>
	{:else if id === 'panda'}
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-panda-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#fda4af" />
					<stop offset="100%" stop-color="#e11d48" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-panda-bg)" />
			<circle cx="17" cy="18" r="7" fill="#18181b" />
			<circle cx="47" cy="18" r="7" fill="#18181b" />
			<ellipse cx="32" cy="58" rx="18" ry="12" fill="#18181b" />
			<circle cx="32" cy="34" r="18" fill="#ffffff" />
			<ellipse cx="24" cy="32" rx="5.5" ry="4.5" transform="rotate(-15 24 32)" fill="#18181b" />
			<ellipse cx="40" cy="32" rx="5.5" ry="4.5" transform="rotate(15 40 32)" fill="#18181b" />
			<circle cx="24.5" cy="31.5" r="2" fill="#ffffff" />
			<circle cx="39.5" cy="31.5" r="2" fill="#ffffff" />
			<circle cx="19" cy="38.5" r="2.8" fill="#fda4af" opacity="0.7" />
			<circle cx="45" cy="38.5" r="2.8" fill="#fda4af" opacity="0.7" />
			<ellipse cx="32" cy="38" rx="3" ry="2" fill="#18181b" />
			<path d="M29 41.5 Q32 44 35 41.5" stroke="#18181b" stroke-width="1.8" fill="none" stroke-linecap="round" />
		</svg>
	{:else if id === 'bear'}
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-bear-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#22d3ee" />
					<stop offset="100%" stop-color="#0284c7" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-bear-bg)" />
			<circle cx="18" cy="19" r="6.5" fill="#78350f" />
			<circle cx="18" cy="19" r="3.5" fill="#b45309" />
			<circle cx="46" cy="19" r="6.5" fill="#78350f" />
			<circle cx="46" cy="19" r="3.5" fill="#b45309" />
			<ellipse cx="32" cy="59" rx="19" ry="12" fill="#78350f" />
			<circle cx="32" cy="35" r="17.5" fill="#92400e" />
			<!-- Aviator goggles on forehead -->
			<rect x="16" y="21" width="32" height="5" rx="2.5" fill="#1e293b" />
			<circle cx="25" cy="23.5" r="5" fill="#7dd3fc" stroke="#cbd5e1" stroke-width="2" />
			<circle cx="39" cy="23.5" r="5" fill="#7dd3fc" stroke="#cbd5e1" stroke-width="2" />
			<ellipse cx="32" cy="40" rx="8.5" ry="6.5" fill="#fde68a" />
			<circle cx="25" cy="34" r="2.3" fill="#1c1917" />
			<circle cx="39" cy="34" r="2.3" fill="#1c1917" />
			<circle cx="25.7" cy="33.2" r="0.8" fill="#ffffff" />
			<circle cx="39.7" cy="33.2" r="0.8" fill="#ffffff" />
			<ellipse cx="32" cy="37.5" rx="2.8" ry="2" fill="#1c1917" />
			<path d="M29.2 41 Q32 43.2 34.8 41" stroke="#451a03" stroke-width="1.6" fill="none" stroke-linecap="round" />
		</svg>
	{:else if id === 'ninja'}
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-ninja-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#818cf8" />
					<stop offset="100%" stop-color="#334155" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-ninja-bg)" />
			<ellipse cx="32" cy="59" rx="18" ry="12" fill="#0f172a" />
			<circle cx="32" cy="33" r="18" fill="#1e293b" />
			<!-- Headband -->
			<rect x="14" y="21" width="36" height="6" rx="2" fill="#ef4444" />
			<path d="M48 24 L56 20 L54 27 Z" fill="#dc2626" />
			<!-- Eye slot -->
			<rect x="19" y="28" width="26" height="10" rx="5" fill="#fde68a" />
			<circle cx="26" cy="33" r="2.6" fill="#0f172a" />
			<circle cx="38" cy="33" r="2.6" fill="#0f172a" />
			<circle cx="26.8" cy="32" r="0.9" fill="#ffffff" />
			<circle cx="38.8" cy="32" r="0.9" fill="#ffffff" />
		</svg>
	{:else}
		<!-- wizard -->
		<svg viewBox="0 0 64 64" class="h-full w-full" aria-hidden="true">
			<defs>
				<linearGradient id="av-wiz-bg" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stop-color="#60a5fa" />
					<stop offset="100%" stop-color="#4338ca" />
				</linearGradient>
			</defs>
			<rect width="64" height="64" fill="url(#av-wiz-bg)" />
			<ellipse cx="32" cy="59" rx="18" ry="12" fill="#312e81" />
			<circle cx="32" cy="36" r="15" fill="#fde68a" />
			<!-- Beard -->
			<path d="M18 39 Q32 56 46 39 Q43 53 32 54 Q21 53 18 39 Z" fill="#f8fafc" />
			<!-- Hat -->
			<polygon points="32,4 13,26 51,26" fill="#1e3a8a" />
			<ellipse cx="32" cy="26" rx="22" ry="4.5" fill="#1e40af" />
			<circle cx="30" cy="17" r="2" fill="#fde047" />
			<circle cx="37" cy="21" r="1.2" fill="#fef08a" />
			<circle cx="26" cy="35" r="2.2" fill="#1e293b" />
			<circle cx="38" cy="35" r="2.2" fill="#1e293b" />
			<circle cx="26.7" cy="34.2" r="0.8" fill="#ffffff" />
			<circle cx="38.7" cy="34.2" r="0.8" fill="#ffffff" />
			<circle cx="21" cy="39" r="2.2" fill="#fb7185" opacity="0.55" />
			<circle cx="43" cy="39" r="2.2" fill="#fb7185" opacity="0.55" />
		</svg>
	{/if}
</div>
