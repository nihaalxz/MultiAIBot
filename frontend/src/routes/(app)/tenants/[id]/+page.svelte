<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { apiFetch, type BotConfig } from '$lib/api';
	import {
		OLLAMA_PRESETS,
		CLOUD_PRESETS,
		EMBEDDING_PRESETS,
		resolveCloudPresetBaseUrl
	} from '$lib/ai-models';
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
	import { Progress } from '$lib/components/ui/progress';
	import { Select } from '$lib/components/ui/select';
	import { Separator } from '$lib/components/ui/separator';
	import { Skeleton } from '$lib/components/ui/skeleton';
	import { Switch } from '$lib/components/ui/switch';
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
		ArrowLeft,
		Building2,
		Bot,
		BookOpen,
		Cpu,
		Database,
		MessageSquare,
		Users,
		CheckCircle2,
		AlertCircle,
		Loader2,
		Copy,
		Check
	} from 'lucide-svelte';

	interface TenantUserSummary {
		id: string;
		fullName: string;
		email: string;
		role: string;
		isActive: boolean;
		createdAtUtc: string;
	}

	interface TenantDetail {
		id: string;
		name: string;
		slug: string;
		planTier: string;
		monthlyMessageQuota: number;
		maxKnowledgeSources: number;
		maxBots: number;
		isActive: boolean;
		createdAtUtc: string;
		messagesThisMonth: number;
		totalConversations: number;
		totalKnowledgeSources: number;
		totalIndexedChunks: number;
		totalFaqs: number;
		leadsCaptured: number;
		users: TenantUserSummary[];
		bots: BotConfig[];
	}

	const tenantId = $derived($page.params.id);

	let activeTab = $state($page.url.searchParams.get('tab') === 'ai' ? 'ai' : 'account');
	let loading = $state(true);
	let errorMsg = $state('');
	let detail = $state<TenantDetail | null>(null);

	// Account settings form
	let editName = $state('');
	let editPlan = $state('Starter');
	let editQuota = $state(1500);
	let editMaxSources = $state(25);
	let editMaxBots = $state(3);
	let editActive = $state(true);
	let savingAccount = $state(false);
	let accountMsg = $state('');
	let accountErr = $state(false);

	// AI configuration form
	let selectedBotId = $state('');
	let aiForm = $state<BotConfig | null>(null);
	let aiApiKey = $state('');
	let clearApiKey = $state(false);
	let customModel = $state(false);
	let savingAi = $state(false);
	let aiMsg = $state('');
	let aiErr = $state(false);

	// Ollama installed check
	let ollamaHealthy = $state<boolean | null>(null);
	let installedOllamaModels = $state<string[]>([]);

	let copiedField = $state<string | null>(null);
	let togglingStatus = $state(false);

	const quotaPct = $derived(
		detail && detail.monthlyMessageQuota > 0
			? Math.min(100, Math.round((detail.messagesThisMonth / detail.monthlyMessageQuota) * 100))
			: 0
	);

	const aiModelOptions = $derived.by(() => {
		if (!aiForm) return [];
		if (aiForm.chatProvider === 'OpenAiCompatible') return CLOUD_PRESETS;

		const opts = [...OLLAMA_PRESETS];
		for (const m of installedOllamaModels) {
			const clean = m.endsWith(':latest') ? m.slice(0, -7) : m;
			if (clean.includes('embed') || opts.some((o) => o.value.toLowerCase() === clean.toLowerCase()))
				continue;
			opts.push({ value: clean, label: `${clean} (Installed)` });
		}
		return opts;
	});

	const selectedAiDropdown = $derived.by(() => {
		if (!aiForm) return '';
		if (customModel) return '__custom__';
		const match = aiModelOptions.find((o) => o.value === aiForm!.chatModelName);
		return match ? match.value : '__custom__';
	});

	function isModelInstalled(modelName: string): boolean {
		const norm = modelName.trim().toLowerCase();
		if (!norm) return false;
		return installedOllamaModels.some((m) => {
			const ml = m.toLowerCase();
			return ml === norm || ml === `${norm}:latest` || (!norm.includes(':') && ml.startsWith(`${norm}:`));
		});
	}

	function selectBot(b: BotConfig) {
		selectedBotId = b.id;
		aiForm = { ...b };
		aiApiKey = '';
		clearApiKey = false;
		customModel = false;
	}

	async function loadDetail() {
		loading = true;
		errorMsg = '';
		try {
			const [res, health] = await Promise.all([
				apiFetch<TenantDetail>(`/api/admin/tenants/${tenantId}`),
				apiFetch<{ ollamaHealthy: boolean; installedModels?: string[] }>('/api/bots/ai-health').catch(
					() => ({ ollamaHealthy: false, installedModels: [] })
				)
			]);
			detail = res;
			editName = res.name;
			editPlan = res.planTier;
			editQuota = res.monthlyMessageQuota;
			editMaxSources = res.maxKnowledgeSources;
			editMaxBots = res.maxBots;
			editActive = res.isActive;

			ollamaHealthy = health.ollamaHealthy;
			installedOllamaModels = health.installedModels || [];

			if (res.bots.length > 0) {
				const target = res.bots.find((b) => b.id === selectedBotId) || res.bots[0];
				selectBot(target);
			}
		} catch (err: any) {
			errorMsg = err?.message || 'Failed to load client workspace details.';
		} finally {
			loading = false;
		}
	}

	async function saveAccount(e: Event) {
		e.preventDefault();
		if (!detail) return;
		savingAccount = true;
		accountMsg = '';
		accountErr = false;
		try {
			await apiFetch(`/api/admin/tenants/${detail.id}`, {
				method: 'PUT',
				body: JSON.stringify({
					name: editName.trim(),
					planTier: editPlan,
					monthlyMessageQuota: Number(editQuota),
					maxKnowledgeSources: Number(editMaxSources),
					maxBots: Number(editMaxBots),
					isActive: editActive
				})
			});
			accountMsg = 'Client workspace settings saved.';
			await loadDetail();
		} catch (err: any) {
			accountErr = true;
			accountMsg = err?.message || 'Failed to update client settings.';
		} finally {
			savingAccount = false;
		}
	}

	async function saveAi(e: Event) {
		e.preventDefault();
		if (!detail || !aiForm) return;
		savingAi = true;
		aiMsg = '';
		aiErr = false;
		try {
			const updated = await apiFetch<BotConfig>(
				`/api/admin/tenants/${detail.id}/bots/${aiForm.id}/ai`,
				{
					method: 'PUT',
					body: JSON.stringify({
						chatProvider: aiForm.chatProvider,
						chatModelName: aiForm.chatModelName,
						embeddingModelName: aiForm.embeddingModelName,
						providerBaseUrl: aiForm.providerBaseUrl,
						providerApiKey: aiApiKey.trim() || null,
						contextWindowTokens: Number(aiForm.contextWindowTokens),
						maxRetrievedChunks: Number(aiForm.maxRetrievedChunks),
						temperature: Number(aiForm.temperature),
						clearProviderApiKey: clearApiKey,
						enableSemanticCache: aiForm.enableSemanticCache,
						enableLeadCapture: aiForm.enableLeadCapture,
						supportRtlAuto: aiForm.supportRtlAuto
					})
				}
			);
			detail = {
				...detail,
				bots: detail.bots.map((b) => (b.id === updated.id ? updated : b))
			};
			selectBot(updated);
			aiMsg = 'AI model & credentials saved for this bot.';
		} catch (err: any) {
			aiErr = true;
			aiMsg = err?.message || 'Failed to save AI configuration.';
		} finally {
			savingAi = false;
		}
	}

	function copyText(key: string, val: string) {
		navigator.clipboard.writeText(val);
		copiedField = key;
		setTimeout(() => {
			if (copiedField === key) copiedField = null;
		}, 2000);
	}

	async function toggleStatus() {
		if (!detail || togglingStatus) return;
		togglingStatus = true;
		accountMsg = '';
		accountErr = false;
		try {
			const res = await apiFetch<{ isActive: boolean }>(
				`/api/admin/tenants/${detail.id}/toggle-active`,
				{ method: 'PUT' }
			);
			detail = { ...detail, isActive: res.isActive };
			editActive = res.isActive;
			accountMsg = res.isActive ? 'Workspace activated.' : 'Workspace suspended.';
		} catch (err: any) {
			accountErr = true;
			accountMsg = err?.message || 'Failed to update workspace status.';
		} finally {
			togglingStatus = false;
		}
	}

	onMount(loadDetail);
</script>

<div class="max-w-6xl mx-auto space-y-6">
	<!-- Top Back Link & Title -->
	<div class="space-y-3">
		<a
			href="/tenants"
			class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
		>
			<ArrowLeft class="size-3.5" />
			<span>Back to Client Workspaces</span>
		</a>

		{#if detail}
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
				<div class="flex items-center gap-3.5 min-w-0">
					<div class="size-11 rounded-2xl bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-400 flex items-center justify-center shrink-0">
						<Building2 class="size-5" />
					</div>
					<div class="min-w-0">
						<h1 class="text-2xl font-semibold tracking-tight text-foreground truncate">
							{detail.name}
						</h1>
						<p class="text-xs text-muted-foreground font-mono truncate">
							{detail.slug} &bull; Created {new Date(detail.createdAtUtc).toLocaleDateString()}
						</p>
					</div>
				</div>

				<div class="flex flex-wrap items-center gap-2 shrink-0">
					<Badge variant="outline" class="px-3 py-1 text-xs">{detail.planTier} Plan</Badge>
					<Badge variant={detail.isActive ? 'success' : 'destructive'} class="px-3 py-1 text-xs">
						{detail.isActive ? 'Active' : 'Suspended'}
					</Badge>
					<Button
						type="button"
						variant={activeTab === 'ai' ? 'secondary' : 'outline'}
						size="sm"
						onclick={() => (activeTab = 'ai')}
						class="h-8 text-xs"
					>
						<Cpu class="size-3.5 text-indigo-600 dark:text-indigo-400" />
						<span>Configure AI</span>
					</Button>
					<Button
						href="/bots?tenantId={detail.id}"
						variant="outline"
						size="sm"
						class="h-8 text-xs"
					>
						<Bot class="size-3.5 text-emerald" />
						<span>Bots &amp; Embed</span>
					</Button>
					<Button
						href="/knowledge?tenantId={detail.id}"
						variant="outline"
						size="sm"
						class="h-8 text-xs"
					>
						<BookOpen class="size-3.5 text-violet-600 dark:text-violet-400" />
						<span>Setup Knowledge</span>
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={togglingStatus}
						onclick={toggleStatus}
						class="h-8 text-xs {detail.isActive
							? 'text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 hover:border-rose-500/30'
							: 'text-emerald hover:text-emerald hover:bg-emerald/10 hover:border-emerald/30'}"
					>
						{#if togglingStatus}
							<Loader2 class="size-3.5 animate-spin" />
						{/if}
						<span>{detail.isActive ? 'Suspend' : 'Activate'}</span>
					</Button>
				</div>
			</div>
		{/if}
	</div>

	{#if errorMsg}
		<div class="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-400">
			<AlertCircle class="size-4 shrink-0" />
			<span>{errorMsg}</span>
		</div>
	{:else if loading}
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			{#each Array(4) as _}
				<Skeleton class="h-28 rounded-2xl" />
			{/each}
		</div>
		<Skeleton class="h-96 rounded-2xl" />
	{:else if detail}
		<!-- KPI Summary Cards -->
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			<Card>
				<CardContent class="pt-5 space-y-2.5">
					<div class="flex items-center justify-between text-xs text-muted-foreground font-medium">
						<span>Monthly Messages</span>
						<MessageSquare class="size-4 text-brand" />
					</div>
					<div class="flex items-baseline gap-1.5">
						<span class="text-2xl font-semibold tabular-nums text-foreground">
							{detail.messagesThisMonth.toLocaleString()}
						</span>
						<span class="text-xs text-muted-foreground tabular-nums">
							/ {detail.monthlyMessageQuota.toLocaleString()}
						</span>
					</div>
					<Progress value={detail.messagesThisMonth} max={detail.monthlyMessageQuota} indicatorClass="bg-brand" />
					<div class="text-[11px] text-muted-foreground tabular-nums">{quotaPct}% quota used</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-2.5">
					<div class="flex items-center justify-between text-xs text-muted-foreground font-medium">
						<span>Configured Bots</span>
						<Bot class="size-4 text-emerald" />
					</div>
					<div class="text-2xl font-semibold tabular-nums text-foreground">
						{detail.bots.length} <span class="text-xs font-normal text-muted-foreground">/ {detail.maxBots} max</span>
					</div>
					<div class="text-xs text-muted-foreground truncate">
						{detail.bots[0] ? `${detail.bots[0].chatProvider} • ${detail.bots[0].chatModelName}` : 'No bots'}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-2.5">
					<div class="flex items-center justify-between text-xs text-muted-foreground font-medium">
						<span>Knowledge Base</span>
						<Database class="size-4 text-violet-600 dark:text-violet-400" />
					</div>
					<div class="text-2xl font-semibold tabular-nums text-foreground">
						{detail.totalKnowledgeSources} <span class="text-xs font-normal text-muted-foreground">/ {detail.maxKnowledgeSources} max</span>
					</div>
					<div class="text-xs text-muted-foreground tabular-nums">
						{detail.totalIndexedChunks.toLocaleString()} chunks &bull; {detail.totalFaqs} FAQs
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-2.5">
					<div class="flex items-center justify-between text-xs text-muted-foreground font-medium">
						<span>Conversations &amp; Leads</span>
						<Users class="size-4 text-amber-600 dark:text-amber-400" />
					</div>
					<div class="text-2xl font-semibold tabular-nums text-foreground">
						{detail.totalConversations.toLocaleString()}
					</div>
					<div class="text-xs text-muted-foreground tabular-nums">
						{detail.leadsCaptured.toLocaleString()} leads &bull; {detail.users.length} account users
					</div>
				</CardContent>
			</Card>
		</div>

		<!-- Tabs: Account Details & Configure AI -->
		<Tabs bind:value={activeTab} class="gap-5">
			<TabsList class="grid w-full sm:w-auto sm:inline-grid grid-cols-2 h-auto p-1 gap-1">
				<TabsTrigger value="account" class="py-2 px-4 gap-2 text-xs">
					<Building2 class="size-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
					<span>Account Details</span>
				</TabsTrigger>
				<TabsTrigger value="ai" class="py-2 px-4 gap-2 text-xs">
					<Cpu class="size-3.5 text-indigo-600 dark:text-indigo-400" />
					<span>Configure AI</span>
				</TabsTrigger>
			</TabsList>

			<!-- Tab 1: Account Details & Workspace Users -->
			<TabsContent value="account">
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
					<Card class="lg:col-span-5">
						<CardHeader>
							<CardTitle>Workspace &amp; Quota Settings</CardTitle>
							<CardDescription>Manage plan limits, company name, and workspace status.</CardDescription>
						</CardHeader>
						<CardContent>
							<form onsubmit={saveAccount} class="space-y-4">
								{#if accountMsg}
									<div
										class="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium {accountErr
											? 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'
											: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}"
									>
										{#if accountErr}
											<AlertCircle class="size-4 shrink-0" />
										{:else}
											<CheckCircle2 class="size-4 shrink-0" />
										{/if}
										<span>{accountMsg}</span>
									</div>
								{/if}

								<div class="space-y-1.5">
									<Label for="td-name">Company Name</Label>
									<Input id="td-name" bind:value={editName} required />
								</div>

								<div class="space-y-1.5">
									<Label for="td-plan">Plan Tier</Label>
									<Select id="td-plan" bind:value={editPlan}>
										<option value="Starter">Starter</option>
										<option value="Growth">Growth</option>
										<option value="Enterprise">Enterprise</option>
									</Select>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
									<div class="space-y-1.5">
										<Label for="td-quota">Monthly Msg Quota</Label>
										<Input id="td-quota" type="number" min={100} bind:value={editQuota} />
									</div>
									<div class="space-y-1.5">
										<Label for="td-bots">Max Bots</Label>
										<Input id="td-bots" type="number" min={1} bind:value={editMaxBots} />
									</div>
									<div class="space-y-1.5">
										<Label for="td-sources">Max Sources</Label>
										<Input id="td-sources" type="number" min={5} bind:value={editMaxSources} />
									</div>
								</div>

								<div class="flex items-center justify-between pt-1">
									<div class="space-y-0.5">
										<Label for="td-active" class="text-[13px] font-medium cursor-pointer">
											Workspace Active
										</Label>
										<p class="text-[11px] text-muted-foreground">
											Suspended workspaces pause login and chat widgets.
										</p>
									</div>
									<Switch id="td-active" bind:checked={editActive} />
								</div>

								<Separator />

								<div class="flex items-center justify-between gap-2 text-xs">
									<span class="text-muted-foreground">Tenant ID</span>
									<button
										type="button"
										onclick={() => copyText('tid', detail!.id)}
										class="inline-flex items-center gap-1.5 font-mono text-[11px] text-foreground hover:text-brand cursor-pointer"
									>
										<span class="truncate max-w-[190px]">{detail.id}</span>
										{#if copiedField === 'tid'}
											<Check class="size-3.5 text-emerald" />
										{:else}
											<Copy class="size-3.5 text-muted-foreground" />
										{/if}
									</button>
								</div>

								<div class="pt-2 flex justify-end">
									<Button type="submit" disabled={savingAccount}>
										{#if savingAccount}
											<Loader2 class="size-4 animate-spin" />
											<span>Saving...</span>
										{:else}
											<span>Save Workspace Settings</span>
										{/if}
									</Button>
								</div>
							</form>
						</CardContent>
					</Card>

					<Card class="lg:col-span-7 overflow-hidden">
						<CardHeader>
							<CardTitle>Workspace Users ({detail.users.length})</CardTitle>
							<CardDescription>Accounts with access to this client's dashboard.</CardDescription>
						</CardHeader>
						<Table>
							<TableHeader>
								<TableRow class="hover:bg-transparent">
									<TableHead>Name</TableHead>
									<TableHead>Email</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Joined</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{#each detail.users as u}
									<TableRow>
										<TableCell class="font-medium text-foreground">{u.fullName}</TableCell>
										<TableCell class="text-xs text-muted-foreground">{u.email}</TableCell>
										<TableCell>
											<Badge variant="outline">{u.role}</Badge>
										</TableCell>
										<TableCell>
											<Badge variant={u.isActive ? 'success' : 'destructive'}>
												{u.isActive ? 'Active' : 'Disabled'}
											</Badge>
										</TableCell>
										<TableCell class="text-xs text-muted-foreground tabular-nums">
											{new Date(u.createdAtUtc).toLocaleDateString()}
										</TableCell>
									</TableRow>
								{:else}
									<TableRow>
										<TableCell colspan={5} class="py-8 text-center text-xs text-muted-foreground">
											No users found for this workspace.
										</TableCell>
									</TableRow>
								{/each}
							</TableBody>
						</Table>
					</Card>
				</div>
			</TabsContent>

			<!-- Tab 2: Configure AI -->
			<TabsContent value="ai">
				<Card>
					<CardHeader>
						<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
							<div class="flex items-center gap-3">
								<div class="size-9 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
									<Cpu class="size-4" />
								</div>
								<div>
									<CardTitle>AI Model, Credentials &amp; Capabilities</CardTitle>
									<CardDescription>
										Assign the AI provider, chat model, embeddings, API keys, and capabilities for {detail.name}'s bots.
									</CardDescription>
								</div>
							</div>

							{#if detail.bots.length > 0}
								<div class="w-full sm:w-64">
									<Select
										value={selectedBotId}
										onchange={(e) => {
											const id = (e.currentTarget as HTMLSelectElement).value;
											const found = detail!.bots.find((b) => b.id === id);
											if (found) selectBot(found);
										}}
									>
										{#each detail.bots as b}
											<option value={b.id}>{b.name} ({b.companyName})</option>
										{/each}
									</Select>
								</div>
							{/if}
						</div>
					</CardHeader>

					<CardContent>
						{#if !aiForm}
							<div class="py-8 text-center text-xs text-muted-foreground">
								This client workspace has no chatbots yet.
							</div>
						{:else}
							<form onsubmit={saveAi} class="space-y-5">
								{#if aiMsg}
									<div
										class="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium {aiErr
											? 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'
											: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}"
									>
										{#if aiErr}
											<AlertCircle class="size-4 shrink-0" />
										{:else}
											<CheckCircle2 class="size-4 shrink-0" />
										{/if}
										<span>{aiMsg}</span>
									</div>
								{/if}

								<div class="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-muted/40 border border-border/70 text-xs">
									<div>
										<span class="text-muted-foreground">Widget Key:</span>
										<code class="ml-1.5 font-mono text-foreground">{aiForm.publicWidgetKey}</code>
									</div>
									<Badge variant={aiForm.isActive ? 'success' : 'destructive'}>
										{aiForm.isActive ? 'Bot Active' : 'Bot Paused'}
									</Badge>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="dai-prov">Provider</Label>
										<Select
											id="dai-prov"
											value={aiForm.chatProvider}
											onchange={(e) => {
												if (!aiForm) return;
												const nextProv = (e.currentTarget as HTMLSelectElement).value;
												aiForm.chatProvider = nextProv;
												customModel = false;
												if (nextProv === 'OpenAiCompatible' && OLLAMA_PRESETS.some((p) => p.value === aiForm!.chatModelName)) {
													aiForm.chatModelName = 'gemini-3.5-flash-lite';
													aiForm.providerBaseUrl = resolveCloudPresetBaseUrl('gemini-3.5-flash-lite', aiForm.providerBaseUrl);
												} else if (nextProv === 'Ollama' && CLOUD_PRESETS.some((p) => p.value === aiForm!.chatModelName)) {
													aiForm.chatModelName = 'gemma3:4b';
													if (CLOUD_PRESETS.some((p) => p.baseUrl.toLowerCase() === (aiForm!.providerBaseUrl || '').trim().toLowerCase())) {
														aiForm.providerBaseUrl = '';
													}
												}
											}}
										>
											<option value="Ollama">Ollama (Local / VPS)</option>
											<option value="OpenAiCompatible">OpenAI / Gemini / Groq</option>
										</Select>
									</div>

									<div class="flex flex-col gap-1.5">
										<Label for="dai-model">Chat Model</Label>
										<Select
											id="dai-model"
											value={selectedAiDropdown}
											onchange={(e) => {
												if (!aiForm) return;
												const val = (e.currentTarget as HTMLSelectElement).value;
												if (val === '__custom__') {
													customModel = true;
												} else {
													customModel = false;
													aiForm.chatModelName = val;
													if (aiForm.chatProvider === 'OpenAiCompatible') {
														aiForm.providerBaseUrl = resolveCloudPresetBaseUrl(val, aiForm.providerBaseUrl);
													} else if ((val === 'gemma3:4b' || val === 'qwen2.5:7b') && aiForm.contextWindowTokens < 4096) {
														aiForm.contextWindowTokens = 4096;
													}
												}
											}}
										>
											{#each aiModelOptions as opt}
												<option value={opt.value}>{opt.label}</option>
											{/each}
											<option value="__custom__">Custom model...</option>
										</Select>
									</div>

									<div class="flex flex-col gap-1.5">
										<Label for="dai-ctx">Context Window</Label>
										<Select
											id="dai-ctx"
											value={String(aiForm.contextWindowTokens)}
											onchange={(e) => {
												if (aiForm) aiForm.contextWindowTokens = Number((e.currentTarget as HTMLSelectElement).value);
											}}
										>
											<option value="2048">2048 (Fast / Light)</option>
											<option value="4096">4096 (Recommended 7B)</option>
											<option value="8192">8192 (Large Docs)</option>
										</Select>
									</div>
								</div>

								{#if selectedAiDropdown === '__custom__'}
									<div class="space-y-1.5">
										<Label for="dai-model-custom">Custom Model Tag</Label>
										<Input
											id="dai-model-custom"
											bind:value={aiForm.chatModelName}
											placeholder="e.g. qwen2.5:14b or gemini-3.5-pro"
											class="font-mono text-xs"
										/>
									</div>
								{/if}

								{#if aiForm.chatProvider === 'Ollama'}
									<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/40 border border-border/70 px-3.5 py-2 text-[11px]">
										{#if ollamaHealthy === false}
											<span class="text-amber-600 dark:text-amber-400 font-medium">
												Ollama is unreachable — check Ollama service or Provider Base URL.
											</span>
										{:else if isModelInstalled(aiForm.chatModelName)}
											<span class="inline-flex items-center gap-1.5 text-emerald font-medium">
												<span class="size-1.5 rounded-full bg-emerald"></span>
												<span><code>{aiForm.chatModelName}</code> is installed and ready in Ollama.</span>
											</span>
										{:else}
											<span class="text-amber-600 dark:text-amber-400 font-medium">
												Not pulled locally yet — run: <code class="font-mono bg-muted px-1.5 py-0.5 rounded">ollama pull {aiForm.chatModelName}</code>
											</span>
										{/if}
									</div>
								{/if}

								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="dai-embed">Embedding Model</Label>
										<Select id="dai-embed" bind:value={aiForm.embeddingModelName}>
											{#each EMBEDDING_PRESETS as emb}
												<option value={emb.value}>{emb.label}</option>
											{/each}
											{#if !EMBEDDING_PRESETS.some((e) => e.value === aiForm!.embeddingModelName)}
												<option value={aiForm.embeddingModelName}>{aiForm.embeddingModelName}</option>
											{/if}
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="dai-chunks">Max Retrieved Chunks</Label>
										<Input id="dai-chunks" type="number" min={1} max={10} bind:value={aiForm.maxRetrievedChunks} class="font-mono text-xs" />
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="dai-temp">Temperature (0.0 – 1.0)</Label>
										<Input id="dai-temp" type="number" step="0.1" min={0} max={1} bind:value={aiForm.temperature} class="font-mono text-xs" />
									</div>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<div class="min-h-4 flex items-center">
											<Label for="dai-url">Provider Base URL Override</Label>
										</div>
										<Input
											id="dai-url"
											bind:value={aiForm.providerBaseUrl}
											placeholder="Optional (e.g. https://generativelanguage.googleapis.com/v1beta/openai)"
											class="font-mono text-xs"
										/>
									</div>
									<div class="flex flex-col gap-1.5">
										<div class="min-h-4 flex items-center justify-between gap-2">
											<Label for="dai-key">Provider API Key</Label>
											{#if aiForm.hasProviderApiKey}
												<label class="inline-flex items-center gap-1.5 text-[11px] leading-none text-muted-foreground cursor-pointer">
													<input type="checkbox" bind:checked={clearApiKey} />
													<span>Clear existing key</span>
												</label>
											{/if}
										</div>
										<Input
											id="dai-key"
											type="password"
											bind:value={aiApiKey}
											disabled={clearApiKey}
											placeholder={aiForm.hasProviderApiKey
												? '•••••••••••••••• (saved — enter new key to replace)'
												: 'Paste Provider API Key'}
										/>
										{#if aiForm.hasProviderApiKey}
											{#if clearApiKey}
												<p class="text-[11px] text-amber-600 dark:text-amber-400">
													Existing API key will be cleared when you save.
												</p>
											{:else}
												<p class="inline-flex items-center gap-1.5 text-[11px] text-emerald font-medium">
													<CheckCircle2 class="size-3.5 shrink-0" />
													<span>API key is saved on server (hidden for security — leave blank to keep).</span>
												</p>
											{/if}
										{/if}
									</div>
								</div>

								<Separator />

								<div class="space-y-3">
									<div class="flex items-center justify-between gap-4">
										<div class="space-y-0.5">
											<Label for="dai-cache" class="text-[13px] font-medium text-foreground cursor-pointer">
												Semantic Answer Cache (KVM4 Fast Mode)
											</Label>
											<p class="text-[11px] text-muted-foreground">
												Serve similar repeat questions instantaneously without LLM inference.
											</p>
										</div>
										<Switch id="dai-cache" bind:checked={aiForm.enableSemanticCache} />
									</div>

									<div class="flex items-center justify-between gap-4">
										<div class="space-y-0.5">
											<Label for="dai-lead" class="text-[13px] font-medium text-foreground cursor-pointer">
												Enable Lead Capture
											</Label>
											<p class="text-[11px] text-muted-foreground">
												Prompt visitors for contact details when requesting follow-ups.
											</p>
										</div>
										<Switch id="dai-lead" bind:checked={aiForm.enableLeadCapture} />
									</div>

									<div class="flex items-center justify-between gap-4">
										<div class="space-y-0.5">
											<Label for="dai-rtl" class="text-[13px] font-medium text-foreground cursor-pointer">
												Arabic Auto-RTL
											</Label>
											<p class="text-[11px] text-muted-foreground">
												Automatically switch bubble layout direction for RTL messages.
											</p>
										</div>
										<Switch id="dai-rtl" bind:checked={aiForm.supportRtlAuto} />
									</div>
								</div>

								<div class="pt-3 flex justify-end border-t border-border/60">
									<Button type="submit" disabled={savingAi}>
										{#if savingAi}
											<Loader2 class="size-4 animate-spin" />
											<span>Saving AI Settings...</span>
										{:else}
											<span>Save AI Configuration</span>
										{/if}
									</Button>
								</div>
							</form>
						{/if}
					</CardContent>
				</Card>
			</TabsContent>
		</Tabs>
	{/if}
</div>
