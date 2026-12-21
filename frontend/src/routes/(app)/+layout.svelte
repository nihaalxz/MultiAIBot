<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { apiFetch, clearSession, currentUser, type UserProfile } from '$lib/api';
	import { theme } from '$lib/theme.svelte';
	import { avatarStore } from '$lib/avatars.svelte';
	import CartoonAvatar from '$lib/components/CartoonAvatar.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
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
		Settings,
		ChevronDown,
		Loader2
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
		{ href: '/', label: 'Overview', icon: LayoutDashboard },
		{ href: '/bots', label: 'Bots & Sandbox', icon: Bot },
		{ href: '/inbox', label: 'Inbox & Leads', icon: MessageSquare },
		{ href: '/account', label: 'Account Settings', icon: Settings }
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
		<div class="size-9 rounded-xl bg-brand text-brand-foreground flex items-center justify-center">
			<Loader2 class="size-4 animate-spin" />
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
						<div class="text-[11px] font-medium text-muted-foreground">
							{$currentUser.planTier} Plan
						</div>
					</div>
				</a>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					onclick={() => (mobileNavOpen = false)}
					class="text-muted-foreground hover:bg-sidebar-accent md:hidden"
					aria-label="Close menu"
				>
					<X class="size-4" />
				</Button>
			</div>

			<!-- Navigation -->
			<nav class="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
				<div class="space-y-1">
					<div class="px-2.5 pb-1 text-xs font-medium text-muted-foreground">
						Workspace
					</div>
					{#each navItems as item}
						{@const active = $page.url.pathname === item.href}
						<a
							href={item.href}
							onclick={() => (mobileNavOpen = false)}
							class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-colors {active
								? 'bg-card text-foreground shadow-xs border border-border/80'
								: 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground border border-transparent'}"
						>
							<item.icon class="size-4 shrink-0 {active ? 'text-foreground' : 'text-muted-foreground'}" />
							<span class="truncate">{item.label}</span>
						</a>
					{/each}
				</div>

				{#if $currentUser.role === 'SuperAdmin'}
					<div class="space-y-1">
						<div class="px-2.5 pb-1 text-xs font-medium text-muted-foreground">
							Platform Admin
						</div>
						<a
							href="/tenants"
							onclick={() => (mobileNavOpen = false)}
							class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-colors {$page.url.pathname.startsWith('/tenants')
								? 'bg-card text-foreground shadow-xs border border-border/80'
								: 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground border border-transparent'}"
						>
							<Building2 class="size-4 shrink-0 {$page.url.pathname.startsWith('/tenants') ? 'text-foreground' : 'text-muted-foreground'}" />
							<span class="truncate">SaaS Client Tenants</span>
						</a>
						<a
							href="/knowledge"
							onclick={() => (mobileNavOpen = false)}
							class="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-colors {$page.url.pathname.startsWith('/knowledge')
								? 'bg-card text-foreground shadow-xs border border-border/80'
								: 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground border border-transparent'}"
						>
							<BookOpen class="size-4 shrink-0 {$page.url.pathname.startsWith('/knowledge') ? 'text-foreground' : 'text-muted-foreground'}" />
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
							<Sun class="size-4 shrink-0" />
							<span>Light Mode</span>
						{:else}
							<Moon class="size-4 shrink-0" />
							<span>Dark Mode</span>
						{/if}
					</span>
					<span class="text-xs text-muted-foreground">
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
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						onclick={() => (mobileNavOpen = true)}
						class="-ml-2 text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
						aria-label="Open menu"
					>
						<Menu class="size-4" />
					</Button>
					<div class="flex items-center gap-2 text-xs text-muted-foreground truncate">
						<span class="hidden sm:inline font-medium text-muted-foreground">{$currentUser.tenantName}</span>
						<span class="hidden sm:inline text-border">/</span>
						<span class="font-semibold text-foreground text-[13px] tracking-tight truncate">{pageTitle}</span>
					</div>
				</div>

				<div class="flex items-center gap-2.5">
					<DropdownMenu.Root>
						<DropdownMenu.Trigger
							class="hidden sm:inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pl-1 pr-2.5 text-xs font-medium text-foreground hover:bg-accent transition-colors shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
							aria-label="Account menu"
						>
							<CartoonAvatar id={avatarStore.selected} class="size-6 ring-1 ring-border/60" />
							<span>{$currentUser.role}</span>
							<ChevronDown class="size-3 text-muted-foreground" />
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="w-56">
							<DropdownMenu.Label class="font-normal">
								<div class="flex flex-col space-y-0.5">
									<span class="text-xs font-semibold text-foreground truncate">{$currentUser.fullName}</span>
									<span class="text-[11px] text-muted-foreground truncate">{$currentUser.email}</span>
								</div>
							</DropdownMenu.Label>
							<DropdownMenu.Separator />
							<DropdownMenu.Item onSelect={() => goto('/account')}>
								<Settings class="size-3.5 text-muted-foreground" />
								<span>Account Settings</span>
							</DropdownMenu.Item>
							<DropdownMenu.Item onSelect={() => theme.toggle()}>
								{#if theme.isDark}
									<Sun class="size-3.5 text-amber-500" />
									<span>Switch to Light Mode</span>
								{:else}
									<Moon class="size-3.5 text-indigo-500" />
									<span>Switch to Dark Mode</span>
								{/if}
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Item variant="destructive" onSelect={logout}>
								<LogOut class="size-3.5" />
								<span>Sign Out</span>
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>
			</header>

			<main class="flex-1 p-5 md:p-8">
				{@render children()}
			</main>
		</div>
	</div>
{/if}
