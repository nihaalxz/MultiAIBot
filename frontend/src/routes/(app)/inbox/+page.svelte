<script lang="ts">
	import { onMount } from 'svelte';
	import {
		apiFetch,
		type ConversationSummary,
		type ChatMessageDto,
		type UnansweredGap,
		type LeadDto
	} from '$lib/api';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Card } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '$lib/components/ui/table';
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '$lib/components/ui/tabs';
	import {
		MessageSquare,
		Send,
		Bot,
		UserCheck,
		AlertCircle,
		CheckCircle2,
		User
	} from 'lucide-svelte';

	let subtab = $state<'conversations' | 'gaps' | 'leads'>('conversations');
	let channelFilter = $state<'All' | 'Web' | 'WhatsApp' | 'Instagram'>('All');
	let conversations = $state<ConversationSummary[]>([]);
	let activeConv = $state<{ conversation: ConversationSummary; messages: ChatMessageDto[] } | null>(
		null
	);
	let replyText = $state('');
	let sendError = $state('');
	let gaps = $state<UnansweredGap[]>([]);
	let leads = $state<LeadDto[]>([]);

	let gapAnswers = $state<Record<string, string>>({});

	const filteredConversations = $derived(
		channelFilter === 'All'
			? conversations
			: conversations.filter((c) => (c.channel || 'Web') === channelFilter)
	);

	function channelLabel(ch?: string | null): string {
		if (ch === 'WhatsApp') return 'WhatsApp';
		if (ch === 'Instagram') return 'Instagram';
		return 'Web';
	}

	async function loadAll() {
		const [c, g, l] = await Promise.all([
			apiFetch<ConversationSummary[]>('/api/inbox/conversations'),
			apiFetch<UnansweredGap[]>('/api/inbox/gaps'),
			apiFetch<LeadDto[]>('/api/inbox/leads')
		]);
		conversations = c;
		gaps = g;
		leads = l;
		if (!activeConv && conversations.length > 0) {
			await openConversation(conversations[0].id);
		}
	}

	async function openConversation(id: string) {
		sendError = '';
		activeConv = await apiFetch(`/api/inbox/conversations/${id}`);
	}

	async function toggleTakeover() {
		if (!activeConv) return;
		const next = !activeConv.conversation.isHumanTakeover;
		await apiFetch(`/api/inbox/conversations/${activeConv.conversation.id}/toggle-takeover?enable=${next}`, {
			method: 'POST'
		});
		await openConversation(activeConv.conversation.id);
		await loadAll();
	}

	async function sendHumanReply(e: Event) {
		e.preventDefault();
		if (!activeConv || !replyText.trim()) return;
		sendError = '';
		const res = await apiFetch<ChatMessageDto>(`/api/inbox/conversations/${activeConv.conversation.id}/reply`, {
			method: 'POST',
			body: JSON.stringify({ content: replyText.trim() })
		});
		replyText = '';
		if (res.outboundDelivered === false && res.outboundError) {
			sendError = `Saved in Inbox, but external delivery failed: ${res.outboundError}`;
		}
		await openConversation(activeConv.conversation.id);
		if (res.outboundDelivered === false && res.outboundError) {
			sendError = `Saved in Inbox, but external delivery failed: ${res.outboundError}`;
		}
	}

	async function trainGap(gap: UnansweredGap) {
		const ans = (gapAnswers[gap.messageId] || '').trim();
		if (!ans) return;
		await apiFetch(`/api/inbox/gaps/${gap.messageId}/resolve-faq`, {
			method: 'POST',
			body: JSON.stringify({
				question: gap.visitorQuestion,
				answer: ans,
				category: 'Trained Gap'
			})
		});
		await loadAll();
	}

	onMount(loadAll);
</script>

<div class="max-w-7xl mx-auto space-y-6">
	<!-- Header & Tabs -->
	<div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">
				Conversations, Gaps &amp; Leads
			</h1>
			<p class="text-[13px] text-muted-foreground">
				Take over live visitor chats, promote unanswered questions into FAQs, and track captured leads.
			</p>
		</div>

		<Tabs bind:value={subtab}>
			<TabsList>
				<TabsTrigger value="conversations">
					<span>Chats</span>
					<Badge variant="secondary" class="px-1.5 py-0 text-[11px] tabular-nums">{conversations.length}</Badge>
				</TabsTrigger>
				<TabsTrigger value="gaps">
					<span>Gaps</span>
					<Badge variant={gaps.length > 0 ? 'destructive' : 'secondary'} class="px-1.5 py-0 text-[11px] tabular-nums">
						{gaps.length}
					</Badge>
				</TabsTrigger>
				<TabsTrigger value="leads">
					<span>Leads</span>
					<Badge variant="secondary" class="px-1.5 py-0 text-[11px] tabular-nums">{leads.length}</Badge>
				</TabsTrigger>
			</TabsList>
		</Tabs>
	</div>

	<Tabs bind:value={subtab}>
		<!-- Live Conversations Split Pane -->
		<TabsContent value="conversations">
			<Card class="overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[640px]">
				<!-- Thread List -->
				<div class="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border flex flex-col min-h-0">
					<div class="px-3 py-2.5 border-b border-border bg-muted/20 flex items-center gap-1.5 overflow-x-auto shrink-0">
						{#each (['All', 'Web', 'WhatsApp', 'Instagram'] as const) as ch}
							<button
								type="button"
								onclick={() => (channelFilter = ch)}
								class="px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer {channelFilter === ch
									? 'bg-foreground text-background'
									: 'text-muted-foreground hover:text-foreground hover:bg-muted'}"
							>
								{ch}
							</button>
						{/each}
					</div>
					<div class="flex-1 overflow-y-auto divide-y divide-border/70">
					{#each filteredConversations as c}
						{@const isSelected = activeConv?.conversation.id === c.id}
						<button
							type="button"
							onclick={() => openConversation(c.id)}
							class="w-full text-left px-4 py-3.5 transition-colors cursor-pointer space-y-1.5 {isSelected
								? 'bg-accent/80'
								: 'hover:bg-muted/40'}"
						>
							<div class="flex items-center justify-between gap-2">
								<div class="flex items-center gap-2 min-w-0">
									<div class="size-7 rounded-full bg-secondary border border-border flex items-center justify-center text-[11px] font-semibold text-foreground shrink-0">
										{(c.visitorName || c.visitorSessionId).slice(0, 2).toUpperCase()}
									</div>
									<span class="text-[13px] font-semibold text-foreground truncate">
										{c.visitorName || (c.externalUserId ? c.externalUserId : `Visitor ${c.visitorSessionId.slice(0, 6)}`)}
									</span>
								</div>
								<div class="flex items-center gap-1.5 shrink-0">
									{#if c.channel && c.channel !== 'Web'}
										<Badge variant="outline" class="text-[11px]">{channelLabel(c.channel)}</Badge>
									{/if}
									{#if c.isHumanTakeover}
										<Badge variant="success">Human Live</Badge>
									{:else if c.needsAttention}
										<Badge variant="destructive">Needs Review</Badge>
									{/if}
								</div>
							</div>
							<div class="text-xs text-muted-foreground truncate pl-9">
								{c.lastMessagePreview || 'No messages'}
							</div>
						</button>
					{:else}
						<div class="p-8 text-center text-xs text-muted-foreground">
							No conversations logged for this channel yet.
						</div>
					{/each}
					</div>
				</div>

				<!-- Thread Detail -->
				<div class="lg:col-span-8 flex flex-col min-h-0 bg-muted/15">
					{#if activeConv}
						<div class="px-5 py-3.5 border-b border-border bg-card flex flex-wrap items-center justify-between gap-3 shrink-0">
							<div class="flex items-center gap-3 min-w-0">
								<div class="size-9 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-semibold text-foreground shrink-0">
									<User class="size-4 text-muted-foreground" />
								</div>
								<div class="min-w-0">
									<div class="flex items-center gap-2">
										<span class="text-sm font-semibold text-foreground truncate">
											{activeConv.conversation.visitorName || activeConv.conversation.externalUserId || activeConv.conversation.visitorSessionId}
										</span>
										<Badge variant="outline" class="text-[11px]">
											{channelLabel(activeConv.conversation.channel)}
										</Badge>
									</div>
									<div class="text-xs text-muted-foreground truncate">
										{activeConv.conversation.externalUserId
											? `${activeConv.conversation.botName} • ID: ${activeConv.conversation.externalUserId}`
											: activeConv.conversation.sourcePageUrl || activeConv.conversation.botName}
									</div>
								</div>
							</div>

							<Button
								type="button"
								size="sm"
								variant={activeConv.conversation.isHumanTakeover ? 'default' : 'outline'}
								onclick={toggleTakeover}
								class={activeConv.conversation.isHumanTakeover
									? 'bg-emerald text-white hover:bg-emerald/90'
									: ''}
							>
								<UserCheck class="size-3.5" />
								<span>
									{activeConv.conversation.isHumanTakeover
										? 'Human Takeover ON (Resume AI)'
										: 'Take Over Chat as Human'}
								</span>
							</Button>
						</div>

						<div class="flex-1 overflow-y-auto p-5 space-y-3.5">
							{#each activeConv.messages as m}
								<div class="flex {m.role === 'Visitor' ? 'justify-start' : 'justify-end'}">
									<div
										class="max-w-[78%] px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap {m.role === 'Visitor'
											? 'bg-card border border-border text-foreground rounded-bl-md apple-shadow'
											: m.role === 'HumanAgent'
												? 'bg-emerald text-white rounded-br-md shadow-xs'
												: 'bg-primary text-primary-foreground rounded-br-md shadow-xs'}"
									>
										<div
											class="text-[11px] font-medium mb-1 flex items-center gap-1 {m.role === 'Visitor'
												? 'text-muted-foreground'
												: 'text-current/90'}"
										>
											{#if m.role === 'HumanAgent'}
												<UserCheck class="size-3" />
											{:else if m.role !== 'Visitor'}
												<Bot class="size-3" />
											{/if}
											<span>{m.role}</span>
										</div>
										{m.content}
									</div>
								</div>
							{/each}
						</div>

						{#if sendError}
							<div class="px-4 py-2 border-t border-destructive/30 bg-destructive/10 text-xs text-destructive shrink-0">
								{sendError}
							</div>
						{/if}

						<form onsubmit={sendHumanReply} class="p-3.5 border-t border-border bg-card flex items-center gap-2 shrink-0">
							<Input
								bind:value={replyText}
								placeholder={activeConv.conversation.channel && activeConv.conversation.channel !== 'Web'
									? `Reply via ${activeConv.conversation.channel} (enables Human Takeover)...`
									: 'Send human agent reply (automatically enables Human Takeover)...'}
								class="rounded-full bg-muted/40"
							/>
							<Button type="submit" disabled={!replyText.trim()} class="rounded-full px-4">
								<Send class="size-3.5" />
								<span>Send</span>
							</Button>
						</form>
					{:else}
						<div class="m-auto flex flex-col items-center gap-2 text-center p-6 text-muted-foreground">
							<MessageSquare class="size-7 text-muted-foreground" />
							<p class="text-xs">Select a conversation from the left to inspect messages or take over.</p>
						</div>
					{/if}
				</div>
			</Card>
		</TabsContent>

		<!-- Unanswered Gaps -->
		<TabsContent value="gaps" class="space-y-3">
			{#each gaps as g}
				<Card class="p-5 space-y-3">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="flex items-center gap-2">
							<AlertCircle class="size-4 text-rose-500 shrink-0" />
							<span class="text-sm font-semibold text-foreground">
								"{g.visitorQuestion}"
							</span>
						</div>
						<Badge variant={g.triggeredFallback ? 'destructive' : 'warning'}>
							{g.triggeredFallback ? 'Fallback Triggered' : 'Thumbs Down'}
						</Badge>
					</div>
					<p class="text-xs text-muted-foreground pl-6 leading-relaxed">
						<span class="font-medium text-foreground/80">Bot replied:</span> {g.assistantReply}
					</p>
					<div class="flex flex-col sm:flex-row gap-2 pl-6 pt-1">
						<Input
							bind:value={gapAnswers[g.messageId]}
							placeholder="Type official verified answer to teach the bot permanently..."
							class="flex-1"
						/>
						<Button
							type="button"
							onclick={() => trainGap(g)}
							class="shrink-0"
						>
							<CheckCircle2 class="size-3.5" />
							<span>Train as FAQ</span>
						</Button>
					</div>
				</Card>
			{:else}
				<Card class="p-10 text-center space-y-2">
					<CheckCircle2 class="size-8 text-emerald mx-auto" />
					<div class="text-sm font-semibold text-foreground">All caught up</div>
					<p class="text-xs text-muted-foreground">
						No unanswered gaps — your knowledge base is handling customer questions cleanly.
					</p>
				</Card>
			{/each}
		</TabsContent>

		<!-- Captured Leads -->
		<TabsContent value="leads">
			<Card class="overflow-hidden">
				<Table>
					<TableHeader>
						<TableRow class="hover:bg-transparent">
							<TableHead>Visitor</TableHead>
							<TableHead>Phone / Email</TableHead>
							<TableHead>Requirement</TableHead>
							<TableHead>Bot</TableHead>
							<TableHead>Date</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each leads as l}
							<TableRow>
								<TableCell class="font-semibold text-foreground">{l.name}</TableCell>
								<TableCell class="text-xs text-muted-foreground">
									{l.phone || ''} {l.email ? `• ${l.email}` : ''}
								</TableCell>
								<TableCell class="text-xs text-muted-foreground max-w-md">{l.requirement || '—'}</TableCell>
								<TableCell>
									<Badge variant="outline">{l.botName}</Badge>
								</TableCell>
								<TableCell class="text-xs text-muted-foreground tabular-nums">
									{new Date(l.createdAtUtc).toLocaleDateString()}
								</TableCell>
							</TableRow>
						{:else}
							<TableRow>
								<TableCell colspan={5} class="py-10 text-center text-xs text-muted-foreground">
									No leads captured yet.
								</TableCell>
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</Card>
		</TabsContent>
	</Tabs>
</div>
