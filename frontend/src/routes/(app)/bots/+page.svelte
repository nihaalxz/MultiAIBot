<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { API_BASE, apiFetch, currentUser, type BotConfig } from '$lib/api';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import {
		Card,
		CardContent,
		CardDescription,
		CardHeader,
		CardTitle
	} from '$lib/components/ui/card';
	import {
		Dialog,
		DialogContent,
		DialogDescription,
		DialogFooter,
		DialogHeader,
		DialogTitle
	} from '$lib/components/ui/dialog';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Select } from '$lib/components/ui/select';
	import { Switch } from '$lib/components/ui/switch';
	import { Tabs, TabsContent, TabsList, TabsTrigger } from '$lib/components/ui/tabs';
	import { Textarea } from '$lib/components/ui/textarea';
	import {
		Bot,
		Building2,
		Copy,
		Check,
		Cpu,
		Plus,
		Send,
		RotateCcw,
		Code2,
		Palette,
		Sparkles,
		Loader2,
		CheckCircle2,
		AlertCircle
	} from 'lucide-svelte';

	interface TenantOption {
		id: string;
		name: string;
		planTier: string;
		maxBots: number;
	}

	const isSuperAdmin = $derived($currentUser?.role === 'SuperAdmin');
	let tenants = $state<TenantOption[]>([]);
	let selectedTenantId = $state('');
	let bots = $state<BotConfig[]>([]);
	let selectedId = $state('');
	let form = $state<BotConfig | null>(null);
	let startersText = $state('');
	let configTab = $state('appearance');
	let saving = $state(false);
	let copied = $state(false);
	let copiedKey = $state(false);
	let msg = $state('');
	let msgError = $state(false);

	// Create Modal
	let showCreate = $state(false);
	let creating = $state(false);
	let createErr = $state('');
	let newName = $state('');
	let newCompany = $state('');
	let newWebsite = $state('');

	const selectedTenant = $derived(tenants.find((t) => t.id === selectedTenantId) || null);
	const maxBots = $derived(selectedTenant?.maxBots ?? $currentUser?.maxBots ?? 3);
	const botLimitReached = $derived(bots.length >= maxBots);

	// Live Sandbox Tester
	let sandboxMsgs = $state<{ role: 'visitor' | 'assistant'; content: string }[]>([]);
	let sandboxInput = $state('');
	let sandboxBusy = $state(false);
	let sandboxSession = $state(`sb_${Date.now()}`);

	async function initPage() {
		if (isSuperAdmin) {
			tenants = await apiFetch<TenantOption[]>('/api/admin/tenants').catch(() => []);
			const requested = $page.url.searchParams.get('tenantId');
			if (requested && tenants.some((t) => t.id === requested)) {
				selectedTenantId = requested;
			} else if (!selectedTenantId && tenants.length > 0) {
				const own = tenants.find((t) => t.id === $currentUser?.tenantId);
				selectedTenantId = own ? own.id : tenants[0].id;
			}
		}
		await loadBots();
	}

	async function loadBots() {
		const query = isSuperAdmin && selectedTenantId ? `?tenantId=${encodeURIComponent(selectedTenantId)}` : '';
		bots = await apiFetch<BotConfig[]>(`/api/bots${query}`);
		if (bots.length > 0) {
			const target = bots.find((b) => b.id === selectedId) || bots[0];
			selectBot(target);
		} else {
			selectedId = '';
			form = null;
			startersText = '';
			sandboxMsgs = [];
		}
	}

	function selectBot(b: BotConfig) {
		selectedId = b.id;
		form = { ...b };
		startersText = b.starterQuestions.join('\n');
		sandboxMsgs = [{ role: 'assistant', content: b.welcomeMessage }];
	}

	async function handleSave(e: Event) {
		e.preventDefault();
		if (!form) return;
		saving = true;
		msg = '';
		msgError = false;
		try {
			const updated = await apiFetch<BotConfig>(`/api/bots/${form.id}`, {
				method: 'PUT',
				body: JSON.stringify({
					name: form.name,
					companyName: form.companyName,
					welcomeMessage: form.welcomeMessage,
					fallbackMessage: form.fallbackMessage,
					systemPersona: form.systemPersona,
					primaryColor: form.primaryColor,
					widgetPosition: form.widgetPosition,
					supportRtlAuto: form.supportRtlAuto,
					logoUrl: form.logoUrl,
					whatsAppNumber: form.whatsAppNumber,
					supportEmail: form.supportEmail,
					allowedOrigins: form.allowedOrigins,
					starterQuestions: startersText
						.split('\n')
						.map((s) => s.trim())
						.filter(Boolean),
					chatProvider: form.chatProvider,
					chatModelName: form.chatModelName,
					embeddingModelName: form.embeddingModelName,
					providerBaseUrl: form.providerBaseUrl,
					providerApiKey: null,
					contextWindowTokens: Number(form.contextWindowTokens),
					maxRetrievedChunks: Number(form.maxRetrievedChunks),
					temperature: Number(form.temperature),
					enableSemanticCache: form.enableSemanticCache,
					semanticCacheThreshold: Number(form.semanticCacheThreshold),
					enableLeadCapture: form.enableLeadCapture,
					isActive: form.isActive
				})
			});
			msg = 'Bot configuration saved successfully.';
			await loadBots();
			selectBot(updated);
		} catch (err: any) {
			msgError = true;
			msg = err?.message || 'Save failed';
		} finally {
			saving = false;
		}
	}

	async function handleCreateBot(e: Event) {
		e.preventDefault();
		creating = true;
		createErr = '';
		try {
			const created = await apiFetch<BotConfig>('/api/bots', {
				method: 'POST',
				body: JSON.stringify({
					name: newName,
					companyName: newCompany,
					websiteUrl: newWebsite || null,
					tenantId: isSuperAdmin && selectedTenantId ? selectedTenantId : null
				})
			});
			showCreate = false;
			newName = '';
			newCompany = '';
			newWebsite = '';
			await loadBots();
			selectBot(created);
		} catch (err: any) {
			createErr = err?.message || 'Failed to create bot';
		} finally {
			creating = false;
		}
	}

	async function sendSandboxMessage(textToSend: string) {
		if (!form || !textToSend.trim() || sandboxBusy) return;
		const text = textToSend.trim();
		sandboxInput = '';
		sandboxBusy = true;
		sandboxMsgs = [
			...sandboxMsgs,
			{ role: 'visitor', content: text },
			{ role: 'assistant', content: '' }
		];

		try {
			const token = localStorage.getItem('texas_ai_saas_token') || '';
			const resp = await fetch(`${API_BASE}/api/bots/sandbox-chat`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					...(token ? { Authorization: `Bearer ${token}` } : {})
				},
				body: JSON.stringify({
					botConfigId: form.id,
					message: text,
					visitorSessionId: sandboxSession
				})
			});

			const reader = resp.body?.getReader();
			if (!reader) return;
			const decoder = new TextDecoder();
			let buf = '';
			while (true) {
				const { value, done } = await reader.read();
				if (done) break;
				buf += decoder.decode(value, { stream: true });
				const parts = buf.split('\n\n');
				buf = parts.pop() || '';
				for (const part of parts) {
					const line = part.trim();
					if (!line.startsWith('data:')) continue;
					try {
						const evt = JSON.parse(line.slice(5).trim());
						if (evt.eventType === 'token' && evt.token) {
							const last = sandboxMsgs[sandboxMsgs.length - 1];
							last.content += evt.token;
							sandboxMsgs = [...sandboxMsgs];
						}
					} catch {
						// ignore
					}
				}
			}
		} finally {
			sandboxBusy = false;
		}
	}

	async function sendSandbox(e: Event) {
		e.preventDefault();
		await sendSandboxMessage(sandboxInput);
	}

	const embedSnippet = $derived(
		form
			? `<script src="${API_BASE}/widget.js" data-key="${form.publicWidgetKey}" data-api="${API_BASE}" async><\/script>`
			: ''
	);

	const previewStarters = $derived(
		startersText
			.split('\n')
			.map((s) => s.trim())
			.filter(Boolean)
			.slice(0, 4)
	);

	function copyEmbed() {
		if (!embedSnippet) return;
		navigator.clipboard.writeText(embedSnippet);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	function copyKey() {
		if (!form?.publicWidgetKey) return;
		navigator.clipboard.writeText(form.publicWidgetKey);
		copiedKey = true;
		setTimeout(() => (copiedKey = false), 2000);
	}

	onMount(initPage);
</script>

<div class="max-w-7xl mx-auto space-y-6">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Bots &amp; Live Sandbox</h1>
			<p class="text-[13px] text-muted-foreground">
				Configure widget appearance, persona prompts, and website embed settings, then test live.
			</p>
		</div>

		<div class="flex items-center gap-2.5 shrink-0">
			<Badge variant={botLimitReached ? 'warning' : 'outline'} class="tabular-nums h-9 px-3 rounded-xl text-xs">
				{bots.length} / {maxBots} bots
			</Badge>
			<Button
				onclick={() => {
					createErr = '';
					showCreate = true;
				}}
				disabled={botLimitReached}
				title={botLimitReached
					? `Bot limit (${maxBots}) reached — contact your administrator`
					: 'Create a new bot'}
				size="default"
			>
				<Plus class="size-4" />
				<span>New Bot</span>
			</Button>
		</div>
	</div>

	<!-- Clear Workspace & Chatbot Selector Bar -->
	<Card class="bg-card/70">
		<CardContent class="py-4 px-5">
			<div class="grid grid-cols-1 gap-4 items-end {isSuperAdmin && tenants.length > 0 ? 'md:grid-cols-12' : 'md:grid-cols-1'}">
				{#if isSuperAdmin && tenants.length > 0}
					<div class="md:col-span-5 flex flex-col gap-1.5">
						<Label for="sel-tenant" class="inline-flex items-center gap-1.5 text-muted-foreground">
							<Building2 class="size-3.5 text-fuchsia-600 dark:text-fuchsia-400" />
							<span>Client Workspace</span>
						</Label>
						<Select
							id="sel-tenant"
							bind:value={selectedTenantId}
							onchange={() => {
								selectedId = '';
								msg = '';
								loadBots();
							}}
						>
							{#each tenants as t}
								<option value={t.id}>{t.name} ({t.planTier})</option>
							{/each}
						</Select>
					</div>
				{/if}

				<div class="{isSuperAdmin && tenants.length > 0 ? 'md:col-span-5' : ''} flex flex-col gap-1.5">
					<Label for="sel-bot" class="inline-flex items-center gap-1.5 text-muted-foreground">
						<Bot class="size-3.5 text-emerald" />
						<span>Selected Chatbot</span>
					</Label>
					<Select
						id="sel-bot"
						bind:value={selectedId}
						disabled={bots.length === 0}
						onchange={() => {
							msg = '';
							const found = bots.find((b) => b.id === selectedId);
							if (found) selectBot(found);
						}}
					>
						{#if bots.length === 0}
							<option value="">No bots in this workspace</option>
						{:else}
							{#each bots as b}
								<option value={b.id}>{b.name} &bull; {b.publicWidgetKey}</option>
							{/each}
						{/if}
					</Select>
				</div>

				{#if isSuperAdmin && selectedTenantId}
					<div class="md:col-span-2 flex justify-start md:justify-end">
						<Button
							href="/tenants/{selectedTenantId}?tab=ai"
							variant="outline"
							size="sm"
							class="w-full md:w-auto h-9 text-xs"
						>
							<Cpu class="size-3.5 text-indigo-600 dark:text-indigo-400" />
							<span>AI Settings</span>
						</Button>
					</div>
				{/if}
			</div>
		</CardContent>
	</Card>

	<!-- New Bot Dialog -->
	<Dialog bind:open={showCreate}>
		<DialogContent>
			<DialogHeader>
				<DialogTitle>Create New AI Bot</DialogTitle>
				<DialogDescription>
					Create a chatbot inside {selectedTenant ? `${selectedTenant.name}'s` : 'your'} workspace. Adding a URL will automatically start crawling.
				</DialogDescription>
			</DialogHeader>
			<form onsubmit={handleCreateBot} class="space-y-4 pt-2">
				{#if createErr}
					<div class="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-400">
						<AlertCircle class="size-4 shrink-0" />
						<span>{createErr}</span>
					</div>
				{/if}
				<div class="space-y-1.5">
					<Label for="nb-name">Bot Name</Label>
					<Input id="nb-name" bind:value={newName} required placeholder="Client Support Bot" />
				</div>
				<div class="space-y-1.5">
					<Label for="nb-comp">Company Name</Label>
					<Input id="nb-comp" bind:value={newCompany} required placeholder="Acme Travels" />
				</div>
				<div class="space-y-1.5">
					<Label for="nb-url">Website URL (optional auto-crawl)</Label>
					<Input id="nb-url" bind:value={newWebsite} placeholder="https://client-site.com" />
				</div>
				<DialogFooter class="pt-2">
					<Button type="button" variant="outline" onclick={() => (showCreate = false)}>
						Cancel
					</Button>
					<Button type="submit" disabled={creating}>
						{#if creating}
							<Loader2 class="size-4 animate-spin" />
							<span>Creating...</span>
						{:else}
							<span>Create &amp; Start Crawl</span>
						{/if}
					</Button>
				</DialogFooter>
			</form>
		</DialogContent>
	</Dialog>

	{#if form}
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
			<!-- Settings Form (Tabbed) -->
			<form onsubmit={handleSave} class="lg:col-span-7">
				<Tabs bind:value={configTab}>
					<Card class="overflow-hidden">
						<CardHeader class="pb-4 border-b border-border/60">
							<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
								<div>
									<CardTitle>{form.name}</CardTitle>
									<CardDescription>
										{form.companyName} &bull; <span class="font-mono">{form.chatModelName}</span>
									</CardDescription>
								</div>

								<TabsList class="shrink-0">
									<TabsTrigger value="appearance" class="gap-1.5 text-xs">
										<Palette class="size-3.5 text-pink-600 dark:text-pink-400" />
										<span>Appearance</span>
									</TabsTrigger>
									<TabsTrigger value="prompts" class="gap-1.5 text-xs">
										<Sparkles class="size-3.5 text-amber-600 dark:text-amber-400" />
										<span>Prompts</span>
									</TabsTrigger>
									<TabsTrigger value="install" class="gap-1.5 text-xs">
										<Code2 class="size-3.5 text-emerald" />
										<span>Install &amp; CORS</span>
									</TabsTrigger>
								</TabsList>
							</div>
						</CardHeader>

						<CardContent class="pt-5 space-y-5">
							{#if msg}
								<div
									class="flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium {msgError
										? 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400'
										: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}"
								>
									{#if msgError}
										<AlertCircle class="size-4 shrink-0" />
									{:else}
										<CheckCircle2 class="size-4 shrink-0" />
									{/if}
									<span>{msg}</span>
								</div>
							{/if}

							<!-- Tab 1: Appearance & Branding -->
							<TabsContent value="appearance" class="space-y-4 mt-0">
								<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-name">Bot Display Name</Label>
										<Input id="bot-name" bind:value={form.name} />
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-co">Company Name</Label>
										<Input id="bot-co" bind:value={form.companyName} />
									</div>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-color">Theme Color</Label>
										<div class="flex items-center gap-2">
											<input
												id="bot-color"
												type="color"
												bind:value={form.primaryColor}
												class="h-9 w-12 shrink-0 rounded-xl border border-input bg-card p-1 cursor-pointer"
											/>
											<Input bind:value={form.primaryColor} class="font-mono text-xs" />
										</div>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-pos">Widget Position</Label>
										<Select id="bot-pos" bind:value={form.widgetPosition}>
											<option value="bottom-right">Bottom Right</option>
											<option value="bottom-left">Bottom Left</option>
										</Select>
									</div>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-wa">WhatsApp Handoff</Label>
										<Input id="bot-wa" bind:value={form.whatsAppNumber} placeholder="+973..." />
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-email">Support Email</Label>
										<Input id="bot-email" type="email" bind:value={form.supportEmail} placeholder="support@company.com" />
									</div>
								</div>

								<div class="flex items-center justify-between gap-4 rounded-xl bg-muted/35 border border-border/60 px-4 py-3">
									<div class="space-y-0.5">
										<Label for="bot-active" class="text-[13px] font-medium cursor-pointer">
											Chatbot Active
										</Label>
										<p class="text-[11px] text-muted-foreground">
											Disable to temporarily hide responses on client websites.
										</p>
									</div>
									<Switch id="bot-active" bind:checked={form.isActive} />
								</div>
							</TabsContent>

							<!-- Tab 2: Persona & Prompts -->
							<TabsContent value="prompts" class="space-y-4 mt-0">
								<div class="flex flex-col gap-1.5">
									<Label for="bot-welcome">Welcome Greeting</Label>
									<Input id="bot-welcome" bind:value={form.welcomeMessage} />
								</div>

								<div class="flex flex-col gap-1.5">
									<Label for="bot-fallback">Fallback Message (when unsure)</Label>
									<Input id="bot-fallback" bind:value={form.fallbackMessage} />
								</div>

								<div class="flex flex-col gap-1.5">
									<Label for="bot-persona">System Persona &amp; Tone</Label>
									<Textarea id="bot-persona" rows={3} bind:value={form.systemPersona} />
								</div>

								<div class="flex flex-col gap-1.5">
									<Label for="bot-starters">Starter Quick-Reply Chips (one per line)</Label>
									<Textarea id="bot-starters" rows={3} bind:value={startersText} />
								</div>
							</TabsContent>

							<!-- Tab 3: Install & CORS -->
							<TabsContent value="install" class="space-y-4 mt-0">
								<div class="flex flex-col gap-1.5">
									<Label for="bot-origins">Allowed Website Domains (CORS, comma-separated)</Label>
									<Input
										id="bot-origins"
										bind:value={form.allowedOrigins}
										placeholder="example.com,www.example.com"
										class="font-mono text-xs"
									/>
									<p class="text-[11px] text-muted-foreground">
										Include both <code class="font-mono">domain.com</code> and <code class="font-mono">www.domain.com</code> (without https://).
									</p>
								</div>

								<div class="flex items-center justify-between gap-2 rounded-xl bg-muted/40 border border-border/70 px-3.5 py-2.5 text-xs">
									<div class="min-w-0">
										<span class="text-muted-foreground">Widget Key:</span>
										<code class="ml-1.5 font-mono text-foreground">{form.publicWidgetKey}</code>
									</div>
									<Button type="button" variant="ghost" size="sm" onclick={copyKey} class="h-7 px-2 text-xs shrink-0">
										{#if copiedKey}
											<Check class="size-3.5 text-emerald" />
											<span>Copied</span>
										{:else}
											<Copy class="size-3.5" />
											<span>Copy Key</span>
										{/if}
									</Button>
								</div>

								<div class="rounded-xl overflow-hidden border border-border/80 bg-[#0b1220] text-slate-100">
									<div class="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
										<div class="flex items-center gap-2 text-xs font-medium text-slate-200">
											<Code2 class="size-4 text-emerald-400" />
											<span>Website Embed Script</span>
											<span class="text-slate-400 hidden sm:inline">&bull; Paste before &lt;/body&gt;</span>
										</div>
										<Button
											type="button"
											variant="secondary"
											size="sm"
											onclick={copyEmbed}
											class="h-7 bg-white/10 text-slate-100 hover:bg-white/20 border border-white/10"
										>
											{#if copied}
												<Check class="size-3.5 text-emerald-400" />
												<span>Copied</span>
											{:else}
												<Copy class="size-3.5" />
												<span>Copy Snippet</span>
											{/if}
										</Button>
									</div>
									<div class="p-3.5">
										<pre class="overflow-x-auto font-mono text-[11.5px] leading-relaxed text-emerald-300/95">{embedSnippet}</pre>
									</div>
								</div>
							</TabsContent>

							<div class="pt-3 flex items-center justify-between gap-3 border-t border-border/60">
								<span class="text-[11px] text-muted-foreground">
									Changes apply to both Live Sandbox and embedded widgets.
								</span>
								<Button type="submit" disabled={saving}>
									{#if saving}
										<Loader2 class="size-4 animate-spin" />
										<span>Saving...</span>
									{:else}
										<span>Save Configuration</span>
									{/if}
								</Button>
							</div>
						</CardContent>
					</Card>
				</Tabs>
			</form>

			<!-- Live Sandbox Tester -->
			<div class="lg:col-span-5 lg:sticky lg:top-20">
				<Card class="flex flex-col h-[640px] overflow-hidden">
					<!-- Sandbox Header -->
					<div class="px-4 py-3.5 border-b border-border flex items-center justify-between bg-muted/30 shrink-0">
						<div class="flex items-center gap-2.5">
							<div
								class="size-8 rounded-full flex items-center justify-center text-white shadow-xs"
								style="background-color: {form.primaryColor || '#0d0d0d'}"
							>
								<Bot class="size-4" />
							</div>
							<div>
								<div class="text-xs font-semibold text-foreground leading-tight">{form.name}</div>
								<div class="text-[11px] text-muted-foreground flex items-center gap-1">
									<span class="size-1.5 rounded-full bg-emerald"></span>
									<span>Live Sandbox</span>
								</div>
							</div>
						</div>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onclick={() => {
								sandboxSession = `sb_${Date.now()}`;
								sandboxMsgs = [{ role: 'assistant', content: form?.welcomeMessage || 'Hello!' }];
							}}
							class="h-7 px-2.5 text-xs"
						>
							<RotateCcw class="size-3" />
							<span>Reset</span>
						</Button>
					</div>

					<!-- Sandbox Messages -->
					<div class="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/20">
						{#each sandboxMsgs as m}
							<div class="flex {m.role === 'visitor' ? 'justify-end' : 'justify-start'}">
								<div
									class="max-w-[85%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap {m.role === 'visitor'
										? 'text-white rounded-br-md shadow-xs'
										: 'bg-card border border-border text-foreground rounded-bl-md apple-shadow'}"
									style={m.role === 'visitor'
										? `background-color: ${form.primaryColor || '#0d0d0d'}`
										: ''}
								>
									{#if m.content}
										{m.content}
									{:else}
										<span class="inline-flex items-center gap-1 text-muted-foreground">
											<span class="size-1.5 rounded-full bg-current animate-bounce"></span>
											<span class="size-1.5 rounded-full bg-current animate-bounce [animation-delay:0.15s]"></span>
											<span class="size-1.5 rounded-full bg-current animate-bounce [animation-delay:0.3s]"></span>
										</span>
									{/if}
								</div>
							</div>
						{/each}

						{#if sandboxMsgs.length === 1 && previewStarters.length > 0}
							<div class="pt-2 flex flex-wrap gap-1.5">
								{#each previewStarters as starter}
									<button
										type="button"
										onclick={() => sendSandboxMessage(starter)}
										disabled={sandboxBusy}
										class="px-3 py-1.5 rounded-full border border-border bg-card hover:bg-accent text-xs font-medium text-foreground transition-colors cursor-pointer"
									>
										{starter}
									</button>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Sandbox Composer -->
					<form onsubmit={sendSandbox} class="p-3 border-t border-border bg-card flex items-center gap-2 shrink-0">
						<Input
							bind:value={sandboxInput}
							placeholder="Ask a real customer question..."
							disabled={sandboxBusy}
							class="rounded-full bg-muted/40 border-border/80"
						/>
						<Button
							type="submit"
							disabled={sandboxBusy || !sandboxInput.trim()}
							size="icon"
							class="rounded-full shrink-0"
						>
							<Send class="size-3.5" />
						</Button>
					</form>
				</Card>
			</div>
		</div>
	{:else}
		<Card>
			<CardContent class="py-12 flex flex-col items-center justify-center text-center gap-3">
				<div class="size-10 rounded-2xl bg-emerald-500/12 text-emerald flex items-center justify-center">
					<Bot class="size-5" />
				</div>
				<div class="space-y-1">
					<div class="text-sm font-semibold text-foreground">No chatbots in this workspace yet</div>
					<p class="text-xs text-muted-foreground">Create a chatbot to customize appearance, prompts, and get the website embed script.</p>
				</div>
				<Button
					onclick={() => {
						createErr = '';
						showCreate = true;
					}}
					disabled={botLimitReached}
					size="sm"
				>
					<Plus class="size-4" />
					<span>Create First Bot</span>
				</Button>
			</CardContent>
		</Card>
	{/if}
</div>
