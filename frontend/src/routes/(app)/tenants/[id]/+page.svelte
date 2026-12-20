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
		Check,
		Eye,
		EyeOff,
		SlidersHorizontal,
		KeyRound,
		Sparkles,
		Globe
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
	const initialTab = $page.url.searchParams.get('tab');

	let activeTab = $state(initialTab === 'ai' ? 'ai' : initialTab === 'bots' ? 'bots' : 'account');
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
	let showApiKey = $state(false);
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
		showApiKey = false;
		clearApiKey = false;
		customModel = false;
	}

	function setProvider(nextProv: 'Ollama' | 'OpenAiCompatible') {
		if (!aiForm || aiForm.chatProvider === nextProv) return;
		aiForm.chatProvider = nextProv;
		customModel = false;
		if (
			nextProv === 'OpenAiCompatible' &&
			OLLAMA_PRESETS.some((p) => p.value === aiForm!.chatModelName)
		) {
			aiForm.chatModelName = 'gemini-3.5-flash-lite';
			aiForm.providerBaseUrl = resolveCloudPresetBaseUrl(
				'gemini-3.5-flash-lite',
				aiForm.providerBaseUrl
			);
		} else if (
			nextProv === 'Ollama' &&
			CLOUD_PRESETS.some((p) => p.value === aiForm!.chatModelName)
		) {
			aiForm.chatModelName = 'gemma3:4b';
			if (
				CLOUD_PRESETS.some(
					(p) => p.baseUrl.toLowerCase() === (aiForm!.providerBaseUrl || '').trim().toLowerCase()
				)
			) {
				aiForm.providerBaseUrl = '';
			}
		}
	}

	function applyPlanPreset(tier: 'Starter' | 'Growth' | 'Enterprise') {
		editPlan = tier;
		if (tier === 'Starter') {
			editQuota = 1500;
			editMaxBots = 1;
			editMaxSources = 25;
		} else if (tier === 'Growth') {
			editQuota = 10000;
			editMaxBots = 3;
			editMaxSources = 100;
		} else {
			editQuota = 100000;
			editMaxBots = 10;
			editMaxSources = 500;
		}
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
			aiMsg = `Saved AI & capabilities for ${updated.name}.`;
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
	<!-- Breadcrumb & Workspace Header -->
	<div class="space-y-3">
		<a
			href="/tenants"
			class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
		>
			<ArrowLeft class="size-3.5" />
			<span>Back to Client Workspaces</span>
		</a>

		{#if detail}
			<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 apple-shadow">
				<div class="flex items-center gap-3.5 min-w-0">
					<div class="size-12 rounded-2xl bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-400 flex items-center justify-center shrink-0">
						<Building2 class="size-5.5" />
					</div>
					<div class="min-w-0 space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<h1 class="text-xl font-semibold tracking-tight text-foreground truncate">
								{detail.name}
							</h1>
							<Badge variant="outline" class="text-[11px]">{detail.planTier}</Badge>
							<Badge variant={detail.isActive ? 'success' : 'destructive'} class="text-[11px]">
								{detail.isActive ? 'Active' : 'Suspended'}
							</Badge>
						</div>
						<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
							<span class="font-mono">{detail.slug}</span>
							<span>&bull;</span>
							<span>Created {new Date(detail.createdAtUtc).toLocaleDateString()}</span>
							<span>&bull;</span>
							<button
								type="button"
								onclick={() => copyText('tid', detail!.id)}
								class="inline-flex items-center gap-1 font-mono text-[11px] hover:text-foreground cursor-pointer"
								title="Copy Tenant ID"
							>
								<span>ID: {detail.id.slice(0, 8)}...</span>
								{#if copiedField === 'tid'}
									<Check class="size-3 text-emerald" />
								{:else}
									<Copy class="size-3" />
								{/if}
							</button>
						</div>
					</div>
				</div>

				<div class="flex flex-wrap items-center gap-2 shrink-0">
					<Button href="/bots?tenantId={detail.id}" variant="outline" size="sm" class="h-9 text-xs">
						<Bot class="size-3.5 text-emerald" />
						<span>Bots &amp; Widget Design</span>
					</Button>
					<Button href="/knowledge?tenantId={detail.id}" variant="outline" size="sm" class="h-9 text-xs">
						<BookOpen class="size-3.5 text-violet-600 dark:text-violet-400" />
						<span>Knowledge &amp; FAQs</span>
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={togglingStatus}
						onclick={toggleStatus}
						class="h-9 text-xs {detail.isActive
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
						<span class="size-7 rounded-lg bg-brand/10 text-brand flex items-center justify-center">
							<MessageSquare class="size-3.5" />
						</span>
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
					<div class="text-[11px] text-muted-foreground tabular-nums">{quotaPct}% monthly quota used</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-2.5">
					<div class="flex items-center justify-between text-xs text-muted-foreground font-medium">
						<span>Chatbots</span>
						<span class="size-7 rounded-lg bg-emerald-500/12 text-emerald flex items-center justify-center">
							<Bot class="size-3.5" />
						</span>
					</div>
					<div class="text-2xl font-semibold tabular-nums text-foreground">
						{detail.bots.length} <span class="text-xs font-normal text-muted-foreground">/ {detail.maxBots} max</span>
					</div>
					<div class="text-xs text-muted-foreground truncate">
						{detail.bots[0] ? `${detail.bots[0].chatProvider} • ${detail.bots[0].chatModelName}` : 'No bots created'}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardContent class="pt-5 space-y-2.5">
					<div class="flex items-center justify-between text-xs text-muted-foreground font-medium">
						<span>Knowledge Base</span>
						<span class="size-7 rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center">
							<Database class="size-3.5" />
						</span>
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
						<span class="size-7 rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center">
							<Users class="size-3.5" />
						</span>
					</div>
					<div class="text-2xl font-semibold tabular-nums text-foreground">
						{detail.totalConversations.toLocaleString()}
					</div>
					<div class="text-xs text-muted-foreground tabular-nums">
						{detail.leadsCaptured.toLocaleString()} leads &bull; {detail.users.length} workspace users
					</div>
				</CardContent>
			</Card>
		</div>

		<!-- Main Workspace Management Tabs -->
		<Tabs bind:value={activeTab} class="gap-5">
			<TabsList class="grid w-full sm:w-auto sm:inline-grid grid-cols-3 h-auto p-1 gap-1">
				<TabsTrigger value="account" class="py-2 px-4 gap-2 text-xs">
					<Building2 class="size-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
					<span>Account &amp; Quotas</span>
				</TabsTrigger>
				<TabsTrigger value="ai" class="py-2 px-4 gap-2 text-xs">
					<Cpu class="size-3.5 text-indigo-600 dark:text-indigo-400" />
					<span>AI &amp; Capabilities</span>
				</TabsTrigger>
				<TabsTrigger value="bots" class="py-2 px-4 gap-2 text-xs">
					<Bot class="size-3.5 text-emerald" />
					<span>Bots ({detail.bots.length})</span>
				</TabsTrigger>
			</TabsList>

			<!-- Tab 1: Account Details & Workspace Users -->
			<TabsContent value="account">
				<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
					<Card class="lg:col-span-5">
						<CardHeader class="border-b border-border/60 pb-4">
							<CardTitle>Workspace &amp; Quota Limits</CardTitle>
							<CardDescription>Configure client name, plan allowance, and account status.</CardDescription>
						</CardHeader>
						<CardContent class="pt-5">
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

								<div class="flex flex-col gap-1.5">
									<Label for="td-name">Company Name</Label>
									<Input id="td-name" bind:value={editName} required />
								</div>

								<div class="flex flex-col gap-1.5">
									<div class="flex items-center justify-between gap-2">
										<Label for="td-plan">Plan Tier</Label>
										<div class="flex items-center gap-1">
											{#each ['Starter', 'Growth', 'Enterprise'] as tier}
												<button
													type="button"
													onclick={() => applyPlanPreset(tier as 'Starter' | 'Growth' | 'Enterprise')}
													class="px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer {editPlan === tier
														? 'border-brand bg-brand/10 text-brand'
														: 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
												>
													{tier}
												</button>
											{/each}
										</div>
									</div>
									<Select id="td-plan" bind:value={editPlan}>
										<option value="Starter">Starter</option>
										<option value="Growth">Growth</option>
										<option value="Enterprise">Enterprise</option>
									</Select>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="td-quota">Msg Quota / mo</Label>
										<Input id="td-quota" type="number" min={100} bind:value={editQuota} class="font-mono text-xs" />
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="td-bots">Max Bots</Label>
										<Input id="td-bots" type="number" min={1} bind:value={editMaxBots} class="font-mono text-xs" />
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="td-sources">Max Sources</Label>
										<Input id="td-sources" type="number" min={5} bind:value={editMaxSources} class="font-mono text-xs" />
									</div>
								</div>

								<div class="flex items-center justify-between gap-4 rounded-xl bg-muted/35 border border-border/60 px-3.5 py-2.5">
									<div class="space-y-0.5">
										<Label for="td-active" class="text-[13px] font-medium cursor-pointer">
											Workspace Active
										</Label>
										<p class="text-[11px] text-muted-foreground">
											Paused workspaces disable login and widgets.
										</p>
									</div>
									<Switch id="td-active" bind:checked={editActive} />
								</div>

								<div class="pt-2 flex justify-end border-t border-border/60">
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
						<CardHeader class="border-b border-border/60 pb-4">
							<CardTitle>Workspace Users ({detail.users.length})</CardTitle>
							<CardDescription>Client user accounts with access to this dashboard.</CardDescription>
						</CardHeader>
						<Table>
							<TableHeader>
								<TableRow class="hover:bg-transparent">
									<TableHead>User</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Joined</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{#each detail.users as u}
									<TableRow>
										<TableCell>
											<div class="font-medium text-foreground">{u.fullName}</div>
											<button
												type="button"
												onclick={() => copyText(`email_${u.id}`, u.email)}
												class="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-brand cursor-pointer"
												title="Copy email"
											>
												<span>{u.email}</span>
												{#if copiedField === `email_${u.id}`}
													<Check class="size-3 text-emerald" />
												{:else}
													<Copy class="size-3 opacity-60" />
												{/if}
											</button>
										</TableCell>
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
										<TableCell colspan={4} class="py-10 text-center text-xs text-muted-foreground">
											No users found for this workspace.
										</TableCell>
									</TableRow>
								{/each}
							</TableBody>
						</Table>
					</Card>
				</div>
			</TabsContent>

			<!-- Tab 2: AI & Capabilities -->
			<TabsContent value="ai" class="space-y-5">
				{#if !aiForm}
					<Card>
						<CardContent class="py-12 text-center space-y-3">
							<div class="size-10 mx-auto rounded-2xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
								<Bot class="size-5" />
							</div>
							<div class="text-sm font-semibold text-foreground">No chatbots in this workspace yet</div>
							<p class="text-xs text-muted-foreground">Create a chatbot first to assign AI models and credentials.</p>
							<Button href="/bots?tenantId={detail.id}" size="sm">Open Bots &amp; Sandbox</Button>
						</CardContent>
					</Card>
				{:else}
					<!-- Bot Selector Banner -->
					<Card class="bg-card/80">
						<CardContent class="py-3.5 px-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
							<div class="flex flex-wrap items-center gap-3 min-w-0">
								<div class="w-full sm:w-72">
									<Select
										value={selectedBotId}
										onchange={(e) => {
											const id = (e.currentTarget as HTMLSelectElement).value;
											const found = detail!.bots.find((b) => b.id === id);
											if (found) selectBot(found);
											aiMsg = '';
										}}
										aria-label="Select bot to configure"
									>
										{#each detail.bots as b}
											<option value={b.id}>{b.name} ({b.companyName})</option>
										{/each}
									</Select>
								</div>

								<button
									type="button"
									onclick={() => copyText('wkey', aiForm!.publicWidgetKey)}
									class="inline-flex items-center gap-1.5 rounded-lg bg-muted/60 border border-border/70 px-2.5 py-1.5 text-[11px] font-mono text-foreground hover:border-brand cursor-pointer"
									title="Copy Widget Key"
								>
									<span>{aiForm.publicWidgetKey}</span>
									{#if copiedField === 'wkey'}
										<Check class="size-3 text-emerald" />
									{:else}
										<Copy class="size-3 text-muted-foreground" />
									{/if}
								</button>

								<Badge variant={aiForm.isActive ? 'success' : 'destructive'}>
									{aiForm.isActive ? 'Bot Active' : 'Bot Paused'}
								</Badge>
							</div>

							<div class="flex items-center gap-2 shrink-0 text-xs">
								<Button href="/bots?tenantId={detail.id}" variant="ghost" size="sm" class="h-8 text-xs">
									Edit Widget &amp; Prompts &rarr;
								</Button>
							</div>
						</CardContent>
					</Card>

					{#if aiMsg}
						<div
							class="flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium {aiErr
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

					<form onsubmit={saveAi} class="space-y-5">
						<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
							<!-- Left: Provider, Model & Credentials -->
							<Card class="lg:col-span-7">
								<CardHeader class="border-b border-border/60 pb-4">
									<div class="flex items-center gap-2.5">
										<div class="size-8 rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
											<KeyRound class="size-4" />
										</div>
										<div>
											<CardTitle>AI Provider &amp; API Credentials</CardTitle>
											<CardDescription>Route requests to local Ollama or hosted Gemini / OpenAI / Groq.</CardDescription>
										</div>
									</div>
								</CardHeader>
								<CardContent class="pt-5 space-y-4">
									<!-- Provider Toggle Cards -->
									<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
										<button
											type="button"
											onclick={() => setProvider('Ollama')}
											class="rounded-xl border p-3 text-left transition-all cursor-pointer {aiForm.chatProvider === 'Ollama'
												? 'border-brand bg-brand/8 ring-2 ring-brand/20'
												: 'border-border bg-muted/20 hover:bg-accent/50'}"
										>
											<div class="text-xs font-semibold text-foreground">Ollama (Local / VPS)</div>
											<div class="text-[11px] text-muted-foreground mt-0.5">Private self-hosted models ($0 API cost)</div>
										</button>
										<button
											type="button"
											onclick={() => setProvider('OpenAiCompatible')}
											class="rounded-xl border p-3 text-left transition-all cursor-pointer {aiForm.chatProvider === 'OpenAiCompatible'
												? 'border-brand bg-brand/8 ring-2 ring-brand/20'
												: 'border-border bg-muted/20 hover:bg-accent/50'}"
										>
											<div class="text-xs font-semibold text-foreground">Cloud API (Gemini / OpenAI)</div>
											<div class="text-[11px] text-muted-foreground mt-0.5">Fast hosted models via API key</div>
										</button>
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
														aiForm.providerBaseUrl = resolveCloudPresetBaseUrl(
															val,
															aiForm.providerBaseUrl
														);
													} else if (
														(val === 'gemma3:4b' || val === 'qwen2.5:7b') &&
														aiForm.contextWindowTokens < 4096
													) {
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

									{#if selectedAiDropdown === '__custom__'}
										<div class="flex flex-col gap-1.5">
											<Label for="dai-model-custom">Custom Model Tag</Label>
											<Input
												id="dai-model-custom"
												bind:value={aiForm.chatModelName}
												placeholder="e.g. qwen2.5:14b or gemini-3.5-flash-lite"
												class="font-mono text-xs"
											/>
										</div>
									{/if}

									{#if aiForm.chatProvider === 'Ollama'}
										<div class="rounded-xl bg-muted/40 border border-border/70 px-3.5 py-2 text-[11px]">
											{#if ollamaHealthy === false}
												<span class="text-amber-600 dark:text-amber-400 font-medium">
													Local Ollama unreachable from this panel — verify server Ollama URL or Base URL override.
												</span>
											{:else if isModelInstalled(aiForm.chatModelName)}
												<span class="inline-flex items-center gap-1.5 text-emerald font-medium">
													<span class="size-1.5 rounded-full bg-emerald"></span>
													<span><code>{aiForm.chatModelName}</code> is installed and ready.</span>
												</span>
											{:else}
												<span class="text-amber-600 dark:text-amber-400 font-medium">
													Not pulled locally yet — run: <code class="font-mono bg-muted px-1.5 py-0.5 rounded">ollama pull {aiForm.chatModelName}</code>
												</span>
											{/if}
										</div>
									{/if}

									<div class="flex flex-col gap-1.5">
										<Label for="dai-url">Provider Base URL Override</Label>
										<Input
											id="dai-url"
											bind:value={aiForm.providerBaseUrl}
											placeholder={aiForm.chatProvider === 'OpenAiCompatible'
												? 'https://generativelanguage.googleapis.com/v1beta/openai'
												: 'Optional (leave blank for default server Ollama)'}
											class="font-mono text-xs"
										/>
									</div>

									<div class="flex flex-col gap-1.5">
										<div class="flex items-center justify-between gap-2">
											<Label for="dai-key">Provider API Key</Label>
											{#if aiForm.hasProviderApiKey}
												<label class="inline-flex items-center gap-1.5 text-[11px] leading-none text-muted-foreground cursor-pointer">
													<input type="checkbox" bind:checked={clearApiKey} />
													<span>Clear existing key</span>
												</label>
											{/if}
										</div>
										<div class="relative flex items-center">
											<Input
												id="dai-key"
												type={showApiKey ? 'text' : 'password'}
												bind:value={aiApiKey}
												disabled={clearApiKey}
												placeholder={aiForm.hasProviderApiKey
													? '•••••••••••••••• (saved — enter new key to replace)'
													: 'Paste Provider API Key'}
												class="pr-10 font-mono text-xs"
											/>
											<button
												type="button"
												onclick={() => (showApiKey = !showApiKey)}
												class="absolute right-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
												aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
											>
												{#if showApiKey}
													<EyeOff class="size-4" />
												{:else}
													<Eye class="size-4" />
												{/if}
											</button>
										</div>
										{#if aiForm.hasProviderApiKey}
											{#if clearApiKey}
												<p class="text-[11px] text-amber-600 dark:text-amber-400">
													Existing API key will be cleared when you save.
												</p>
											{:else}
												<p class="inline-flex items-center gap-1.5 text-[11px] text-emerald font-medium">
													<CheckCircle2 class="size-3.5 shrink-0" />
													<span>API key is saved on server (leave blank to keep unchanged).</span>
												</p>
											{/if}
										{/if}
									</div>
								</CardContent>
							</Card>

							<!-- Right: RAG Tuning & Capabilities -->
							<div class="lg:col-span-5 space-y-5">
								<Card>
									<CardHeader class="border-b border-border/60 pb-4">
										<div class="flex items-center gap-2.5">
											<div class="size-8 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
												<SlidersHorizontal class="size-4" />
											</div>
											<div>
												<CardTitle>RAG &amp; Generation Tuning</CardTitle>
												<CardDescription>Context length, retrieval count, and creativity.</CardDescription>
											</div>
										</div>
									</CardHeader>
									<CardContent class="pt-5 space-y-4">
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

										<div class="grid grid-cols-2 gap-3 items-start">
											<div class="flex flex-col gap-1.5">
												<Label for="dai-ctx">Context Window</Label>
												<Select
													id="dai-ctx"
													value={String(aiForm.contextWindowTokens)}
													onchange={(e) => {
														if (aiForm) aiForm.contextWindowTokens = Number((e.currentTarget as HTMLSelectElement).value);
													}}
												>
													<option value="2048">2048 (Light)</option>
													<option value="4096">4096 (Balanced)</option>
													<option value="8192">8192 (Large)</option>
												</Select>
											</div>
											<div class="flex flex-col gap-1.5">
												<Label for="dai-chunks">Max Chunks (1–10)</Label>
												<Input id="dai-chunks" type="number" min={1} max={10} bind:value={aiForm.maxRetrievedChunks} class="font-mono text-xs" />
											</div>
										</div>

										<div class="flex flex-col gap-1.5">
											<div class="flex items-center justify-between text-xs">
												<Label for="dai-temp">Temperature</Label>
												<span class="font-mono text-muted-foreground tabular-nums">
													{Number(aiForm.temperature).toFixed(1)} ({aiForm.temperature <= 0.3 ? 'Factual' : aiForm.temperature <= 0.6 ? 'Balanced' : 'Creative'})
												</span>
											</div>
											<input
												id="dai-temp"
												type="range"
												step="0.1"
												min={0}
												max={1}
												bind:value={aiForm.temperature}
												class="h-8 w-full accent-brand cursor-pointer"
											/>
										</div>
									</CardContent>
								</Card>

								<Card>
									<CardHeader class="border-b border-border/60 pb-4">
										<div class="flex items-center gap-2.5">
											<div class="size-8 rounded-xl bg-emerald-500/12 text-emerald flex items-center justify-center shrink-0">
												<Sparkles class="size-4" />
											</div>
											<div>
												<CardTitle>Bot Capabilities</CardTitle>
												<CardDescription>Caching, lead capture, and RTL formatting.</CardDescription>
											</div>
										</div>
									</CardHeader>
									<CardContent class="pt-4 space-y-3.5">
										<div class="flex items-center justify-between gap-4">
											<div class="space-y-0.5">
												<Label for="dai-cache" class="text-[13px] font-medium text-foreground cursor-pointer">
													Semantic Answer Cache
												</Label>
												<p class="text-[11px] text-muted-foreground">
													Serve repeat questions instantly without LLM cost.
												</p>
											</div>
											<Switch id="dai-cache" bind:checked={aiForm.enableSemanticCache} />
										</div>

										<Separator />

										<div class="flex items-center justify-between gap-4">
											<div class="space-y-0.5">
												<Label for="dai-lead" class="text-[13px] font-medium text-foreground cursor-pointer">
													Enable Lead Capture
												</Label>
												<p class="text-[11px] text-muted-foreground">
													Offer callback / contact form on low confidence.
												</p>
											</div>
											<Switch id="dai-lead" bind:checked={aiForm.enableLeadCapture} />
										</div>

										<Separator />

										<div class="flex items-center justify-between gap-4">
											<div class="space-y-0.5">
												<Label for="dai-rtl" class="text-[13px] font-medium text-foreground cursor-pointer">
													Arabic Auto-RTL
												</Label>
												<p class="text-[11px] text-muted-foreground">
													Auto-switch chat bubble direction for RTL scripts.
												</p>
											</div>
											<Switch id="dai-rtl" bind:checked={aiForm.supportRtlAuto} />
										</div>
									</CardContent>
								</Card>
							</div>
						</div>

						<div class="flex items-center justify-end gap-3 pt-1">
							<Button type="submit" disabled={savingAi}>
								{#if savingAi}
									<Loader2 class="size-4 animate-spin" />
									<span>Saving AI Settings...</span>
								{:else}
									<span>Save AI &amp; Capabilities</span>
								{/if}
							</Button>
						</div>
					</form>
				{/if}
			</TabsContent>

			<!-- Tab 3: Bots Overview -->
			<TabsContent value="bots">
				{#if detail.bots.length === 0}
					<Card>
						<CardContent class="py-12 text-center space-y-3">
							<div class="size-10 mx-auto rounded-2xl bg-emerald-500/12 text-emerald flex items-center justify-center">
								<Bot class="size-5" />
							</div>
							<div class="text-sm font-semibold text-foreground">No chatbots created yet</div>
							<p class="text-xs text-muted-foreground">Create a bot for {detail.name} from Bots &amp; Live Sandbox.</p>
							<Button href="/bots?tenantId={detail.id}" size="sm">Create Bot</Button>
						</CardContent>
					</Card>
				{:else}
					<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
						{#each detail.bots as b}
							<Card class="flex flex-col justify-between">
								<CardHeader class="pb-3">
									<div class="flex items-start justify-between gap-3">
										<div class="flex items-center gap-3 min-w-0">
											<div
												class="size-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs"
												style="background-color: {b.primaryColor || '#2563eb'}"
											>
												<Bot class="size-4.5" />
											</div>
											<div class="min-w-0">
												<CardTitle class="text-base truncate">{b.name}</CardTitle>
												<CardDescription class="truncate">{b.companyName}</CardDescription>
											</div>
										</div>
										<Badge variant={b.isActive ? 'success' : 'destructive'}>
											{b.isActive ? 'Active' : 'Paused'}
										</Badge>
									</div>
								</CardHeader>
								<CardContent class="space-y-3 pt-0">
									<div class="grid grid-cols-2 gap-2 text-xs">
										<div class="rounded-xl bg-muted/40 border border-border/60 p-2.5">
											<div class="text-[10px] text-muted-foreground uppercase tracking-wider">Model</div>
											<div class="font-mono font-medium text-foreground truncate mt-0.5">{b.chatModelName}</div>
										</div>
										<div class="rounded-xl bg-muted/40 border border-border/60 p-2.5">
											<div class="text-[10px] text-muted-foreground uppercase tracking-wider">Widget Key</div>
											<button
												type="button"
												onclick={() => copyText(`bkey_${b.id}`, b.publicWidgetKey)}
												class="inline-flex items-center gap-1 font-mono text-[11px] text-foreground hover:text-brand truncate max-w-full mt-0.5 cursor-pointer"
											>
												<span class="truncate">{b.publicWidgetKey}</span>
												{#if copiedField === `bkey_${b.id}`}
													<Check class="size-3 text-emerald shrink-0" />
												{:else}
													<Copy class="size-3 text-muted-foreground shrink-0" />
												{/if}
											</button>
										</div>
									</div>

									<div class="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
										<Globe class="size-3.5 shrink-0" />
										<span class="truncate font-mono">{b.allowedOrigins || 'localhost'}</span>
									</div>

									<div class="pt-2 border-t border-border/60 flex flex-wrap items-center gap-2">
										<Button
											type="button"
											variant="outline"
											size="sm"
											class="h-8 text-xs"
											onclick={() => {
												selectBot(b);
												activeTab = 'ai';
											}}
										>
											<Cpu class="size-3.5 text-indigo-600 dark:text-indigo-400" />
											<span>Configure AI</span>
										</Button>
										<Button href="/bots?tenantId={detail.id}" variant="outline" size="sm" class="h-8 text-xs">
											<Bot class="size-3.5 text-emerald" />
											<span>Widget &amp; Sandbox</span>
										</Button>
										<Button href="/knowledge?tenantId={detail.id}" variant="ghost" size="sm" class="h-8 text-xs">
											<BookOpen class="size-3.5 text-violet-600 dark:text-violet-400" />
											<span>Knowledge</span>
										</Button>
									</div>
								</CardContent>
							</Card>
						{/each}
					</div>
				{/if}
			</TabsContent>
		</Tabs>
	{/if}
</div>
