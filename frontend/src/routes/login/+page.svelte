<script lang="ts">
	import { goto } from '$app/navigation';
	import { apiFetch, setSession, type UserProfile } from '$lib/api';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent } from '$lib/components/ui/card';
	import { ArrowRight, AlertCircle, Loader2 } from 'lucide-svelte';

	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let errorMsg = $state('');

	async function handleSubmit(e: Event) {
		e.preventDefault();
		errorMsg = '';
		loading = true;
		try {
			const res = await apiFetch<{ accessToken: string; user: UserProfile }>('/api/auth/login', {
				method: 'POST',
				body: JSON.stringify({ email, password })
			});

			setSession(res.accessToken, res.user);
			goto('/');
		} catch (err: any) {
			errorMsg = err?.message || 'Authentication failed';
		} finally {
			loading = false;
		}
	}
</script>

<div class="relative min-h-screen flex items-center justify-center p-4 overflow-hidden bg-slate-950">
	<!-- Starry Night Backdrop -->
	<div
		aria-hidden="true"
		class="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
		style="background-image: url('/images/starry-night-bg.jpg');"
	></div>
	<div aria-hidden="true" class="absolute inset-0 bg-slate-950/30"></div>

	<div class="relative z-10 w-full max-w-[390px]">
		<Card class="overflow-hidden bg-slate-950/35 backdrop-blur-xl border border-white/25 text-white shadow-2xl">
			<CardContent class="pt-7 pb-7 space-y-6">
				<div class="text-center">
					<h1 class="text-2xl font-semibold tracking-tight text-white">
						TexasAI
					</h1>
				</div>

				{#if errorMsg}
					<div class="flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/20 px-3 py-2.5 text-xs font-medium text-rose-100">
						<AlertCircle class="size-4 shrink-0 mt-0.5" />
						<span>{errorMsg}</span>
					</div>
				{/if}

				<form onsubmit={handleSubmit} class="space-y-3.5">
					<div class="relative">
						<input
							id="email"
							type="email"
							bind:value={email}
							required
							placeholder=" "
							class="peer h-12 w-full rounded-xl border border-white/25 bg-white/12 px-3.5 pt-4 pb-1 text-[13px] text-white outline-none transition-colors focus:border-white/60 focus:ring-2 focus:ring-white/25"
						/>
						<label
							for="email"
							class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-white/65 transition-all duration-150 peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:text-white/80 peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:text-white/80"
						>
							Email Address
						</label>
					</div>

					<div class="relative">
						<input
							id="password"
							type="password"
							bind:value={password}
							required
							minlength={6}
							placeholder=" "
							class="peer h-12 w-full rounded-xl border border-white/25 bg-white/12 px-3.5 pt-4 pb-1 text-[13px] text-white outline-none transition-colors focus:border-white/60 focus:ring-2 focus:ring-white/25"
						/>
						<label
							for="password"
							class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-white/65 transition-all duration-150 peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-[10px] peer-focus:text-white/80 peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[10px] peer-[:not(:placeholder-shown)]:text-white/80"
						>
							Password
						</label>
					</div>

					<Button
						type="submit"
						disabled={loading}
						class="w-full h-11 mt-2 bg-white text-slate-950 hover:bg-white/90 shadow-md"
					>
						{#if loading}
							<Loader2 class="size-4 animate-spin" />
							<span>Please wait...</span>
						{:else}
							<span>Sign In</span>
							<ArrowRight class="size-3.5" />
						{/if}
					</Button>
				</form>
			</CardContent>
		</Card>
	</div>
</div>
