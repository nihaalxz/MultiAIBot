<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { API_BASE, apiFetch, currentUser, type BotConfig, type BotWidgetDesign } from '$lib/api';
	import WidgetMascot from '$lib/components/WidgetMascot.svelte';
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
	import { Separator } from '$lib/components/ui/separator';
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
		Smile,
		Sparkles,
		Upload,
		Trash2,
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
	const defaultDesign = (): BotWidgetDesign => ({
		mascotType: 'icon',
		launcherAnimation: 'float',
		launcherShape: 'circle',
		launcherSize: 'md',
		launcherText: null,
		greetingBadge: null,
		panelStyle: 'modern',
		headerStyle: 'gradient',
		accentColor: '#0ea5e9',
		borderRadius: 18,
		showPoweredBy: true,
		fontFamily: 'system',
		customFontName: null,
		fontSize: 'md',
		gradientAngle: 135,
		bubbleStyle: 'rounded',
		chatWallpaper: 'clean',
		panelWidth: 'standard',
		headerSubtitle: null,
		inputPlaceholder: null,
		poweredByText: null,
		showCitations: true,
		showFeedback: true,
		offsetX: 20,
		offsetY: 20
	});

	const fontPresets = [
		{ value: 'system', label: 'System Default (Clean UI)' },
		{ value: 'Inter', label: 'Inter (Modern SaaS)' },
		{ value: 'Poppins', label: 'Poppins (Geometric Friendly)' },
		{ value: 'Plus Jakarta Sans', label: 'Plus Jakarta Sans' },
		{ value: 'DM Sans', label: 'DM Sans' },
		{ value: 'Outfit', label: 'Outfit (Rounded Display)' },
		{ value: 'Playfair Display', label: 'Playfair Display (Luxury Serif)' },
		{ value: 'Lora', label: 'Lora (Classic Serif)' },
		{ value: 'Cairo', label: 'Cairo (English + Arabic)' },
		{ value: 'Tajawal', label: 'Tajawal (English + Arabic)' },
		{ value: 'custom', label: 'Custom Google Font...' }
	];

	const activePreviewFont = $derived.by(() => {
		const raw = design.fontFamily === 'custom' ? design.customFontName || '' : design.fontFamily;
		return raw.trim();
	});

	$effect(() => {
		if (typeof document === 'undefined') return;
		const f = activePreviewFont;
		if (!f || f === 'system') return;
		const clean = f.replace(/[^a-zA-Z0-9 \-]/g, '').trim();
		if (!clean) return;
		const id = `pv-gfont-${clean.toLowerCase().replace(/\s+/g, '-')}`;
		if (document.getElementById(id)) return;
		const link = document.createElement('link');
		link.id = id;
		link.rel = 'stylesheet';
		link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean)}:wght@400;500;600;700&display=swap`;
		document.head.appendChild(link);
	});

	const previewFillCss = $derived.by(() => {
		const p = form?.primaryColor || '#2563eb';
		const a = design.accentColor || '#0ea5e9';
		return design.headerStyle === 'gradient'
			? `background-color: ${p}; background-image: linear-gradient(${design.gradientAngle || 135}deg, ${p} 0%, ${a} 100%);`
			: `background-color: ${p}; background-image: none;`;
	});

	const previewFontCss = $derived(
		activePreviewFont && activePreviewFont !== 'system'
			? `"${activePreviewFont.replace(/"/g, '')}", var(--font-sans)`
			: 'var(--font-sans)'
	);

	const mascotPresets = [
		{ value: 'icon', label: 'Classic Bubble' },
		{ value: 'robot', label: 'Animated Bot' },
		{ value: 'spark', label: 'AI Spark' },
		{ value: 'owl', label: 'Wise Owl' },
		{ value: 'fox', label: 'Friendly Fox' },
		{ value: 'custom', label: 'Custom Mascot / GIF' }
	] as const;

	let form = $state<BotConfig | null>(null);
	let design = $state<BotWidgetDesign>(defaultDesign());
	const isWa = $derived(design.panelStyle === 'whatsapp');
	const isIg = $derived(design.panelStyle === 'instagram');
	const isIm = $derived(design.panelStyle === 'imessage');
	const isDark = $derived(design.panelStyle === 'dark');
	const igGrad = 'background: linear-gradient(135deg, #5b51d8 0%, #833ab4 45%, #c13584 82%, #e1306c 100%);';
	const isCustomLogoInHeader = $derived(
		Boolean(form?.logoUrl?.trim()) && (design.mascotType === 'custom' || design.mascotType === 'icon')
	);
	const isStandaloneCustomMascot = $derived(
		design.mascotType === 'custom' &&
			Boolean(form?.logoUrl?.trim()) &&
			!(design.launcherShape === 'pill' && design.launcherText?.trim())
	);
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
		design = { ...defaultDesign(), ...(b.widgetDesign ?? {}) };
		if (!b.widgetDesign && b.logoUrl) design.mascotType = 'custom';
		startersText = b.starterQuestions.join('\n');
		sandboxMsgs = [{ role: 'assistant', content: b.welcomeMessage }];
	}

	function processMascotFile(file: File) {
		if (!form) return;
		if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
			if (file.size > 220_000) {
				msgError = true;
				msg = 'Animated GIF/SVG mascot must be under 220 KB (or paste an external image URL instead).';
				return;
			}
			const reader = new FileReader();
			reader.onload = () => {
				if (form && typeof reader.result === 'string') {
					form.logoUrl = reader.result;
					design.mascotType = 'custom';
				}
			};
			reader.readAsDataURL(file);
			return;
		}

		// Preserve full aspect ratio & PNG alpha transparency (max longest edge 192px)
		const url = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => {
			const maxDim = 192;
			const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
			const w = Math.max(1, Math.round((img.width || maxDim) * scale));
			const h = Math.max(1, Math.round((img.height || maxDim) * scale));
			const canvas = document.createElement('canvas');
			canvas.width = w;
			canvas.height = h;
			const ctx = canvas.getContext('2d');
			if (ctx) {
				ctx.clearRect(0, 0, w, h);
				ctx.drawImage(img, 0, 0, w, h);
				if (form) {
					form.logoUrl = canvas.toDataURL('image/png');
					design.mascotType = 'custom';
				}
			}
			URL.revokeObjectURL(url);
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			msgError = true;
			msg = 'Could not read image file.';
		};
		img.src = url;
	}

	async function handleMascotUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		processMascotFile(file);
		input.value = '';
	}

	function handleMascotPaste(e: ClipboardEvent) {
		const items = e.clipboardData?.items;
		if (!items) return;
		for (const item of items) {
			if (item.type.startsWith('image/')) {
				const file = item.getAsFile();
				if (file) {
					e.preventDefault();
					processMascotFile(file);
					return;
				}
			}
		}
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
					isActive: form.isActive,
					widgetDesign: {
						...design,
						borderRadius: Number(design.borderRadius) || 18,
						gradientAngle: Number(design.gradientAngle) || 135,
						offsetX: Math.min(320, Math.max(0, Number(design.offsetX ?? 20))),
						offsetY: Math.min(320, Math.max(0, Number(design.offsetY ?? 20))),
						launcherText: design.launcherText?.trim() || null,
						greetingBadge: design.greetingBadge?.trim() || null,
						customFontName: design.customFontName?.trim() || null,
						headerSubtitle: design.headerSubtitle?.trim() || null,
						inputPlaceholder: design.inputPlaceholder?.trim() || null,
						poweredByText: design.poweredByText?.trim() || null
					}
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

								<TabsList class="shrink-0 flex-wrap h-auto">
									<TabsTrigger value="appearance" class="gap-1.5 text-xs">
										<Palette class="size-3.5 text-pink-600 dark:text-pink-400" />
										<span>Basics</span>
									</TabsTrigger>
									<TabsTrigger value="design" class="gap-1.5 text-xs">
										<Smile class="size-3.5 text-indigo-600 dark:text-indigo-400" />
										<span>Mascot &amp; Design</span>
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
										<Label for="bot-pos">Widget Position</Label>
										<Select id="bot-pos" bind:value={form.widgetPosition}>
											<option value="bottom-right">Bottom Right</option>
											<option value="bottom-left">Bottom Left</option>
											<option value="middle-right">Middle Right</option>
											<option value="middle-left">Middle Left</option>
											<option value="top-right">Top Right</option>
											<option value="top-left">Top Left</option>
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-wa">WhatsApp Handoff</Label>
										<Input id="bot-wa" bind:value={form.whatsAppNumber} placeholder="+973..." />
									</div>
								</div>

								<div class="flex flex-col gap-1.5">
									<Label for="bot-email">Support Email</Label>
									<Input id="bot-email" type="email" bind:value={form.supportEmail} placeholder="support@company.com" />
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

							<!-- Tab 2: Mascot & Widget Design -->
							<TabsContent value="design" class="space-y-5 mt-0">
								<!-- Messenger App Style Quick Selector -->
								<div class="space-y-2">
									<Label>Messenger Style</Label>
									<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
										{#each [
											{ value: 'modern', label: 'Crisp SaaS', sub: 'Brand gradient', swatch: 'bg-gradient-to-br from-blue-600 to-sky-400' },
											{ value: 'whatsapp', label: 'WhatsApp', sub: 'Teal & green bubbles', swatch: 'bg-[#075e54]' },
											{ value: 'instagram', label: 'Instagram DM', sub: 'Minimal & IG gradient', swatch: 'bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]' },
											{ value: 'imessage', label: 'iMessage', sub: 'Apple iOS blue', swatch: 'bg-[#007aff]' },
											{ value: 'glass', label: 'Frosted Glass', sub: 'Translucent blur', swatch: 'bg-slate-400/80' },
											{ value: 'dark', label: 'Midnight Dark', sub: 'Navy dark mode', swatch: 'bg-slate-900' }
										] as styleOpt}
											<button
												type="button"
												onclick={() => {
													design.panelStyle = styleOpt.value as BotWidgetDesign['panelStyle'];
												}}
												class="flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer {design.panelStyle === styleOpt.value
													? 'border-brand bg-brand/8 ring-2 ring-brand/20 text-foreground'
													: 'border-border bg-muted/20 hover:bg-accent/50 text-muted-foreground'}"
											>
												<span class="size-7 rounded-full shrink-0 shadow-xs {styleOpt.swatch}"></span>
												<span class="min-w-0">
													<span class="block text-xs font-semibold text-foreground truncate">{styleOpt.label}</span>
													<span class="block text-[10px] text-muted-foreground truncate">{styleOpt.sub}</span>
												</span>
											</button>
										{/each}
									</div>
								</div>

								<Separator />

								<!-- Mascot Picker -->
								<div class="space-y-2">
									<Label>Company Mascot / Launcher Avatar</Label>
									<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
										{#each mascotPresets as preset}
											<button
												type="button"
												onclick={() => (design.mascotType = preset.value)}
												class="flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs font-medium transition-all cursor-pointer {design.mascotType === preset.value
													? 'border-brand bg-brand/8 ring-2 ring-brand/20 text-foreground'
													: 'border-border bg-muted/20 hover:bg-accent/50 text-muted-foreground'}"
											>
												<div
													class="size-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden {preset.value === 'custom' && form.logoUrl
														? 'bg-transparent text-foreground p-0.5'
														: 'text-white shadow-xs'}"
													style={preset.value === 'custom' && form.logoUrl
														? ''
														: `background: linear-gradient(135deg, ${form.primaryColor || '#2563eb'}, ${design.accentColor || '#0ea5e9'})`}
												>
													<WidgetMascot type={preset.value} logoUrl={form.logoUrl} size={22} />
												</div>
												<span class="truncate">{preset.label}</span>
											</button>
										{/each}
									</div>
								</div>

								<!-- Custom Mascot / Logo Upload or URL -->
								<div class="rounded-xl border border-border/70 bg-muted/25 p-3.5 space-y-3" onpaste={handleMascotPaste}>
									<div class="flex flex-wrap items-center justify-between gap-2">
										<div>
											<div class="text-xs font-semibold text-foreground">Custom Mascot / Company Logo</div>
											<div class="text-[11px] text-muted-foreground">Upload or paste a transparent PNG/SVG/GIF, or paste a hosted image URL.</div>
										</div>
										<div class="flex items-center gap-2">
											<label class="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-accent cursor-pointer transition-colors">
												<Upload class="size-3.5 text-brand" />
												<span>Upload Image</span>
												<input
													type="file"
													accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
													onchange={handleMascotUpload}
													class="hidden"
												/>
											</label>
											{#if form.logoUrl}
												<Button
													type="button"
													variant="ghost"
													size="sm"
													onclick={() => {
														if (form) form.logoUrl = null;
														if (design.mascotType === 'custom') design.mascotType = 'robot';
													}}
													class="h-7 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-500/10"
												>
													<Trash2 class="size-3.5" />
													<span>Clear</span>
												</Button>
											{/if}
										</div>
									</div>
									<Input
										id="bot-logo"
										bind:value={form.logoUrl}
										oninput={() => {
											if (form?.logoUrl?.trim()) design.mascotType = 'custom';
										}}
										placeholder="https://example.com/mascot.gif (or use Upload Image)"
										class="font-mono text-xs"
									/>
								</div>

								<Separator />

								<!-- Colors & Header Theme -->
								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-color">Primary Color</Label>
										<div class="flex items-center gap-2">
											<input
												id="bot-color"
												type="color"
												bind:value={form.primaryColor}
												class="h-9 w-11 shrink-0 rounded-xl border border-input bg-card p-1 cursor-pointer"
											/>
											<Input bind:value={form.primaryColor} class="font-mono text-xs" />
										</div>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-accent">Accent Gradient Color</Label>
										<div class="flex items-center gap-2">
											<input
												id="bot-accent"
												type="color"
												bind:value={design.accentColor}
												class="h-9 w-11 shrink-0 rounded-xl border border-input bg-card p-1 cursor-pointer"
											/>
											<Input bind:value={design.accentColor} class="font-mono text-xs" />
										</div>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-hstyle">Theme Fill</Label>
										<Select id="bot-hstyle" bind:value={design.headerStyle}>
											<option value="gradient">Gradient Blend</option>
											<option value="solid">Solid Color</option>
										</Select>
									</div>
								</div>

								<!-- Gradient Direction, Chat Wallpaper & Bubble Shape -->
								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-gangle">Gradient Angle</Label>
										<Select
											id="bot-gangle"
											value={String(design.gradientAngle)}
											disabled={design.headerStyle !== 'gradient'}
											onchange={(e) => {
												design.gradientAngle = Number((e.currentTarget as HTMLSelectElement).value);
											}}
										>
											<option value="90">Left to Right (90°)</option>
											<option value="135">Diagonal (135°)</option>
											<option value="180">Top to Bottom (180°)</option>
											<option value="45">Reverse Diagonal (45°)</option>
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-wall">Chat Wallpaper</Label>
										<Select id="bot-wall" bind:value={design.chatWallpaper}>
											<option value="clean">Clean Solid</option>
											<option value="dots">Subtle Dots</option>
											<option value="mesh">Soft Color Mesh</option>
											<option value="gradient">Tinted Gradient</option>
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-bshape">Bubble Style</Label>
										<Select id="bot-bshape" bind:value={design.bubbleStyle}>
											<option value="rounded">Modern Rounded</option>
											<option value="pill">Soft Pill</option>
											<option value="sharp">Crisp Editorial</option>
										</Select>
									</div>
								</div>

								<!-- Custom Fonts & Typography -->
								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5 sm:col-span-2">
										<Label for="bot-font">Widget Font (Google Fonts)</Label>
										<Select id="bot-font" bind:value={design.fontFamily}>
											{#each fontPresets as fp}
												<option value={fp.value}>{fp.label}</option>
											{/each}
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-fsize">Text Size</Label>
										<Select id="bot-fsize" bind:value={design.fontSize}>
											<option value="sm">Compact (12px)</option>
											<option value="md">Balanced (13px)</option>
											<option value="lg">Large (14px)</option>
										</Select>
									</div>
								</div>

								{#if design.fontFamily === 'custom'}
									<div class="flex flex-col gap-1.5">
										<Label for="bot-cfont">Custom Google Font Name</Label>
										<Input
											id="bot-cfont"
											bind:value={design.customFontName}
											placeholder="e.g. Montserrat, Manrope, Noto Sans Malayalam"
											maxlength={60}
										/>
									</div>
								{/if}

								<Separator />

								<!-- Launcher Animation, Shape & Size -->
								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-anim">Mascot Animation</Label>
										<Select id="bot-anim" bind:value={design.launcherAnimation}>
											<option value="float">Gentle Float</option>
											<option value="pulse">Attention Pulse</option>
											<option value="wiggle">Playful Wave</option>
											<option value="none">Static (None)</option>
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-shape">Launcher Shape</Label>
										<Select id="bot-shape" bind:value={design.launcherShape}>
											<option value="circle">Circle</option>
											<option value="rounded">Rounded Square</option>
											<option value="pill">Pill with Label</option>
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-size">Launcher Size</Label>
										<Select id="bot-size" bind:value={design.launcherSize}>
											<option value="sm">Compact (50px)</option>
											<option value="md">Standard (58px)</option>
											<option value="lg">Large Mascot (68px)</option>
										</Select>
									</div>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-ltext">Launcher Pill Label (for Pill shape)</Label>
										<Input
											id="bot-ltext"
											bind:value={design.launcherText}
											placeholder="e.g. Chat with us!"
											maxlength={28}
										/>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-gbadge">Greeting Callout Bubble</Label>
										<Input
											id="bot-gbadge"
											bind:value={design.greetingBadge}
											placeholder="e.g. Need help? Ask our AI!"
											maxlength={80}
										/>
									</div>
								</div>

								<!-- Fine-Tuned Placement -->
								<div class="rounded-xl border border-border/70 bg-muted/25 p-3.5 space-y-3.5">
									<div class="flex flex-wrap items-center justify-between gap-2">
										<div>
											<div class="text-xs font-semibold text-foreground">Fine-Tuned Screen Placement</div>
											<div class="text-[11px] text-muted-foreground">Anchor corner/edge and fine-tune pixel offsets to avoid overlapping site buttons.</div>
										</div>
										<div class="flex flex-wrap gap-1.5">
											<button
												type="button"
												onclick={() => { design.offsetX = 20; design.offsetY = 20; }}
												class="rounded-md border border-border bg-card px-2 py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
											>
												Default (20, 20)
											</button>
											<button
												type="button"
												onclick={() => { design.offsetX = 20; design.offsetY = 92; }}
												class="rounded-md border border-border bg-card px-2 py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
											>
												Above Button (+92px Y)
											</button>
											<button
												type="button"
												onclick={() => { design.offsetX = 155; design.offsetY = 20; }}
												class="rounded-md border border-border bg-card px-2 py-1 text-[10px] font-medium text-foreground hover:bg-accent cursor-pointer"
											>
												Beside Button (+155px X)
											</button>
										</div>
									</div>

									<div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
										{#each [
											{ value: 'top-left', label: 'Top Left' },
											{ value: 'top-right', label: 'Top Right' },
											{ value: 'middle-left', label: 'Mid Left' },
											{ value: 'middle-right', label: 'Mid Right' },
											{ value: 'bottom-left', label: 'Bot Left' },
											{ value: 'bottom-right', label: 'Bot Right' }
										] as anchor}
											<button
												type="button"
												onclick={() => {
													if (form) form.widgetPosition = anchor.value as BotConfig['widgetPosition'];
												}}
												class="rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-all cursor-pointer {form.widgetPosition === anchor.value
													? 'border-brand bg-brand/10 text-foreground ring-1 ring-brand/30'
													: 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/40'}"
											>
												{anchor.label}
											</button>
										{/each}
									</div>

									<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
										<div class="space-y-1.5">
											<div class="flex items-center justify-between gap-2">
												<Label for="bot-ox" class="text-xs">
													Horizontal Edge Offset ({form.widgetPosition.endsWith('-left') ? 'Left' : 'Right'})
												</Label>
												<div class="flex items-center gap-1">
													<Input
														id="bot-ox"
														type="number"
														min={0}
														max={320}
														bind:value={design.offsetX}
														class="h-7 w-16 px-2 text-xs font-mono text-right"
													/>
													<span class="text-[11px] text-muted-foreground">px</span>
												</div>
											</div>
											<input
												type="range"
												min={0}
												max={320}
												bind:value={design.offsetX}
												class="w-full accent-brand cursor-pointer"
											/>
										</div>

										<div class="space-y-1.5">
											<div class="flex items-center justify-between gap-2">
												<Label for="bot-oy" class="text-xs">
													{form.widgetPosition.startsWith('middle-') ? 'Vertical Shift (20 = Center)' : `Vertical Edge Offset (${form.widgetPosition.startsWith('top-') ? 'Top' : 'Bottom'})`}
												</Label>
												<div class="flex items-center gap-1">
													<Input
														id="bot-oy"
														type="number"
														min={0}
														max={320}
														bind:value={design.offsetY}
														class="h-7 w-16 px-2 text-xs font-mono text-right"
													/>
													<span class="text-[11px] text-muted-foreground">px</span>
												</div>
											</div>
											<input
												type="range"
												min={0}
												max={320}
												bind:value={design.offsetY}
												class="w-full accent-brand cursor-pointer"
											/>
										</div>
									</div>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-pstyle">Chat Panel Theme</Label>
										<Select id="bot-pstyle" bind:value={design.panelStyle}>
											<option value="modern">Crisp Light</option>
											<option value="whatsapp">WhatsApp Style</option>
											<option value="instagram">Instagram / Messenger DM</option>
											<option value="imessage">Apple iMessage Style</option>
											<option value="glass">Frosted Glass</option>
											<option value="dark">Midnight Navy Dark</option>
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-pwidth">Window Width</Label>
										<Select id="bot-pwidth" bind:value={design.panelWidth}>
											<option value="compact">Compact (355px)</option>
											<option value="standard">Standard (390px)</option>
											<option value="wide">Wide (435px)</option>
										</Select>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-rad">Corner Radius ({design.borderRadius}px)</Label>
										<input
											id="bot-rad"
											type="range"
											min={8}
											max={28}
											bind:value={design.borderRadius}
											class="h-9 w-full accent-brand cursor-pointer"
										/>
									</div>
								</div>

								<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
									<div class="flex flex-col gap-1.5">
										<Label for="bot-sub">Header Subtitle</Label>
										<Input
											id="bot-sub"
											bind:value={design.headerSubtitle}
											placeholder={form.companyName || 'Online & ready to help'}
											maxlength={60}
										/>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-ph">Input Placeholder</Label>
										<Input
											id="bot-ph"
											bind:value={design.inputPlaceholder}
											placeholder="Ask a question..."
											maxlength={60}
										/>
									</div>
									<div class="flex flex-col gap-1.5">
										<Label for="bot-pby">Footer Brand Text</Label>
										<Input
											id="bot-pby"
											bind:value={design.poweredByText}
											placeholder="AI Support Assistant"
											disabled={!design.showPoweredBy}
											maxlength={40}
										/>
									</div>
								</div>

								<div class="space-y-2.5 rounded-xl bg-muted/35 border border-border/60 px-4 py-3">
									<div class="flex items-center justify-between gap-4">
										<div class="space-y-0.5">
											<Label for="bot-powered" class="text-[13px] font-medium cursor-pointer">
												Show Footer Label
											</Label>
											<p class="text-[11px] text-muted-foreground">
												Display brand caption beneath the input box.
											</p>
										</div>
										<Switch id="bot-powered" bind:checked={design.showPoweredBy} />
									</div>

									<Separator />

									<div class="flex items-center justify-between gap-4">
										<div class="space-y-0.5">
											<Label for="bot-cites" class="text-[13px] font-medium cursor-pointer">
												Show Source Citations
											</Label>
											<p class="text-[11px] text-muted-foreground">
												Display clickable source links below AI replies.
											</p>
										</div>
										<Switch id="bot-cites" bind:checked={design.showCitations} />
									</div>

									<Separator />

									<div class="flex items-center justify-between gap-4">
										<div class="space-y-0.5">
											<Label for="bot-fb" class="text-[13px] font-medium cursor-pointer">
												Show Thumbs Feedback
											</Label>
											<p class="text-[11px] text-muted-foreground">
												Allow visitors to rate replies 👍 / 👎.
											</p>
										</div>
										<Switch id="bot-fb" bind:checked={design.showFeedback} />
									</div>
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

			<!-- Live Sandbox & Animated Mascot Preview -->
			<div class="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
				<Card
					class="flex flex-col h-[580px] overflow-hidden {isDark
						? 'bg-[#0f172a] border-slate-700/60 text-slate-100'
						: isWa
							? 'bg-[#efeae2] border-black/10 text-[#111b21]'
							: (isIg || isIm)
								? 'bg-white border-slate-200 text-slate-900'
								: ''}"
					style="border-radius: {design.borderRadius}px; font-family: {previewFontCss};"
				>
					<!-- Sandbox Header -->
					<div
						class="px-4 py-3.5 flex items-center justify-between shrink-0 {isIg
							? 'bg-white text-slate-900 border-b border-slate-100'
							: isIm
								? 'bg-[#f5f5f7]/95 text-slate-900 border-b border-black/10 backdrop-blur-md'
								: 'text-white'}"
						style={isWa ? 'background: #075e54;' : (isIg || isIm) ? '' : previewFillCss}
					>
						<div class="flex items-center gap-2.5 min-w-0">
							<div class="{isIg && !isCustomLogoInHeader ? 'p-[2px] rounded-full bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] shrink-0' : 'shrink-0'}">
								<div
									class="h-9 flex items-center justify-center overflow-hidden {isCustomLogoInHeader
										? 'w-auto max-w-16 bg-transparent'
										: `w-9 ${(isWa || isIg || isIm) ? 'rounded-full' : 'rounded-xl'} ${isIg
											? 'bg-slate-100 text-slate-900 border-2 border-white'
											: isIm
												? 'bg-slate-200 text-slate-900'
												: 'bg-white/20 text-white'}`}"
								>
									<WidgetMascot type={design.mascotType} logoUrl={form.logoUrl} size={24} />
								</div>
							</div>
							<div class="min-w-0">
								<div class="text-xs font-semibold leading-tight truncate {(isIg || isIm) ? 'text-slate-900' : 'text-white'}">{form.name}</div>
								<div class="text-[11px] flex items-center gap-1 truncate {(isIg || isIm) ? 'text-slate-500' : 'text-white/85'}">
									<span class="size-1.5 rounded-full {isWa ? 'bg-[#25d366]' : 'bg-emerald-400'} shrink-0"></span>
									<span class="truncate">{design.headerSubtitle || (isWa ? 'online' : isIg ? 'Active now' : isIm ? 'iMessage • Online' : (form.companyName || 'Live Sandbox'))}</span>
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
							class="h-7 px-2.5 text-xs {(isIg || isIm) ? 'text-slate-700 hover:bg-slate-100' : 'text-white hover:bg-white/20 hover:text-white'}"
						>
							<RotateCcw class="size-3" />
							<span>Reset</span>
						</Button>
					</div>

					<!-- Sandbox Messages -->
					<div
						class="flex-1 overflow-y-auto p-4 space-y-3 {isWa
							? 'bg-[#efeae2]'
							: (isIg || isIm)
								? 'bg-white'
								: isDark
									? 'bg-[#0b1220]'
									: 'bg-muted/20'}"
						style={(isWa || isIg || isIm)
							? ''
							: design.chatWallpaper === 'dots'
								? `background-image: radial-gradient(${isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.08)'} 1.2px, transparent 1.2px); background-size: 16px 16px;`
								: design.chatWallpaper === 'mesh'
									? `background-image: radial-gradient(circle at 12% 14%, ${form.primaryColor || '#2563eb'}1c 0%, transparent 48%), radial-gradient(circle at 88% 85%, ${design.accentColor || '#0ea5e9'}1c 0%, transparent 50%);`
									: design.chatWallpaper === 'gradient'
										? `background-image: linear-gradient(${design.gradientAngle || 135}deg, ${form.primaryColor || '#2563eb'}14 0%, ${design.accentColor || '#0ea5e9'}14 100%);`
										: ''}
					>
						{#if isWa || isIg || isIm}
							<div class="text-center">
								<span class="inline-block text-[10px] font-semibold {isWa ? 'bg-white/85 text-[#54656f] px-2.5 py-0.5 rounded-lg shadow-2xs' : 'text-[#8e8e93]'}">
									{isWa ? 'TODAY' : 'Today'}
								</span>
							</div>
						{/if}

						{#each sandboxMsgs as m}
							<div class="flex {m.role === 'visitor' ? 'justify-end' : 'justify-start'}">
								<div
									class="max-w-[85%] px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap {m.role === 'visitor'
										? isWa
											? 'bg-[#d9fdd3] text-[#111b21] shadow-xs'
											: isIm
												? 'bg-[#007aff] text-white'
												: 'text-white shadow-xs'
										: isWa
											? 'bg-white text-[#111b21] shadow-xs'
											: isIg
												? 'bg-[#efefef] text-slate-900'
												: isIm
													? 'bg-[#e9e9eb] text-black'
													: isDark
														? 'bg-slate-800 border border-slate-700 text-slate-100 rounded-bl-md'
														: 'bg-card border border-border text-foreground rounded-bl-md apple-shadow'}"
									style="border-radius: {isWa
										? (m.role === 'visitor' ? '12px 2px 12px 12px' : '2px 12px 12px 12px')
										: isIg
											? (m.role === 'visitor' ? '20px 20px 6px 20px' : '20px 20px 20px 6px')
											: isIm
												? (m.role === 'visitor' ? '18px 18px 5px 18px' : '18px 18px 18px 5px')
												: (design.bubbleStyle === 'pill' ? '20px' : design.bubbleStyle === 'sharp' ? '8px' : '14px')}; font-size: {design.fontSize === 'lg' ? '14px' : design.fontSize === 'sm' ? '12px' : '13px'}; {m.role === 'visitor'
										? isIg
											? igGrad
											: (isWa || isIm)
												? ''
												: previewFillCss
										: ''}"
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
									{#if isWa}
										<span class="block text-right text-[10px] text-[#667781] mt-1">
											12:34 PM {#if m.role === 'visitor'}<span class="text-[#53bdeb] font-bold">✓✓</span>{/if}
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
										class="px-3 py-1.5 rounded-full border text-xs font-medium transition-colors cursor-pointer {isDark
											? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
											: isWa
												? 'border-black/10 bg-white text-[#111b21] hover:bg-slate-50'
												: 'border-border bg-card hover:bg-accent text-foreground'}"
									>
										{starter}
									</button>
								{/each}
							</div>
						{/if}
					</div>

					<!-- Sandbox Composer -->
					<form onsubmit={sendSandbox} class="p-3 border-t shrink-0 space-y-1.5 {isWa
						? 'bg-[#f0f2f5] border-black/5'
						: (isIg || isIm)
							? 'bg-white border-slate-200'
							: isDark
								? 'border-slate-700/60 bg-[#0f172a]'
								: 'border-border bg-card'}">
						<div class="flex items-center gap-2 {(isIg || isIm) ? 'rounded-full border border-slate-300 px-3 py-1 bg-white' : ''}">
							<Input
								bind:value={sandboxInput}
								placeholder={design.inputPlaceholder || (isIm ? 'iMessage' : isIg ? 'Message...' : isWa ? 'Message' : 'Ask a real customer question...')}
								disabled={sandboxBusy}
								class={(isIg || isIm)
									? 'border-0 bg-transparent shadow-none focus-visible:ring-0 h-8 px-1 text-slate-900'
									: isWa
										? 'rounded-full bg-white border-0 shadow-xs text-slate-900'
										: `rounded-full ${isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-muted/40 border-border/80'}`}
							/>
							<Button
								type="submit"
								disabled={sandboxBusy || !sandboxInput.trim()}
								size={isIg ? 'sm' : 'icon'}
								class="shrink-0 {isIg
									? 'bg-transparent hover:bg-transparent text-[#0095f6] font-bold px-2 h-7 shadow-none'
									: 'rounded-full text-white'}"
								style={isWa ? 'background: #00a884;' : isIm ? 'background: #007aff;' : isIg ? '' : previewFillCss}
							>
								{#if isIg}
									<span>Send</span>
								{:else}
									<Send class="size-3.5" />
								{/if}
							</Button>
						</div>
						{#if design.showPoweredBy}
							<div class="px-1 text-[10px] text-muted-foreground/80">
								{design.poweredByText || 'AI Support Assistant'}
							</div>
						{/if}
					</form>
				</Card>

				<!-- Live Mascot & Launcher Preview -->
				<Card class="p-4 bg-muted/25">
					<div class="flex items-center justify-between gap-4">
						<div class="space-y-0.5 min-w-0">
							<div class="text-xs font-semibold text-foreground">Mascot &amp; Launcher Preview</div>
							<div class="text-[11px] text-muted-foreground">
								{design.launcherAnimation === 'none' ? 'Static' : design.launcherAnimation} &bull; {design.launcherShape} &bull; {form.widgetPosition} (X: {design.offsetX}px, Y: {design.offsetY}px)
							</div>
							<div class="mt-2 flex items-center gap-2.5">
								<div class="relative w-24 h-14 rounded-lg border border-border bg-card overflow-hidden shrink-0">
									<div class="h-2.5 w-full border-b border-border/60 bg-muted/50 flex items-center gap-0.5 px-1">
										<span class="size-1 rounded-full bg-rose-400/70"></span>
										<span class="size-1 rounded-full bg-amber-400/70"></span>
										<span class="size-1 rounded-full bg-emerald-400/70"></span>
									</div>
									<span
										class="absolute size-2.5 rounded-full bg-brand shadow-xs transition-all"
										style="
											{form.widgetPosition.endsWith('-left')
												? `left: ${Math.min(72, Math.round((design.offsetX ?? 20) / 4))}px;`
												: `right: ${Math.min(72, Math.round((design.offsetX ?? 20) / 4))}px;`}
											{form.widgetPosition.startsWith('top-')
												? `top: ${Math.min(40, 12 + Math.round((design.offsetY ?? 20) / 8))}px;`
												: form.widgetPosition.startsWith('middle-')
													? `top: ${Math.min(40, Math.max(12, 26 + Math.round(((design.offsetY ?? 20) - 20) / 10)))}px;`
													: `bottom: ${Math.min(34, Math.round((design.offsetY ?? 20) / 8))}px;`}
										"
									></span>
								</div>
								{#if design.greetingBadge}
									<div class="inline-block rounded-xl border border-border bg-card px-3 py-1.5 text-[11px] font-medium text-foreground shadow-xs">
										{design.greetingBadge}
									</div>
								{/if}
							</div>
						</div>

						<div
							class="shrink-0 flex items-center justify-center preview-launcher {isStandaloneCustomMascot
								? 'bg-transparent overflow-visible'
								: 'text-white shadow-lg overflow-hidden'} {design.launcherAnimation !== 'none'
								? `anim-${design.launcherAnimation}`
								: ''}"
							style="
								height: {design.launcherSize === 'lg' ? 68 : design.launcherSize === 'sm' ? 50 : 58}px;
								width: {isStandaloneCustomMascot || (design.launcherShape === 'pill' && design.launcherText?.trim())
									? 'auto'
									: `${design.launcherSize === 'lg' ? 68 : design.launcherSize === 'sm' ? 50 : 58}px`};
								max-width: {isStandaloneCustomMascot ? `${(design.launcherSize === 'lg' ? 68 : design.launcherSize === 'sm' ? 50 : 58) * 2.4}px` : 'none'};
								padding: {design.launcherShape === 'pill' && design.launcherText?.trim() ? '0 16px 0 10px' : '0'};
								gap: 8px;
								border-radius: {isStandaloneCustomMascot ? '0' : design.launcherShape === 'rounded' ? '18px' : '999px'};
								font-family: {previewFontCss};
								{isStandaloneCustomMascot ? '' : previewFillCss}
							"
						>
							{#if design.mascotType === 'custom' && form.logoUrl}
								<img
									src={form.logoUrl}
									alt="Mascot preview"
									class={design.launcherShape === 'pill' && design.launcherText?.trim()
										? 'h-9 w-auto max-w-14 object-contain'
										: 'h-full w-auto max-w-full object-contain drop-shadow-[0_8px_16px_rgba(15,23,42,0.22)]'}
								/>
							{:else}
								<WidgetMascot
									type={design.mascotType}
									logoUrl={form.logoUrl}
									size={design.launcherSize === 'lg' ? 34 : design.launcherSize === 'sm' ? 24 : 28}
								/>
							{/if}
							{#if design.launcherShape === 'pill' && design.launcherText?.trim()}
								<span class="text-xs font-bold whitespace-nowrap">{design.launcherText}</span>
							{/if}
						</div>
					</div>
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

<style>
	@keyframes pv-float {
		0%, 100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-5px);
		}
	}
	@keyframes pv-pulse {
		0% {
			box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.45);
		}
		70% {
			box-shadow: 0 0 0 12px rgba(59, 130, 246, 0);
		}
		100% {
			box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
		}
	}
	@keyframes pv-wiggle {
		0%, 82%, 100% {
			transform: rotate(0deg);
		}
		86% {
			transform: rotate(-9deg) scale(1.04);
		}
		90% {
			transform: rotate(9deg) scale(1.04);
		}
		94% {
			transform: rotate(-5deg);
		}
	}
	.anim-float {
		animation: pv-float 3s ease-in-out infinite;
	}
	.anim-pulse {
		animation: pv-pulse 2.2s infinite;
	}
	.anim-wiggle {
		animation: pv-wiggle 4.2s ease-in-out infinite;
	}
</style>
