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
					<span class="size-2 rounded-full bg-muted-foreground"></span>
					<span>Checking AI Engine...</span>
				</Badge>
			{:else if aiHealth}
				<Badge variant="success" class="px-3 py-1.5 text-xs">
					<span class="size-2 rounded-full bg-emerald-500"></span>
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
					<div class="flex items-center justify-between text-xs font-medium text-muted-foreground">
						<span>Active Bots</span>
						<Bot class="size-4 text-muted-foreground" />
					</div>
					<div class="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
						{stats.totalBots}
					</div>
					<div class="text-xs text-muted-foreground flex items-center gap-1.5">
						<Database class="size-3.5 shrink-0" />
						<span>{stats.totalKnowledgeSources} sources &bull; {stats.totalIndexedChunks.toLocaleString()} chunks</span>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-3">
					<div class="flex items-center justify-between text-xs font-medium text-muted-foreground">
						<span>Monthly Messages</span>
						<MessageSquare class="size-4 text-muted-foreground" />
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
						<div class="text-xs text-muted-foreground tabular-nums">
							{quotaPct}% of monthly quota used
						</div>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-3">
					<div class="flex items-center justify-between text-xs font-medium text-muted-foreground">
						<span>Instant Cache &amp; FAQ</span>
						<Zap class="size-4 text-muted-foreground" />
					</div>
					<div class="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
						{stats.cacheHitsThisMonth.toLocaleString()}
					</div>
					<div class="text-xs text-muted-foreground tabular-nums">
						{cacheRate}% cached &bull; {stats.totalFaqs} active curated FAQs
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-3">
					<div class="flex items-center justify-between text-xs font-medium text-muted-foreground">
						<span>Leads &amp; Gaps</span>
						<UserPlus class="size-4 text-muted-foreground" />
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

		<!-- Quick Setup Section -->
		<div class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="text-sm font-semibold tracking-tight text-foreground">Quick Setup</h2>
				<span class="text-xs text-muted-foreground tabular-nums">{stats.totalConversations} total conversations logged</span>
			</div>

			<div class="grid grid-cols-1 gap-4 {$currentUser?.role === 'SuperAdmin' ? 'md:grid-cols-3' : 'md:grid-cols-2'}">
				{#if $currentUser?.role === 'SuperAdmin'}
					<a href="/knowledge" class="group block">
						<Card class="h-full transition-colors hover:border-foreground/25">
							<CardHeader>
								<div class="flex items-center justify-between">
									<BookOpen class="size-4 text-muted-foreground" />
									<ArrowUpRight class="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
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
					<Card class="h-full transition-colors hover:border-foreground/25">
						<CardHeader>
							<div class="flex items-center justify-between">
								<Bot class="size-4 text-muted-foreground" />
								<ArrowUpRight class="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
							</div>
							<CardTitle class="pt-2">2. Test Sandbox &amp; Embed</CardTitle>
							<CardDescription>
								Customize widget branding, test responses in the live sandbox, and copy the embed tag.
							</CardDescription>
						</CardHeader>
					</Card>
				</a>

				<a href="/inbox" class="group block">
					<Card class="h-full transition-colors hover:border-foreground/25">
						<CardHeader>
							<div class="flex items-center justify-between">
								<AlertCircle class="size-4 text-muted-foreground" />
								<ArrowUpRight class="size-4 text-muted-foreground group-hover:text-foreground transition-colors" />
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
	{/if}
</div>
