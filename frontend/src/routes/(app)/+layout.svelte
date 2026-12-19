<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { apiFetch, clearSession, currentUser, type UserProfile } from '$lib/api';
	import { theme } from '$lib/theme.svelte';
	import { avatarStore } from '$lib/avatars.svelte';
	import CartoonAvatar from '$lib/components/CartoonAvatar.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Separator } from '$lib/components/ui/separator';
	import {
		Bot,
		LayoutDashboard,
		BookOpen,
		MessageSquare,
		Building2,
		LogOut,
		Sun,
		Moon,
		Menu,
		X,
		Sparkles,
		Settings
	} from 'lucide-svelte';

	let { children } = $props();
	let checking = $state(true);
	let mobileNavOpen = $state(false);

	onMount(async () => {
		try {
			const me = await apiFetch<UserProfile>('/api/auth/me');
			currentUser.set(me);
			avatarStore.loadForUser(me.id);
		} catch {
			clearSession();
			goto('/login');
		} finally {
			checking = false;
		}
	});

	function logout() {
		clearSession();
		goto('/login');
	}

	const navItems = [
		{
			href: '/',
			label: 'Overview',
			icon: LayoutDashboard,
			iconColor: 'text-[#0071e3] dark:text-[#0a84ff]',
			iconBg: 'bg-blue-500/12'
		},
		{
			href: '/bots',
			label: 'Bots & Sandbox',
			icon: Bot,
			iconColor: 'text-[#10a37f] dark:text-emerald-400',
			iconBg: 'bg-emerald-500/12'
		},
		{
			href: '/inbox',
			label: 'Inbox & Leads',
			icon: MessageSquare,
			iconColor: 'text-amber-600 dark:text-amber-400',
			iconBg: 'bg-amber-500/12'
		},
		{
			href: '/account',
			label: 'Account Settings',
			icon: Settings,
			iconColor: 'text-sky-600 dark:text-sky-400',
			iconBg: 'bg-sky-500/12'
		}
	];

	const pageTitle = $derived.by(() => {
		const path = $page.url.pathname;
		if (path === '/') return 'Overview';
		if (path.startsWith('/bots')) return 'Bots & Live Sandbox';
		if (path.startsWith('/knowledge')) return 'Knowledge & FAQs';
		if (path.startsWith('/inbox')) return 'Inbox, Gaps & Leads';
		if (path.startsWith('/account')) return 'Account Settings';
		if (path.startsWith('/tenants')) return 'Client Tenants';
		return 'Workspace';
	});
</script>

{#if checking}
	<div class="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
		<div class="size-9 rounded-xl bg-gradient-to-br from-[#0071e3] to-[#10a37f] text-white flex items-center justify-center shadow-sm">
			<Sparkles class="size-4 animate-pulse" />
		</div>
		<p class="text-xs font-medium text-muted-foreground tracking-tight">Loading workspace...</p>
	</div>
{:else if $currentUser}
	<div class="min-h-screen flex bg-background text-foreground">
		<!-- Mobile overlay -->
		{#if mobileNavOpen}
			<button
				type="button"
				aria-label="Close navigation"
				onclick={() => (mobileNavOpen = false)}
				class="fixed inset-0 z-40 bg-black/30 backdrop-blur-xs md:hidden"
			></button>
		{/if}

		<!-- Sidebar -->
		<aside
			class="fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform duration-200 ease-out md:sticky md:top-0 md:h-screen md:translate-x-0 {mobileNavOpen
				? 'translate-x-0'
				: '-translate-x-full'}"
		>
			<!-- Brand & Tenant Header -->
			<div class="h-14 px-4 flex items-center justify-between border-b border-sidebar-border shrink-0">
				<a href="/" class="flex items-center gap-2.5 min-w-0">
					<CartoonAvatar id={avatarStore.selected} class="size-8 ring-1 ring-border/80 shadow-xs" />
					<div class="min-w-0">
						<div class="text-[13px] font-semibold tracking-tight text-sidebar-foreground truncate">
							{$currentUser.tenantName}
						</div>
						<div class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
							{$currentUser.planTier} Plan
						</div>
					</div>
				</a>
				<button
					type="button"
					onclick={() => (mobileNavOpen = false)}
					class="p-1.5 rounded-lg text-muted-foreground hover:bg-sidebar-accent md:hidden"
					aria-label="Close menu"
				>
					<X class="size-4" />
				</button>
			</div>

			<!-- Navigation -->
			<nav class="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
				<div class="space-y-1">
					<div class="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
						Workspace
					</div>
					{#each navItems as item}
						{@const active = $page.url.pathname === item.href}
						<a
							href={item.href}
							onclick={() => (mobileNavOpen = false)}
							class="group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 {active
								? 'bg-card text-foreground shadow-xs border border-border/80'
								: 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground border border-transparent'}"
						>
							<span class="size-6 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 {item.iconBg}">
								<item.icon class="size-3.5 {item.iconColor}" />
							</span>
							<span class="truncate">{item.label}</span>
						</a>
					{/each}
				</div>

				{#if $currentUser.role === 'SuperAdmin'}
					<div class="space-y-1">
						<div class="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80">
							Platform Admin
						</div>
						<a
							href="/tenants"
							onclick={() => (mobileNavOpen = false)}
							class="group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 {$page.url.pathname.startsWith('/tenants')
								? 'bg-card text-foreground shadow-xs border border-border/80'
								: 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground border border-transparent'}"
						>
							<span class="size-6 rounded-lg bg-fuchsia-500/12 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
								<Building2 class="size-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
							</span>
							<span class="truncate">SaaS Client Tenants</span>
						</a>
						<a
							href="/knowledge"
							onclick={() => (mobileNavOpen = false)}
							class="group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 {$page.url.pathname.startsWith('/knowledge')
								? 'bg-card text-foreground shadow-xs border border-border/80'
								: 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground border border-transparent'}"
						>
							<span class="size-6 rounded-lg bg-violet-500/12 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
								<BookOpen class="size-3.5 text-violet-600 dark:text-violet-400" />
							</span>
							<span class="truncate">Knowledge &amp; FAQs</span>
						</a>
					</div>
				{/if}
			</nav>

			<!-- Sidebar Footer -->
			<div class="p-3 border-t border-sidebar-border space-y-2 shrink-0">
				<button
					type="button"
					onclick={() => theme.toggle()}
					class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors cursor-pointer"
				>
					<span class="inline-flex items-center gap-2">
						{#if theme.isDark}
							<span class="size-5 rounded-md bg-amber-500/15 flex items-center justify-center">
								<Sun class="size-3.5 text-amber-500" />
							</span>
							<span>Light Mode</span>
						{:else}
							<span class="size-5 rounded-md bg-indigo-500/12 flex items-center justify-center">
								<Moon class="size-3.5 text-indigo-600 dark:text-indigo-400" />
							</span>
							<span>Dark Mode</span>
						{/if}
					</span>
					<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-secondary text-secondary-foreground">
						{theme.isDark ? 'Dark' : 'Light'}
					</span>
				</button>

				<Separator />

				<div class="flex items-center justify-between gap-2 px-1 py-1">
					<a
						href="/account"
						onclick={() => (mobileNavOpen = false)}
						class="flex items-center gap-2.5 min-w-0 flex-1 rounded-xl p-1 -m-1 hover:bg-sidebar-accent transition-colors"
						title="Account Settings"
					>
						<CartoonAvatar id={avatarStore.selected} class="size-8 ring-2 ring-border/80 shadow-xs" />
						<div class="min-w-0">
							<div class="text-xs font-semibold text-foreground truncate">{$currentUser.fullName}</div>
							<div class="text-[11px] text-muted-foreground truncate">{$currentUser.email}</div>
						</div>
					</a>
					<Button
						variant="ghost"
						size="icon-sm"
						onclick={logout}
						title="Sign out"
						aria-label="Sign out"
						class="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 shrink-0"
					>
						<LogOut class="size-3.5" />
					</Button>
				</div>
			</div>
		</aside>

		<!-- Main Content Column -->
		<div class="flex-1 flex flex-col min-w-0">
			<!-- Sticky Frosted Top Header -->
			<header class="sticky top-0 z-30 h-14 border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-8 flex items-center justify-between gap-4">
				<div class="flex items-center gap-3 min-w-0">
					<button
						type="button"
						onclick={() => (mobileNavOpen = true)}
						class="p-2 -ml-2 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
						aria-label="Open menu"
					>
						<Menu class="size-4" />
					</button>
					<div class="flex items-center gap-2 text-xs text-muted-foreground truncate">
						<span class="hidden sm:inline font-medium text-muted-foreground">{$currentUser.tenantName}</span>
						<span class="hidden sm:inline text-border">/</span>
						<span class="font-semibold text-foreground text-[13px] tracking-tight truncate">{pageTitle}</span>
					</div>
				</div>

				<div class="flex items-center gap-2.5">
					<a
						href="/account"
						class="hidden sm:inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-3 text-xs font-medium text-foreground hover:bg-accent transition-colors shadow-xs"
						title="Account Settings"
					>
						<CartoonAvatar id={avatarStore.selected} class="size-6 ring-1 ring-border/60" />
						<span class="size-1.5 rounded-full bg-emerald"></span>
						<span>{$currentUser.role}</span>
					</a>
				</div>
			</header>

			<main class="flex-1 p-5 md:p-8">
				{@render children()}
			</main>
		</div>
	</div>
{/if}
