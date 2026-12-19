<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { apiFetch, currentUser, type BotConfig, type KnowledgeSource, type FaqEntry } from '$lib/api';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Select } from '$lib/components/ui/select';
	import {
		Table,
		TableBody,
		TableCell,
		TableHead,
		TableHeader,
		TableRow
	} from '$lib/components/ui/table';
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '$lib/components/ui/tabs';
	import { Textarea } from '$lib/components/ui/textarea';
	import {
		Globe,
		Upload,
		FileText,
		RefreshCw,
		Trash2,
		HelpCircle,
		Info,
		Zap,
		AlertCircle
	} from 'lucide-svelte';

	interface TenantOption {
		id: string;
		name: string;
		slug: string;
		planTier: string;
	}

	let tenants = $state<TenantOption[]>([]);
	let selectedTenantId = $state('');
	let bots = $state<BotConfig[]>([]);
	let selectedBotId = $state('');
	let sources = $state<KnowledgeSource[]>([]);
	let faqs = $state<FaqEntry[]>([]);
	let tab = $state<'sources' | 'faqs'>('sources');
	let errorMsg = $state('');

	// Forms
	let siteName = $state('');
	let siteUrl = $state('');
	let maxPages = $state(25);
	let noteName = $state('');
	let noteContent = $state('');
	let uploadFiles = $state<FileList | null>(null);
	let uploadName = $state('');

	let faqQ = $state('');
	let faqA = $state('');
	let faqCat = $state('');
	let busy = $state(false);
	let statusMsg = $state('');

	async function loadTenantsAndBots() {
		if ($currentUser?.role !== 'SuperAdmin') {
			errorMsg = 'SuperAdmin access is required to configure Knowledge Bases & FAQs for client workspaces.';
			return;
		}
		try {
			errorMsg = '';
			tenants = await apiFetch<TenantOption[]>('/api/admin/tenants');
			const requestedTenant = $page.url.searchParams.get('tenantId');
			if (requestedTenant && tenants.some((t) => t.id === requestedTenant)) {
				selectedTenantId = requestedTenant;
			} else if (!selectedTenantId && tenants.length > 0) {
				const own = tenants.find((t) => t.id === $currentUser?.tenantId);
				selectedTenantId = own ? own.id : tenants[0].id;
			}
			await loadTenantBots();
		} catch (err: any) {
			errorMsg = err?.message || 'SuperAdmin access required';
		}
	}

	async function loadTenantBots() {
		if (!selectedTenantId) {
			bots = [];
			selectedBotId = '';
			sources = [];
			faqs = [];
			return;
		}
		bots = await apiFetch<BotConfig[]>(`/api/admin/tenants/${selectedTenantId}/bots`);
		selectedBotId = bots.length > 0 ? bots[0].id : '';
		sources = [];
		faqs = [];
		if (selectedBotId) {
			await refreshBotKnowledge();
		}
	}

	async function refreshBotKnowledge() {
		if (!selectedBotId) return;
		const [srcList, faqList] = await Promise.all([
			apiFetch<KnowledgeSource[]>(`/api/knowledge/bot/${selectedBotId}`),
			apiFetch<FaqEntry[]>(`/api/knowledge/faqs/${selectedBotId}`)
		]);
		sources = srcList;
		faqs = faqList;
	}

	async function addWebsite(e: Event) {
		e.preventDefault();
		if (!selectedBotId) return;
		busy = true;
		statusMsg = '';
		try {
			await apiFetch('/api/knowledge/website', {
				method: 'POST',
				body: JSON.stringify({
					botConfigId: selectedBotId,
					name: siteName || siteUrl,
					url: siteUrl,
					maxCrawlPages: Number(maxPages)
				})
			});
			siteName = '';
			siteUrl = '';
			statusMsg = 'Website crawl queued! Refresh in a few seconds to inspect indexed chunks.';
			await refreshBotKnowledge();
		} catch (err: any) {
			statusMsg = err?.message || 'Failed to add website';
		} finally {
			busy = false;
		}
	}

	async function addNotes(e: Event) {
		e.preventDefault();
		if (!selectedBotId) return;
		busy = true;
		try {
			await apiFetch('/api/knowledge/text', {
				method: 'POST',
				body: JSON.stringify({
					botConfigId: selectedBotId,
					name: noteName,
					content: noteContent
				})
			});
			noteName = '';
			noteContent = '';
			await refreshBotKnowledge();
		} finally {
			busy = false;
		}
	}

	async function handleUpload(e: Event) {
		e.preventDefault();
		if (!selectedBotId || !uploadFiles || uploadFiles.length === 0) return;
		busy = true;
		try {
			const fd = new FormData();
			fd.append('botConfigId', selectedBotId);
			if (uploadName.trim()) fd.append('name', uploadName.trim());
			fd.append('file', uploadFiles[0]);
			await apiFetch('/api/knowledge/upload', { method: 'POST', body: fd });
			uploadName = '';
			uploadFiles = null;
			await refreshBotKnowledge();
		} catch (err: any) {
			statusMsg = err?.message || 'Upload failed';
		} finally {
			busy = false;
		}
	}

	async function resyncSource(id: string) {
		await apiFetch(`/api/knowledge/${id}/resync`, { method: 'POST' });
		await refreshBotKnowledge();
	}

	async function deleteSource(id: string) {
		await apiFetch(`/api/knowledge/${id}`, { method: 'DELETE' });
		await refreshBotKnowledge();
	}

	async function clearBotCache() {
		if (!selectedBotId) return;
		const res = await apiFetch<{ cleared: number }>(`/api/knowledge/bot/${selectedBotId}/clear-cache`, {
			method: 'POST'
		});
		statusMsg = `Cleared ${res.cleared} cached answer(s) for this bot.`;
	}

	async function addFaq(e: Event) {
		e.preventDefault();
		if (!selectedBotId) return;
		busy = true;
		try {
			await apiFetch('/api/knowledge/faqs', {
				method: 'POST',
				body: JSON.stringify({
					botConfigId: selectedBotId,
					question: faqQ,
					answer: faqA,
					category: faqCat || null,
					isActive: true
				})
			});
			faqQ = '';
			faqA = '';
			faqCat = '';
			await refreshBotKnowledge();
		} finally {
			busy = false;
		}
	}

	async function deleteFaq(id: string) {
		await apiFetch(`/api/knowledge/faqs/${id}`, { method: 'DELETE' });
		await refreshBotKnowledge();
	}

	onMount(loadTenantsAndBots);
</script>

<div class="max-w-7xl mx-auto space-y-6">
	<!-- Header & Controls -->
	<div class="space-y-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Knowledge Base &amp; FAQs</h1>
			<p class="text-[13px] text-muted-foreground">
				Train client bots from website URLs, documents, company notes, and exact FAQs.
			</p>
		</div>

		{#if !errorMsg}
			<div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
				<div class="flex flex-col sm:flex-row sm:items-center gap-3">
					<div class="w-full sm:w-56">
						<Select bind:value={selectedTenantId} onchange={loadTenantBots} aria-label="Select client workspace">
							{#each tenants as t}
								<option value={t.id}>{t.name} ({t.planTier})</option>
							{/each}
						</Select>
					</div>

					<div class="w-full sm:w-72">
						<Select bind:value={selectedBotId} onchange={refreshBotKnowledge} disabled={bots.length === 0} aria-label="Select bot">
							{#if bots.length === 0}
								<option value="">No bots in workspace</option>
							{:else}
								{#each bots as b}
									<option value={b.id}>{b.name} ({b.companyName})</option>
								{/each}
							{/if}
						</Select>
					</div>
				</div>

				<Tabs bind:value={tab} class="shrink-0">
					<TabsList>
						<TabsTrigger value="sources">
							<span>Sources</span>
							<Badge variant="secondary" class="px-1.5 py-0 text-[10px]">{sources.length}</Badge>
						</TabsTrigger>
						<TabsTrigger value="faqs">
							<span>Instant FAQs</span>
							<Badge variant="secondary" class="px-1.5 py-0 text-[10px]">{faqs.length}</Badge>
						</TabsTrigger>
					</TabsList>
				</Tabs>
			</div>
		{/if}
	</div>

	{#if errorMsg}
		<div class="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-400">
			<AlertCircle class="size-4 shrink-0" />
			<span>{errorMsg}</span>
		</div>
	{:else if bots.length === 0 && tenants.length > 0}
		<div class="flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-700 dark:text-amber-400">
			<AlertCircle class="size-4 shrink-0" />
			<span>This client workspace has no bots yet. Create a bot for the client before indexing knowledge sources or FAQs.</span>
		</div>
	{:else}

	{#if statusMsg}
		<div class="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand/10 px-4 py-3 text-xs font-medium text-brand">
			<Info class="size-4 shrink-0" />
			<span>{statusMsg}</span>
		</div>
	{/if}

	<Tabs bind:value={tab}>
		<TabsContent value="sources" class="space-y-6">
			<!-- Ingestion Cards -->
			<div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
				<!-- Crawl Website -->
				<Card class="flex flex-col">
					<CardHeader>
						<div class="flex items-center gap-2">
							<div class="size-8 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
								<Globe class="size-4" />
							</div>
							<div>
								<CardTitle>Crawl Website</CardTitle>
								<CardDescription>Auto-discover &amp; index pages</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent class="flex-1 flex flex-col">
						<form onsubmit={addWebsite} class="flex-1 flex flex-col gap-3">
							<Input bind:value={siteName} placeholder="Label (e.g. Main Website)" />
							<Input bind:value={siteUrl} required placeholder="https://texastravelsbh.com" />
							<div class="flex items-center justify-between gap-2">
								<Label for="max-pages" class="text-muted-foreground">Max pages</Label>
								<Input id="max-pages" type="number" min={1} max={100} bind:value={maxPages} class="w-24 font-mono" />
							</div>
							<Button type="submit" disabled={busy} variant="brand" class="w-full mt-auto">
								Crawl &amp; Index
							</Button>
						</form>
					</CardContent>
				</Card>

				<!-- Upload Document -->
				<Card class="flex flex-col">
					<CardHeader>
						<div class="flex items-center gap-2">
							<div class="size-8 rounded-xl bg-emerald-500/10 text-emerald flex items-center justify-center shrink-0">
								<Upload class="size-4" />
							</div>
							<div>
								<CardTitle>Upload Document</CardTitle>
								<CardDescription>PDF, TXT, Markdown, CSV, JSON</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent class="flex-1 flex flex-col">
						<form onsubmit={handleUpload} class="flex-1 flex flex-col gap-3">
							<Input bind:value={uploadName} placeholder="Document title (optional)" />
							<div class="rounded-xl border border-dashed border-input bg-muted/30 p-3 flex-1 flex items-center">
								<input
									type="file"
									accept=".pdf,.txt,.md,.csv,.json"
									bind:files={uploadFiles}
									required
									class="w-full text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-secondary file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground cursor-pointer"
								/>
							</div>
							<Button type="submit" disabled={busy} class="w-full mt-auto bg-emerald text-white hover:bg-emerald/90">
								Upload &amp; Embed
							</Button>
						</form>
					</CardContent>
				</Card>

				<!-- Paste Policy / Notes -->
				<Card class="flex flex-col">
					<CardHeader>
						<div class="flex items-center gap-2">
							<div class="size-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
								<FileText class="size-4" />
							</div>
							<div>
								<CardTitle>Company Rules &amp; Prices</CardTitle>
								<CardDescription>Paste internal policies or rate cards</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent class="flex-1 flex flex-col">
						<form onsubmit={addNotes} class="flex-1 flex flex-col gap-3">
							<Input bind:value={noteName} required placeholder="Title (e.g. Visa Fee Sheet)" />
							<Textarea bind:value={noteContent} required rows={3} placeholder="Paste pricing, hours, requirements..." class="flex-1" />
							<Button type="submit" disabled={busy} class="w-full mt-auto">
								Save &amp; Index
							</Button>
						</form>
					</CardContent>
				</Card>
			</div>

			<!-- Sources Table -->
			<Card class="overflow-hidden">
				<div class="px-6 py-4 border-b border-border flex items-center justify-between">
					<div>
						<h2 class="text-sm font-semibold text-foreground">Indexed Knowledge Sources</h2>
						<p class="text-xs text-muted-foreground">Live sync status and vector chunk counts</p>
					</div>
					<div class="flex items-center gap-2">
						<Button type="button" variant="outline" size="sm" onclick={clearBotCache}>
							<span>Clear Cache</span>
						</Button>
						<Button type="button" variant="outline" size="sm" onclick={refreshBotKnowledge}>
							<RefreshCw class="size-3.5" />
							<span>Refresh</span>
						</Button>
					</div>
				</div>
				<Table>
					<TableHeader>
						<TableRow class="hover:bg-transparent">
							<TableHead>Source</TableHead>
							<TableHead>Type</TableHead>
							<TableHead>Status</TableHead>
							<TableHead>Pages / Chunks</TableHead>
							<TableHead class="text-right">Actions</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{#each sources as s}
							<TableRow>
								<TableCell>
									<div class="font-medium text-foreground">{s.name}</div>
									{#if s.sourceUrl}
										<div class="text-[11px] text-muted-foreground truncate max-w-md">{s.sourceUrl}</div>
									{/if}
									{#if s.errorMessage}
										<div class="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">{s.errorMessage}</div>
									{/if}
								</TableCell>
								<TableCell>
									<Badge variant="outline">{s.sourceType}</Badge>
								</TableCell>
								<TableCell>
									<Badge
										variant={s.status === 'Ready'
											? 'success'
											: s.status === 'Failed'
												? 'destructive'
												: 'warning'}
									>
										{s.status}
									</Badge>
								</TableCell>
								<TableCell class="font-mono text-xs tabular-nums text-muted-foreground">
									{s.pagesIndexed}p / {s.chunksCount}c
								</TableCell>
								<TableCell class="text-right">
									<div class="inline-flex items-center justify-end gap-1">
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onclick={() => resyncSource(s.id)}
											class="h-8 text-xs text-brand hover:text-brand"
										>
											Re-sync
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											onclick={() => deleteSource(s.id)}
											class="text-rose-600 hover:text-rose-700 hover:bg-rose-500/10"
											aria-label="Delete source"
										>
											<Trash2 class="size-3.5" />
										</Button>
									</div>
								</TableCell>
							</TableRow>
						{:else}
							<TableRow>
								<TableCell colspan={5} class="py-10 text-center text-xs text-muted-foreground">
									No knowledge sources indexed yet. Crawl a website, upload a document, or paste notes above.
								</TableCell>
							</TableRow>
						{/each}
					</TableBody>
				</Table>
			</Card>
		</TabsContent>

		<TabsContent value="faqs">
			<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
				<Card class="lg:col-span-5">
					<CardHeader>
						<div class="flex items-center gap-2">
							<div class="size-8 rounded-xl bg-emerald-500/10 text-emerald flex items-center justify-center">
								<HelpCircle class="size-4" />
							</div>
							<div>
								<CardTitle>Add Verified Exact FAQ</CardTitle>
								<CardDescription>Zero-latency priority override</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent>
						<form onsubmit={addFaq} class="space-y-3">
							<div class="space-y-1.5">
								<Label for="faq-cat">Category</Label>
								<Input id="faq-cat" bind:value={faqCat} placeholder="e.g. Visas, Billing" />
							</div>
							<div class="space-y-1.5">
								<Label for="faq-q">Customer Question</Label>
								<Input id="faq-q" bind:value={faqQ} required placeholder="Customer question..." />
							</div>
							<div class="space-y-1.5">
								<Label for="faq-a">Exact Verified Answer</Label>
								<Textarea id="faq-a" bind:value={faqA} required rows={4} placeholder="Exact verified answer..." />
							</div>
							<Button type="submit" disabled={busy} class="w-full bg-emerald text-white hover:bg-emerald/90">
								Save Exact FAQ
							</Button>
						</form>
					</CardContent>
				</Card>

				<Card class="lg:col-span-7 overflow-hidden">
					<div class="px-6 py-4 border-b border-border flex items-center justify-between">
						<div>
							<h2 class="text-sm font-semibold text-foreground">Curated Instant FAQs</h2>
							<p class="text-xs text-muted-foreground">Served immediately without LLM overhead</p>
						</div>
						<Badge variant="outline" class="gap-1">
							<Zap class="size-3 text-emerald" />
							<span>{faqs.length} active</span>
						</Badge>
					</div>
					<div class="divide-y divide-border">
						{#each faqs as f}
							<div class="p-5 space-y-2 hover:bg-muted/30 transition-colors">
								<div class="flex items-start justify-between gap-3">
									<div class="text-[13px] font-semibold text-foreground">{f.question}</div>
									<Button
										type="button"
										variant="ghost"
										size="icon-sm"
										onclick={() => deleteFaq(f.id)}
										class="shrink-0 text-rose-600 hover:text-rose-700 hover:bg-rose-500/10"
										aria-label="Delete FAQ"
									>
										<Trash2 class="size-3.5" />
									</Button>
								</div>
								<p class="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">{f.answer}</p>
								<div class="flex items-center gap-2 pt-1">
									<Badge variant="secondary" class="text-[10px] tabular-nums">
										{f.hitCount} hits
									</Badge>
									{#if f.category}
										<Badge variant="outline" class="text-[10px]">{f.category}</Badge>
									{/if}
								</div>
							</div>
						{:else}
							<div class="p-8 text-center text-xs text-muted-foreground">
								No curated FAQs yet. Add your most common pricing, office hours, and policy questions for instant zero-CPU replies.
							</div>
						{/each}
					</div>
				</Card>
			</div>
		</TabsContent>
	</Tabs>
	{/if}
</div>
