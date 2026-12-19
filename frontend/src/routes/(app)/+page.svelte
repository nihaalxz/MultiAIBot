<script lang="ts">
	import { onMount } from 'svelte';
	import { apiFetch, currentUser, type AnalyticsOverview } from '$lib/api';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { Progress } from '$lib/components/ui/progress';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import {
		Bot,
		BookOpen,
		MessageSquare,
		Sparkles,
		AlertCircle,
		UserPlus,
		ArrowUpRight,
		Zap,
		Database
	} from 'lucide-svelte';

	let stats = $state<AnalyticsOverview | null>(null);
	let aiHealth = $state<boolean | null>(null);
	let loading = $state(true);

	onMount(async () => {
		try {
			const [overview, health] = await Promise.all([
				apiFetch<AnalyticsOverview>('/api/inbox/analytics'),
				apiFetch<{ ollamaHealthy: boolean }>('/api/bots/ai-health').catch(() => ({
					ollamaHealthy: false
				}))
			]);
			stats = overview;
			aiHealth = health.ollamaHealthy;
		} finally {
			loading = false;
		}
	});

	const quotaPct = $derived(
		stats && stats.monthlyQuota > 0
			? Math.min(100, Math.round((stats.totalMessagesThisMonth / stats.monthlyQuota) * 100))
			: 0
	);

	const cacheRate = $derived(
		stats && stats.totalMessagesThisMonth > 0
			? Math.round((stats.cacheHitsThisMonth / stats.totalMessagesThisMonth) * 100)
			: 0
	);
</script>

<div class="max-w-6xl mx-auto space-y-8">
	<!-- Page Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">AI Support Overview</h1>
			<p class="text-[13px] text-muted-foreground">
				Monitor knowledge coverage, semantic cache deflection, and live customer leads.
			</p>
		</div>

		<div class="flex items-center gap-2.5">
			{#if aiHealth === null}
				<Badge variant="outline" class="px-3 py-1.5 text-xs">
					<span class="size-2 rounded-full bg-muted-foreground/50 animate-pulse"></span>
					<span>Checking AI Engine...</span>
				</Badge>
			{:else if aiHealth}
				<Badge variant="success" class="px-3 py-1.5 text-xs">
					<span class="relative flex size-2">
						<span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75"></span>
						<span class="relative inline-flex size-2 rounded-full bg-emerald-500"></span>
					</span>
					<span>Ollama AI Engine Online</span>
				</Badge>
			{:else}
				<Badge variant="warning" class="px-3 py-1.5 text-xs">
					<span class="size-2 rounded-full bg-amber-500"></span>
					<span>Ollama Offline (Check BaseUrl)</span>
				</Badge>
			{/if}
		</div>
	</div>

	{#if loading}
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			{#each Array(4) as _}
				<Card>
					<CardContent class="pt-5 space-y-3">
						<Skeleton class="h-4 w-24" />
						<Skeleton class="h-8 w-16" />
						<Skeleton class="h-3 w-32" />
					</CardContent>
				</Card>
			{/each}
		</div>
		<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
			{#each Array(3) as _}
				<Skeleton class="h-36 w-full rounded-2xl" />
			{/each}
		</div>
	{:else if stats}
		<!-- KPI Grid -->
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			<Card>
				<CardContent class="pt-5 space-y-3">
					<div class="flex items-center justify-between">
						<span class="text-xs font-medium text-muted-foreground">Active Bots</span>
						<div class="size-8 rounded-xl bg-violet-500/12 flex items-center justify-center text-violet-600 dark:text-violet-400">
							<Bot class="size-4" />
						</div>
					</div>
					<div class="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
						{stats.totalBots}
					</div>
					<div class="text-xs text-muted-foreground flex items-center gap-1.5">
						<Database class="size-3.5 text-brand" />
						<span>{stats.totalKnowledgeSources} sources &bull; {stats.totalIndexedChunks.toLocaleString()} chunks</span>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-3">
					<div class="flex items-center justify-between">
						<span class="text-xs font-medium text-muted-foreground">Monthly Messages</span>
						<div class="size-8 rounded-xl bg-brand/10 flex items-center justify-center text-brand">
							<MessageSquare class="size-4" />
						</div>
					</div>
					<div class="flex items-baseline gap-2">
						<span class="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
							{stats.totalMessagesThisMonth.toLocaleString()}
						</span>
						<span class="text-xs text-muted-foreground tabular-nums">
							/ {stats.monthlyQuota.toLocaleString()}
						</span>
					</div>
					<div class="space-y-1.5">
						<Progress value={stats.totalMessagesThisMonth} max={stats.monthlyQuota} indicatorClass="bg-brand" />
						<div class="text-[11px] text-muted-foreground tabular-nums">
							{quotaPct}% of monthly quota used
						</div>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-3">
					<div class="flex items-center justify-between">
						<span class="text-xs font-medium text-muted-foreground">Instant Cache &amp; FAQ</span>
						<div class="size-8 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald">
							<Zap class="size-4" />
						</div>
					</div>
					<div class="flex items-baseline gap-2">
						<span class="text-3xl font-semibold tracking-tight tabular-nums text-emerald">
							{stats.cacheHitsThisMonth.toLocaleString()}
						</span>
						{#if cacheRate > 0}
							<Badge variant="success">{cacheRate}% zero-CPU</Badge>
						{/if}
					</div>
					<div class="text-xs text-muted-foreground">
						{stats.totalFaqs} active curated FAQs
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-3">
					<div class="flex items-center justify-between">
						<span class="text-xs font-medium text-muted-foreground">Leads &amp; Gaps</span>
						<div class="size-8 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
							<UserPlus class="size-4" />
						</div>
					</div>
					<div class="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
						{stats.leadsCaptured.toLocaleString()}
					</div>
					<div class="text-xs">
						{#if stats.unansweredGapsCount > 0}
							<a href="/inbox" class="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400 hover:underline">
								<span>{stats.unansweredGapsCount} unanswered gaps pending review</span>
								<ArrowUpRight class="size-3" />
							</a>
						{:else}
							<span class="text-muted-foreground">0 unanswered gaps pending</span>
						{/if}
					</div>
				</CardContent>
			</Card>
		</div>

		<!-- Quick Workflow Section -->
		<div class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="text-sm font-semibold tracking-tight text-foreground">Workflow Playbook</h2>
				<span class="text-xs text-muted-foreground">{stats.totalConversations} total conversations logged</span>
			</div>

			<div class="grid grid-cols-1 gap-4 {$currentUser?.role === 'SuperAdmin' ? 'md:grid-cols-3' : 'md:grid-cols-2'}">
				{#if $currentUser?.role === 'SuperAdmin'}
					<a href="/knowledge" class="group block">
						<Card class="h-full transition-all duration-150 hover:border-foreground/25 hover:-translate-y-0.5">
							<CardHeader>
								<div class="flex items-center justify-between">
									<div class="size-9 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
										<BookOpen class="size-4" />
									</div>
									<ArrowUpRight class="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
								</div>
								<CardTitle class="pt-2">1. Train Company Knowledge</CardTitle>
								<CardDescription>
									Crawl website pages, upload PDFs or price sheets, and define exact FAQ overrides.
								</CardDescription>
							</CardHeader>
						</Card>
					</a>
				{/if}

				<a href="/bots" class="group block">
					<Card class="h-full transition-all duration-150 hover:border-foreground/25 hover:-translate-y-0.5">
						<CardHeader>
							<div class="flex items-center justify-between">
								<div class="size-9 rounded-xl bg-emerald-500/10 text-emerald flex items-center justify-center">
									<Sparkles class="size-4" />
								</div>
								<ArrowUpRight class="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
							</div>
							<CardTitle class="pt-2">2. Test Sandbox &amp; Embed</CardTitle>
							<CardDescription>
								Chat with your bot live, tune LLM routing &amp; persona, and copy the 1-line &lt;script&gt; tag.
							</CardDescription>
						</CardHeader>
					</Card>
				</a>

				<a href="/inbox" class="group block">
					<Card class="h-full transition-all duration-150 hover:border-foreground/25 hover:-translate-y-0.5">
						<CardHeader>
							<div class="flex items-center justify-between">
								<div class="size-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
									<AlertCircle class="size-4" />
								</div>
								<ArrowUpRight class="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
							</div>
							<CardTitle class="pt-2">3. Review Gaps &amp; Takeover</CardTitle>
							<CardDescription>
								Promote missed customer questions into instant FAQs and jump into live visitor chats.
							</CardDescription>
						</CardHeader>
					</Card>
				</a>
			</div>
		</div>

		<!-- Quick Action Banner -->
		<Card class="bg-muted/40">
			<CardContent class="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<div class="space-y-0.5">
					<div class="text-sm font-semibold tracking-tight text-foreground">
						Ready to deploy on a client website?
					</div>
					<p class="text-xs text-muted-foreground">
						Configure allowed CORS domains, customize widget branding, and test live streaming responses in Sandbox.
					</p>
				</div>
				<div class="flex items-center gap-2 shrink-0">
					{#if $currentUser?.role === 'SuperAdmin'}
						<Button href="/knowledge" variant="outline" size="sm">Manage Knowledge</Button>
					{/if}
					<Button href="/bots" size="sm">Open Bot Studio</Button>
				</div>
			</CardContent>
		</Card>
	{/if}
</div>
