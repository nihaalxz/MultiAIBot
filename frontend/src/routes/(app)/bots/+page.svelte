<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import {
		API_BASE,
		apiFetch,
		currentUser,
		type BotConfig,
		type BotWidgetDesign,
		type ChannelConnectionDto,
		type ChannelTestResultDto
	} from '$lib/api';
	import WidgetMascot from '$lib/components/WidgetMascot.svelte';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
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
	import { Slider } from '$lib/components/ui/slider';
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
		AlertCircle,
		MapPin,
		SlidersHorizontal,
		Pause,
		Play,
		MessageCircle,
		RefreshCw,
		PlugZap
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
		offsetY: 20,
		customX: 92,
		customY: 88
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
	let draggingPlacement = $state(false);
	let mascotFileInput = $state<HTMLInputElement | null>(null);
	let pausePreviewAnim = $state(false);

	interface ChannelFormState {
		id: string | null;
		externalAccountId: string;
		displayHandle: string;
		accessToken: string;
		appSecret: string;
		verifyToken: string;
		isActive: boolean;
		hasAccessToken: boolean;
		hasAppSecret: boolean;
		lastInboundAtUtc: string | null;
		lastError: string | null;
		saving: boolean;
		testing: boolean;
		statusMsg: string;
		statusErr: boolean;
	}

	const emptyChannelForm = (): ChannelFormState => ({
		id: null,
		externalAccountId: '',
		displayHandle: '',
		accessToken: '',
		appSecret: '',
		verifyToken: '',
		isActive: true,
		hasAccessToken: false,
		hasAppSecret: false,
		lastInboundAtUtc: null,
		lastError: null,
		saving: false,
		testing: false,
		statusMsg: '',
		statusErr: false
	});

	let channelForms = $state<{ WhatsApp: ChannelFormState; Instagram: ChannelFormState }>({
		WhatsApp: emptyChannelForm(),
		Instagram: emptyChannelForm()
	});
	let copiedWebhook = $state<string | null>(null);

	function updateCustomPlacementFromPointer(e: PointerEvent) {
		const el = e.currentTarget as HTMLElement | null;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100)));
		const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100)));
		design.customX = x;
		design.customY = y;
	}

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
		void loadChannels(b.id);
	}

	async function loadChannels(botId: string) {
		channelForms = {
			WhatsApp: emptyChannelForm(),
			Instagram: emptyChannelForm()
		};
		try {
			const list = await apiFetch<ChannelConnectionDto[]>(`/api/channels/bot/${botId}`);
			if (selectedId !== botId) return;
			for (const c of list) {
				channelForms[c.channel] = {
					id: c.id,
					externalAccountId: c.externalAccountId,
					displayHandle: c.displayHandle || '',
					accessToken: '',
					appSecret: '',
					verifyToken: c.verifyToken,
					isActive: c.isActive,
					hasAccessToken: c.hasAccessToken,
					hasAppSecret: c.hasAppSecret,
					lastInboundAtUtc: c.lastInboundAtUtc,
					lastError: c.lastError,
					saving: false,
					testing: false,
					statusMsg: '',
					statusErr: false
				};
			}
		} catch {
			// Ignore if channels fail to load
		}
	}

	async function saveChannel(channel: 'WhatsApp' | 'Instagram') {
		if (!form) return;
		const st = channelForms[channel];
		st.saving = true;
		st.statusMsg = '';
		st.statusErr = false;
		try {
			const saved = await apiFetch<ChannelConnectionDto>('/api/channels', {
				method: 'POST',
				body: JSON.stringify({
					botConfigId: form.id,
					channel,
					externalAccountId: st.externalAccountId,
					displayHandle: st.displayHandle || null,
					accessToken: st.accessToken || null,
					appSecret: st.appSecret || null,
					verifyToken: st.verifyToken || null,
					isActive: st.isActive
				})
			});
			st.id = saved.id;
			st.externalAccountId = saved.externalAccountId;
			st.displayHandle = saved.displayHandle || '';
			st.verifyToken = saved.verifyToken;
			st.isActive = saved.isActive;
			st.hasAccessToken = saved.hasAccessToken;
			st.hasAppSecret = saved.hasAppSecret;
			st.lastInboundAtUtc = saved.lastInboundAtUtc;
			st.lastError = saved.lastError;
			st.accessToken = '';
			st.appSecret = '';
			st.statusMsg = `${channel} channel saved.`;
		} catch (err: any) {
			st.statusErr = true;
			st.statusMsg = err?.message || `Failed to save ${channel} channel.`;
		} finally {
			st.saving = false;
		}
	}

	async function testChannel(channel: 'WhatsApp' | 'Instagram') {
		const st = channelForms[channel];
		if (!st.id) return;
		st.testing = true;
		st.statusMsg = '';
		st.statusErr = false;
		try {
			const res = await apiFetch<ChannelTestResultDto>(`/api/channels/${st.id}/test`, { method: 'POST' });
			st.statusErr = !res.success;
			st.statusMsg = res.verifiedAccountName ? `${res.message} (${res.verifiedAccountName})` : res.message;
			st.lastError = res.success ? null : res.message;
		} catch (err: any) {
			st.statusErr = true;
			st.statusMsg = err?.message || 'Connection test failed.';
		} finally {
			st.testing = false;
		}
	}

	async function rotateVerifyToken(channel: 'WhatsApp' | 'Instagram') {
		const st = channelForms[channel];
		if (!st.id) return;
		try {
			const updated = await apiFetch<ChannelConnectionDto>(`/api/channels/${st.id}/rotate-verify-token`, {
				method: 'POST'
			});
			st.verifyToken = updated.verifyToken;
			st.statusErr = false;
			st.statusMsg = 'Verify token rotated.';
		} catch (err: any) {
			st.statusErr = true;
			st.statusMsg = err?.message || 'Failed to rotate verify token.';
		}
	}

	async function disconnectChannel(channel: 'WhatsApp' | 'Instagram') {
		const st = channelForms[channel];
		if (!st.id) return;
		try {
			await apiFetch(`/api/channels/${st.id}`, { method: 'DELETE' });
			channelForms[channel] = emptyChannelForm();
		} catch (err: any) {
			st.statusErr = true;
			st.statusMsg = err?.message || 'Failed to disconnect channel.';
		}
	}

	function copyChannelText(key: string, val: string) {
		navigator.clipboard?.writeText(val);
		copiedWebhook = key;
		setTimeout(() => {
			if (copiedWebhook === key) copiedWebhook = null;
		}, 1800);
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
						customX: Math.min(100, Math.max(0, Number(design.customX ?? 92))),
						customY: Math.min(100, Math.max(0, Number(design.customY ?? 88))),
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
			<h1 class="text-2xl font-semibold tracking-tight text-foreground">Configure Chatbot</h1>
			<p class="text-[13px] text-muted-foreground">
				Customize how your chatbot looks, speaks, and sits on your website.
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
	<Card class="bg-card">
		<CardContent class="py-4 px-5">
			<div class="grid grid-cols-1 gap-4 items-end {isSuperAdmin && tenants.length > 0 ? 'md:grid-cols-12' : 'md:grid-cols-1'}">
				{#if isSuperAdmin && tenants.length > 0}
					<div class="md:col-span-5 flex flex-col gap-1.5">
						<Label for="sel-tenant" class="inline-flex items-center gap-1.5 text-muted-foreground">
							<Building2 class="size-3.5" />
							<span>Client Workspace</span>
						</Label>
						<Select
							id="sel-tenant"
							bind:value={selectedTenantId}
							options={tenants.map((t) => ({ value: t.id, label: `${t.name} (${t.planTier})` }))}
							onValueChange={() => {
								selectedId = '';
								msg = '';
								loadBots();
							}}
						/>
					</div>
				{/if}

				<div class="{isSuperAdmin && tenants.length > 0 ? 'md:col-span-5' : ''} flex flex-col gap-1.5">
					<Label for="sel-bot" class="inline-flex items-center gap-1.5 text-muted-foreground">
						<Bot class="size-3.5" />
						<span>Selected Chatbot</span>
					</Label>
					<Select
						id="sel-bot"
						bind:value={selectedId}
						disabled={bots.length === 0}
						placeholder="No bots in this workspace"
						options={bots.map((b) => ({ value: b.id, label: `${b.name} • ${b.publicWidgetKey}` }))}
						onValueChange={() => {
							msg = '';
							const found = bots.find((b) => b.id === selectedId);
							if (found) selectBot(found);
						}}
					/>
				</div>

				{#if isSuperAdmin && selectedTenantId}
					<div class="md:col-span-2 flex justify-start md:justify-end">
						<Button
							href="/tenants/{selectedTenantId}?tab=ai"
							variant="outline"
							size="sm"
							class="w-full md:w-auto h-9 text-xs"
						>
							<Cpu class="size-3.5" />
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
					<Alert variant="destructive">
						<AlertCircle />
						<AlertDescription>{createErr}</AlertDescription>
					</Alert>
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
						<CardHeader class="pb-4 border-b border-border space-y-3">
							<div class="flex flex-wrap items-center justify-between gap-3">
								<div>
									<CardTitle>{form.name}</CardTitle>
									<CardDescription>
										{form.companyName} &bull; {form.chatModelName}
									</CardDescription>
								</div>

								<Button type="submit" disabled={saving} size="sm" class="shrink-0">
									{#if saving}
										<Loader2 class="size-3.5 animate-spin" />
										<span>Saving...</span>
									{:else}
										<span>Save Changes</span>
									{/if}
								</Button>
							</div>

							<TabsList class="w-full justify-start overflow-x-auto h-auto p-1 flex-wrap sm:flex-nowrap">
								<TabsTrigger value="appearance" class="gap-1.5 text-xs">
									<SlidersHorizontal class="size-3.5" />
									<span>Basics</span>
								</TabsTrigger>
								<TabsTrigger value="style" class="gap-1.5 text-xs">
									<Palette class="size-3.5" />
									<span>Style &amp; Colors</span>
								</TabsTrigger>
								<TabsTrigger value="design" class="gap-1.5 text-xs">
									<MapPin class="size-3.5" />
									<span>Mascot &amp; Placement</span>
								</TabsTrigger>
								<TabsTrigger value="prompts" class="gap-1.5 text-xs">
									<Sparkles class="size-3.5" />
									<span>Prompts</span>
								</TabsTrigger>
								<TabsTrigger value="install" class="gap-1.5 text-xs">
									<Code2 class="size-3.5" />
									<span>Install &amp; CORS</span>
								</TabsTrigger>
								<TabsTrigger value="channels" class="gap-1.5 text-xs">
									<MessageCircle class="size-3.5" />
									<span>Channels</span>
								</TabsTrigger>
							</TabsList>
						</CardHeader>

						<CardContent class="pt-5 space-y-5">
							{#if msg}
								<Alert variant={msgError ? 'destructive' : 'success'}>
									{#if msgError}
										<AlertCircle />
									{:else}
										<CheckCircle2 />
									{/if}
									<AlertDescription>{msg}</AlertDescription>
								</Alert>
							{/if}

							<!-- Tab 1: Basics & Quick Overview -->
							<TabsContent value="appearance" class="space-y-5 mt-0">
								<div class="space-y-4">
									<div>
										<h3 class="text-xs font-semibold text-foreground">Bot Identity &amp; Support Channels</h3>
										<p class="text-xs text-muted-foreground">Public display details and direct human contact handoff.</p>
									</div>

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
											<Label for="bot-wa">WhatsApp Handoff</Label>
											<Input id="bot-wa" bind:value={form.whatsAppNumber} placeholder="+973..." />
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-email">Support Email</Label>
											<Input id="bot-email" type="email" bind:value={form.supportEmail} placeholder="support@company.com" />
										</div>
									</div>
								</div>

								<Separator />

								<div class="flex items-center justify-between gap-4 py-1">
									<div class="space-y-0.5">
										<Label for="bot-active" class="text-[13px] font-medium cursor-pointer">
											Chatbot Active
										</Label>
										<p class="text-xs text-muted-foreground">
											Disable to temporarily hide responses on client websites.
										</p>
									</div>
									<Switch id="bot-active" bind:checked={form.isActive} />
								</div>
							</TabsContent>

							<!-- Tab 2: Style, Colors & Typography -->
							<TabsContent value="style" class="space-y-5 mt-0">
								<!-- Messenger App Style -->
								<div class="space-y-3">
									<div>
										<h3 class="text-xs font-semibold text-foreground">Messenger Style Preset</h3>
										<p class="text-xs text-muted-foreground">Pick a chat app layout or use your own brand colors.</p>
									</div>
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
													: 'border-border bg-card hover:bg-accent/50 text-muted-foreground'}"
											>
												<span class="size-7 rounded-full shrink-0 {styleOpt.swatch}"></span>
												<span class="min-w-0">
													<span class="block text-xs font-semibold text-foreground truncate">{styleOpt.label}</span>
													<span class="block text-[11px] text-muted-foreground truncate">{styleOpt.sub}</span>
												</span>
											</button>
										{/each}
									</div>
								</div>

								<Separator />

								<!-- Brand Colors & Fill -->
								<div class="space-y-3.5">
									<div>
										<h3 class="text-xs font-semibold text-foreground">Brand Colors &amp; Gradient</h3>
										<p class="text-xs text-muted-foreground">Used for Crisp/Glass/Dark themes and launcher accents.</p>
									</div>
									<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
										<div class="flex flex-col gap-1.5">
											<Label for="bot-color">Primary</Label>
											<div class="flex items-center gap-2">
												<input
													id="bot-color"
													type="color"
													bind:value={form.primaryColor}
													class="h-9 w-10 shrink-0 rounded-xl border border-input bg-card p-1 cursor-pointer"
												/>
												<Input bind:value={form.primaryColor} class="font-mono text-xs" />
											</div>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-accent">Accent</Label>
											<div class="flex items-center gap-2">
												<input
													id="bot-accent"
													type="color"
													bind:value={design.accentColor}
													class="h-9 w-10 shrink-0 rounded-xl border border-input bg-card p-1 cursor-pointer"
												/>
												<Input bind:value={design.accentColor} class="font-mono text-xs" />
											</div>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-hstyle">Fill Mode</Label>
											<Select
												id="bot-hstyle"
												bind:value={design.headerStyle}
												options={[
													{ value: 'gradient', label: 'Gradient' },
													{ value: 'solid', label: 'Solid' }
												]}
											/>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-gangle">Angle</Label>
											<Select
												id="bot-gangle"
												value={String(design.gradientAngle)}
												disabled={design.headerStyle !== 'gradient'}
												options={[
													{ value: '90', label: '90° (L→R)' },
													{ value: '135', label: '135° (Diag)' },
													{ value: '180', label: '180° (T→B)' },
													{ value: '45', label: '45° (Rev)' }
												]}
												onValueChange={(val) => {
													design.gradientAngle = Number(val);
												}}
											/>
										</div>
									</div>
								</div>

								<Separator />

								<!-- Layout, Bubbles & Typography -->
								<div class="space-y-3.5">
									<div>
										<h3 class="text-xs font-semibold text-foreground">Chat Window &amp; Typography</h3>
										<p class="text-xs text-muted-foreground">Customize panel size, rounded corners, wallpaper, and Google Font.</p>
									</div>

									<div class="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
										<div class="flex flex-col gap-1.5">
											<Label for="bot-pwidth">Width</Label>
											<Select
												id="bot-pwidth"
												bind:value={design.panelWidth}
												options={[
													{ value: 'compact', label: 'Compact (355px)' },
													{ value: 'standard', label: 'Standard (390px)' },
													{ value: 'wide', label: 'Wide (435px)' }
												]}
											/>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-bshape">Bubbles</Label>
											<Select
												id="bot-bshape"
												bind:value={design.bubbleStyle}
												options={[
													{ value: 'rounded', label: 'Rounded' },
													{ value: 'pill', label: 'Soft Pill' },
													{ value: 'sharp', label: 'Crisp Sharp' }
												]}
											/>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-wall">Wallpaper</Label>
											<Select
												id="bot-wall"
												bind:value={design.chatWallpaper}
												options={[
													{ value: 'clean', label: 'Clean Solid' },
													{ value: 'dots', label: 'Subtle Dots' },
													{ value: 'mesh', label: 'Color Mesh' },
													{ value: 'gradient', label: 'Tint Gradient' }
												]}
											/>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-rad">Radius ({design.borderRadius}px)</Label>
											<Slider id="bot-rad" min={8} max={28} bind:value={design.borderRadius} class="py-3" />
										</div>
									</div>

									<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
										<div class="flex flex-col gap-1.5 sm:col-span-2">
											<Label for="bot-font">Widget Font (Google Fonts)</Label>
											<Select id="bot-font" bind:value={design.fontFamily} options={fontPresets} />
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-fsize">Text Size</Label>
											<Select
												id="bot-fsize"
												bind:value={design.fontSize}
												options={[
													{ value: 'sm', label: 'Compact (12px)' },
													{ value: 'md', label: 'Balanced (13px)' },
													{ value: 'lg', label: 'Large (14px)' }
												]}
											/>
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
								</div>

								<Separator />

								<!-- Labels & Toggles -->
								<div class="space-y-3.5">
									<div>
										<h3 class="text-xs font-semibold text-foreground">Labels &amp; Widget Controls</h3>
										<p class="text-xs text-muted-foreground">Customize header/input text and toggle citations or feedback buttons.</p>
									</div>

									<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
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

									<div class="space-y-3 pt-1">
										<div class="flex items-center justify-between gap-4">
											<div class="space-y-0.5">
												<Label for="bot-powered" class="text-[13px] font-medium cursor-pointer">
													Show Footer Label
												</Label>
												<p class="text-xs text-muted-foreground">
													Display brand caption beneath the input box.
												</p>
											</div>
											<Switch id="bot-powered" bind:checked={design.showPoweredBy} />
										</div>

										<div class="flex items-center justify-between gap-4">
											<div class="space-y-0.5">
												<Label for="bot-cites" class="text-[13px] font-medium cursor-pointer">
													Show Source Citations
												</Label>
												<p class="text-xs text-muted-foreground">
													Display clickable source links below AI replies.
												</p>
											</div>
											<Switch id="bot-cites" bind:checked={design.showCitations} />
										</div>

										<div class="flex items-center justify-between gap-4">
											<div class="space-y-0.5">
												<Label for="bot-fb" class="text-[13px] font-medium cursor-pointer">
													Show Thumbs Feedback
												</Label>
												<p class="text-xs text-muted-foreground">
													Allow visitors to rate replies with thumbs up or down.
												</p>
											</div>
											<Switch id="bot-fb" bind:checked={design.showFeedback} />
										</div>
									</div>
								</div>
							</TabsContent>

							<!-- Tab 3: Mascot, Launcher & Placement -->
							<TabsContent value="design" class="space-y-5 mt-0">
								<!-- Mascot Avatar & Upload -->
								<div class="space-y-3.5">
									<div>
										<h3 class="text-xs font-semibold text-foreground">Mascot &amp; Brand Logo</h3>
										<p class="text-xs text-muted-foreground">Pick an animated mascot or upload/paste your transparent PNG logo.</p>
									</div>

									<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
										{#each mascotPresets as preset}
											<button
												type="button"
												onclick={() => (design.mascotType = preset.value)}
												class="flex items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs font-medium transition-all cursor-pointer {design.mascotType === preset.value
													? 'border-brand bg-brand/8 ring-2 ring-brand/20 text-foreground'
													: 'border-border bg-card hover:bg-accent/50 text-muted-foreground'}"
											>
												<div
													class="size-9 rounded-lg flex items-center justify-center shrink-0 overflow-hidden {preset.value === 'custom' && form.logoUrl
														? 'bg-transparent text-foreground p-0.5'
														: 'text-white'}"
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

									<div class="space-y-2.5 pt-1" onpaste={handleMascotPaste}>
										<div class="flex flex-wrap items-center justify-between gap-2">
											<div>
												<Label for="bot-logo" class="text-xs font-medium text-foreground">Custom PNG / SVG / GIF URL or Upload</Label>
												<p class="text-xs text-muted-foreground">Transparent PNGs render without a background box and scale proportionally.</p>
											</div>
											<div class="flex items-center gap-2">
												<input
													bind:this={mascotFileInput}
													type="file"
													accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
													onchange={handleMascotUpload}
													class="hidden"
												/>
												<Button
													type="button"
													variant="outline"
													size="sm"
													onclick={() => mascotFileInput?.click()}
													class="h-8 text-xs"
												>
													<Upload class="size-3.5" />
													<span>Upload Image</span>
												</Button>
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
											placeholder="https://example.com/logo.png (or Upload / Ctrl+V paste)"
											class="font-mono text-xs"
										/>
									</div>
								</div>

								<Separator />

								<!-- Launcher Animation, Shape & Callout -->
								<div class="space-y-3.5">
									<div>
										<h3 class="text-xs font-semibold text-foreground">Floating Launcher Button</h3>
										<p class="text-xs text-muted-foreground">Adjust idle animation, shape, size, and greeting callout badge.</p>
									</div>

									<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
										<div class="flex flex-col gap-1.5">
											<Label for="bot-anim">Animation</Label>
											<Select
												id="bot-anim"
												bind:value={design.launcherAnimation}
												options={[
													{ value: 'float', label: 'Gentle Float' },
													{ value: 'pulse', label: 'Attention Pulse' },
													{ value: 'wiggle', label: 'Playful Wave' },
													{ value: 'none', label: 'Static (None)' }
												]}
											/>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-shape">Shape</Label>
											<Select
												id="bot-shape"
												bind:value={design.launcherShape}
												options={[
													{ value: 'circle', label: 'Circle' },
													{ value: 'rounded', label: 'Rounded Square' },
													{ value: 'pill', label: 'Pill with Label' }
												]}
											/>
										</div>
										<div class="flex flex-col gap-1.5">
											<Label for="bot-size">Size</Label>
											<Select
												id="bot-size"
												bind:value={design.launcherSize}
												options={[
													{ value: 'sm', label: 'Compact (50px)' },
													{ value: 'md', label: 'Standard (58px)' },
													{ value: 'lg', label: 'Large (68px)' }
												]}
											/>
										</div>
									</div>

									<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
										<div class="flex flex-col gap-1.5">
											<Label for="bot-ltext">Pill Label (for Pill shape)</Label>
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
								</div>

								<Separator />

								<!-- Screen Placement (Single Clean Home) -->
								<div class="space-y-3.5">
									<div class="flex flex-wrap items-center justify-between gap-2">
										<div>
											<h3 class="text-xs font-semibold text-foreground">Screen Placement</h3>
											<p class="text-xs text-muted-foreground">Choose an anchor edge with pixel offsets, or pick Custom to drag anywhere on screen.</p>
										</div>
										{#if form.widgetPosition !== 'custom'}
											<div class="flex flex-wrap gap-1.5">
												<Button
													type="button"
													variant="outline"
													size="sm"
													onclick={() => { design.offsetX = 20; design.offsetY = 20; }}
													class="h-7 px-2 text-xs"
												>
													Default (20, 20)
												</Button>
												<Button
													type="button"
													variant="outline"
													size="sm"
													onclick={() => { design.offsetX = 20; design.offsetY = 92; }}
													class="h-7 px-2 text-xs"
												>
													Above (+92px Y)
												</Button>
												<Button
													type="button"
													variant="outline"
													size="sm"
													onclick={() => { design.offsetX = 155; design.offsetY = 20; }}
													class="h-7 px-2 text-xs"
												>
													Beside (+155px X)
												</Button>
											</div>
										{/if}
									</div>

									<div class="grid grid-cols-3 sm:grid-cols-7 gap-1.5">
										{#each [
											{ value: 'top-left', label: 'Top Left' },
											{ value: 'top-right', label: 'Top Right' },
											{ value: 'middle-left', label: 'Mid Left' },
											{ value: 'middle-right', label: 'Mid Right' },
											{ value: 'bottom-left', label: 'Bot Left' },
											{ value: 'bottom-right', label: 'Bot Right' },
											{ value: 'custom', label: 'Custom' }
										] as anchor}
											<button
												type="button"
												onclick={() => {
													if (form) form.widgetPosition = anchor.value as BotConfig['widgetPosition'];
												}}
												class="rounded-lg border px-2 py-1.5 text-xs font-medium transition-all cursor-pointer {form.widgetPosition === anchor.value
													? 'border-brand bg-brand/10 text-foreground ring-1 ring-brand/30'
													: 'border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/40'}"
											>
												{anchor.label}
											</button>
										{/each}
									</div>

									{#if form.widgetPosition === 'custom'}
										<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
											<div
												role="slider"
												tabindex="0"
												aria-label="Custom widget placement pad"
												aria-valuemin={0}
												aria-valuemax={100}
												aria-valuenow={design.customX}
												onpointerdown={(e) => {
													draggingPlacement = true;
													(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
													updateCustomPlacementFromPointer(e);
												}}
												onpointermove={(e) => {
													if (draggingPlacement) updateCustomPlacementFromPointer(e);
												}}
												onpointerup={() => (draggingPlacement = false)}
												onpointercancel={() => (draggingPlacement = false)}
												class="relative h-32 w-full rounded-xl border border-border bg-muted/20 cursor-crosshair select-none overflow-hidden touch-none"
											>
												<div class="absolute inset-x-0 top-1/2 h-px bg-border/60 pointer-events-none"></div>
												<div class="absolute inset-y-0 left-1/2 w-px bg-border/60 pointer-events-none"></div>
												<span class="absolute top-1.5 left-2 text-[11px] text-muted-foreground pointer-events-none">Click or drag anywhere</span>
												<div
													class="absolute size-6 rounded-full border-2 border-white bg-brand flex items-center justify-center text-[10px] font-semibold text-white pointer-events-none -translate-x-1/2 -translate-y-1/2"
													style="left: {design.customX}%; top: {Math.max(12, Math.min(90, design.customY))}%;"
												>
													Bot
												</div>
											</div>

											<div class="space-y-3">
												<div class="space-y-1">
													<div class="flex items-center justify-between gap-2">
														<Label for="bot-cx" class="text-xs">Horizontal X (0–100%)</Label>
														<div class="flex items-center gap-1">
															<Input id="bot-cx" type="number" min={0} max={100} bind:value={design.customX} class="h-7 w-16 px-2 text-xs text-right tabular-nums" />
															<span class="text-xs text-muted-foreground">%</span>
														</div>
													</div>
													<Slider min={0} max={100} bind:value={design.customX} aria-label="Horizontal X percentage" />
												</div>
												<div class="space-y-1">
													<div class="flex items-center justify-between gap-2">
														<Label for="bot-cy" class="text-xs">Vertical Y (0–100%)</Label>
														<div class="flex items-center gap-1">
															<Input id="bot-cy" type="number" min={0} max={100} bind:value={design.customY} class="h-7 w-16 px-2 text-xs text-right tabular-nums" />
															<span class="text-xs text-muted-foreground">%</span>
														</div>
													</div>
													<Slider min={0} max={100} bind:value={design.customY} aria-label="Vertical Y percentage" />
												</div>
											</div>
										</div>
									{:else}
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
															class="h-7 w-16 px-2 text-xs text-right tabular-nums"
														/>
														<span class="text-xs text-muted-foreground">px</span>
													</div>
												</div>
												<Slider min={0} max={320} bind:value={design.offsetX} aria-label="Horizontal edge offset" />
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
															class="h-7 w-16 px-2 text-xs text-right tabular-nums"
														/>
														<span class="text-xs text-muted-foreground">px</span>
													</div>
												</div>
												<Slider min={0} max={320} bind:value={design.offsetY} aria-label="Vertical edge offset" />
											</div>
										</div>
									{/if}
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

							<!-- Tab 6: Omnichannel Messaging (WhatsApp Cloud API & Instagram DM) -->
							<TabsContent value="channels" class="space-y-4 mt-0">
								<p class="text-xs text-muted-foreground leading-relaxed">
									Connect Meta WhatsApp Cloud API or Instagram Messaging to route DMs through this bot's FAQ, semantic cache, RAG knowledge base, and Inbox human takeover.
								</p>

								{#each (['WhatsApp', 'Instagram'] as const) as channel}
									{@const ch = channelForms[channel]}
									{@const webhookUrl = ch.id ? `${API_BASE}/api/webhooks/meta/${ch.id}` : `${API_BASE}/api/webhooks/meta`}
									<div class="rounded-xl border border-border bg-muted/15 p-4 space-y-4">
										<div class="flex flex-wrap items-center justify-between gap-2">
											<div>
												<div class="text-sm font-semibold text-foreground">
													{channel === 'WhatsApp' ? 'WhatsApp Cloud API' : 'Instagram DM'}
												</div>
												<div class="text-xs text-muted-foreground">
													{channel === 'WhatsApp'
														? 'Official Meta Graph API webhook for WhatsApp Business numbers.'
														: 'Official Meta Messaging API for Instagram Professional accounts.'}
												</div>
											</div>
											{#if ch.id && ch.isActive}
												<Badge variant="success">Connected</Badge>
											{:else if ch.id}
												<Badge variant="secondary">Paused</Badge>
											{:else}
												<Badge variant="outline">Not configured</Badge>
											{/if}
										</div>

										{#if ch.statusMsg}
											<Alert variant={ch.statusErr ? 'destructive' : 'success'}>
												{#if ch.statusErr}
													<AlertCircle />
												{:else}
													<CheckCircle2 />
												{/if}
												<AlertDescription>{ch.statusMsg}</AlertDescription>
											</Alert>
										{/if}

										{#if ch.lastError && !ch.statusMsg}
											<Alert variant="destructive">
												<AlertCircle />
												<AlertDescription>Last delivery error: {ch.lastError}</AlertDescription>
											</Alert>
										{/if}

										<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div class="flex flex-col gap-1.5">
												<Label for={`ch-acc-${channel}`}>
													{channel === 'WhatsApp' ? 'Phone Number ID *' : 'Instagram Account ID *'}
												</Label>
												<Input
													id={`ch-acc-${channel}`}
													bind:value={ch.externalAccountId}
													placeholder={channel === 'WhatsApp' ? 'e.g. 104928374651234' : 'e.g. 17841400123456789'}
													class="font-mono text-xs"
												/>
											</div>
											<div class="flex flex-col gap-1.5">
												<Label for={`ch-handle-${channel}`}>
													{channel === 'WhatsApp' ? 'Display Phone Number' : 'Instagram Handle'}
												</Label>
												<Input
													id={`ch-handle-${channel}`}
													bind:value={ch.displayHandle}
													placeholder={channel === 'WhatsApp' ? '+973 3300 1122' : '@texastravels.bh'}
												/>
											</div>
										</div>

										<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div class="flex flex-col gap-1.5">
												<Label for={`ch-token-${channel}`}>
													Meta Graph Access Token {ch.hasAccessToken ? '(stored)' : '*'}
												</Label>
												<Input
													id={`ch-token-${channel}`}
													type="password"
													bind:value={ch.accessToken}
													placeholder={ch.hasAccessToken ? '•••••••••••••••• (leave blank to keep)' : 'EAAG...'}
													class="font-mono text-xs"
												/>
											</div>
											<div class="flex flex-col gap-1.5">
												<Label for={`ch-secret-${channel}`}>
													App Secret {ch.hasAppSecret ? '(stored)' : '(optional)'}
												</Label>
												<Input
													id={`ch-secret-${channel}`}
													type="password"
													bind:value={ch.appSecret}
													placeholder={ch.hasAppSecret ? '•••••••••••••••• (leave blank to keep)' : 'For X-Hub-Signature-256 check'}
													class="font-mono text-xs"
												/>
											</div>
										</div>

										<div class="space-y-2 rounded-lg border border-border/80 bg-card p-3 text-xs">
											<div class="flex items-center justify-between gap-2">
												<div class="min-w-0">
													<span class="text-muted-foreground">Callback URL:</span>
													<code class="ml-1.5 font-mono text-foreground break-all">{webhookUrl}</code>
												</div>
												<Button
													type="button"
													variant="ghost"
													size="sm"
													onclick={() => copyChannelText(`url-${channel}`, webhookUrl)}
													class="h-7 px-2 text-xs shrink-0"
												>
													{#if copiedWebhook === `url-${channel}`}
														<Check class="size-3.5 text-emerald" />
														<span>Copied</span>
													{:else}
														<Copy class="size-3.5" />
														<span>Copy</span>
													{/if}
												</Button>
											</div>

											{#if ch.id}
												<div class="flex items-center justify-between gap-2 pt-1.5 border-t border-border/60">
													<div class="min-w-0">
														<span class="text-muted-foreground">Verify Token:</span>
														<code class="ml-1.5 font-mono text-foreground">{ch.verifyToken}</code>
													</div>
													<div class="flex items-center gap-1 shrink-0">
														<Button
															type="button"
															variant="ghost"
															size="sm"
															onclick={() => copyChannelText(`vt-${channel}`, ch.verifyToken)}
															class="h-7 px-2 text-xs"
														>
															{#if copiedWebhook === `vt-${channel}`}
																<Check class="size-3.5 text-emerald" />
																<span>Copied</span>
															{:else}
																<Copy class="size-3.5" />
																<span>Copy</span>
															{/if}
														</Button>
														<Button
															type="button"
															variant="ghost"
															size="sm"
															onclick={() => rotateVerifyToken(channel)}
															title="Rotate verify token"
															class="h-7 px-2 text-xs"
														>
															<RefreshCw class="size-3.5" />
														</Button>
													</div>
												</div>
											{/if}
										</div>

										<div class="flex flex-wrap items-center justify-between gap-3 pt-1">
											<label class="flex items-center gap-2 text-xs text-foreground cursor-pointer">
												<Switch bind:checked={ch.isActive} />
												<span>Channel active</span>
											</label>

											<div class="flex flex-wrap items-center gap-2">
												{#if ch.id}
													<Button
														type="button"
														variant="outline"
														size="sm"
														disabled={ch.testing}
														onclick={() => testChannel(channel)}
													>
														{#if ch.testing}
															<Loader2 class="size-3.5 animate-spin" />
															<span>Testing...</span>
														{:else}
															<PlugZap class="size-3.5" />
															<span>Test Connection</span>
														{/if}
													</Button>
													<Button
														type="button"
														variant="ghost"
														size="sm"
														onclick={() => disconnectChannel(channel)}
														class="text-destructive hover:text-destructive"
													>
														<Trash2 class="size-3.5" />
														<span>Disconnect</span>
													</Button>
												{/if}
												<Button
													type="button"
													size="sm"
													disabled={ch.saving || !ch.externalAccountId.trim()}
													onclick={() => saveChannel(channel)}
												>
													{#if ch.saving}
														<Loader2 class="size-3.5 animate-spin" />
														<span>Saving...</span>
													{:else}
														<span>Save {channel}</span>
													{/if}
												</Button>
											</div>
										</div>
									</div>
								{/each}
							</TabsContent>

							<div class="pt-3 flex items-center justify-between gap-3 border-t border-border">
								<span class="text-xs text-muted-foreground">
									Changes apply to both Live Sandbox and embedded widgets. Save above when done.
								</span>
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
											: 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50'}"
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
							<div class="px-1 text-[11px] {isDark ? 'text-slate-400' : 'text-slate-500'}">
								{design.poweredByText || 'AI Support Assistant'}
							</div>
						{/if}
					</form>
				</Card>

				<!-- Live Mascot & Launcher Preview -->
				<Card class="p-4">
					<div class="flex items-center justify-between gap-4">
						<div class="space-y-1 min-w-0">
							<div class="flex items-center gap-2">
								<span class="text-xs font-semibold text-foreground">Mascot &amp; Launcher Preview</span>
								{#if design.launcherAnimation !== 'none'}
									<Button
										type="button"
										variant="ghost"
										size="sm"
										onclick={() => (pausePreviewAnim = !pausePreviewAnim)}
										class="h-6 px-2 text-xs"
										aria-label={pausePreviewAnim ? 'Play launcher animation' : 'Pause launcher animation'}
									>
										{#if pausePreviewAnim}
											<Play class="size-3" />
											<span>Play</span>
										{:else}
											<Pause class="size-3" />
											<span>Pause</span>
										{/if}
									</Button>
								{/if}
							</div>
							<div class="text-xs text-muted-foreground">
								{design.launcherAnimation === 'none' ? 'Static' : design.launcherAnimation} &bull; {design.launcherShape} &bull; {form.widgetPosition === 'custom' ? `custom (${design.customX}%, ${design.customY}%)` : `${form.widgetPosition} (${design.offsetX}px, ${design.offsetY}px)`}
							</div>
							<div class="pt-1 flex items-center gap-2.5">
								<div class="relative w-24 h-14 rounded-lg border border-border bg-muted/20 overflow-hidden shrink-0">
									<div class="absolute inset-x-0 top-1/2 h-px bg-border/50"></div>
									<div class="absolute inset-y-0 left-1/2 w-px bg-border/50"></div>
									{#if form.widgetPosition === 'custom'}
										<span
											class="absolute size-2.5 rounded-full bg-brand transition-all -translate-x-1/2 -translate-y-1/2"
											style="left: {Math.min(92, Math.max(8, design.customX ?? 92))}%; top: {Math.min(88, Math.max(12, design.customY ?? 88))}%;"
										></span>
									{:else}
										<span
											class="absolute size-2.5 rounded-full bg-brand transition-all"
											style="
												{form.widgetPosition.endsWith('-left')
													? `left: ${Math.min(72, Math.round((design.offsetX ?? 20) / 4))}px;`
													: `right: ${Math.min(72, Math.round((design.offsetX ?? 20) / 4))}px;`}
												{form.widgetPosition.startsWith('top-')
													? `top: ${Math.min(40, 4 + Math.round((design.offsetY ?? 20) / 8))}px;`
													: form.widgetPosition.startsWith('middle-')
														? `top: ${Math.min(40, Math.max(6, 24 + Math.round(((design.offsetY ?? 20) - 20) / 10)))}px;`
														: `bottom: ${Math.min(34, Math.round((design.offsetY ?? 20) / 8))}px;`}
											"
										></span>
									{/if}
								</div>
								{#if design.greetingBadge}
									<div class="inline-block rounded-lg border border-border bg-muted/30 px-2.5 py-1.5 text-xs font-medium text-foreground">
										{design.greetingBadge}
									</div>
								{/if}
							</div>
						</div>

						<div
							class="shrink-0 flex items-center justify-center preview-launcher {isStandaloneCustomMascot
								? 'bg-transparent overflow-visible'
								: 'text-white shadow-lg overflow-hidden'} {!pausePreviewAnim && design.launcherAnimation !== 'none'
								? (isStandaloneCustomMascot && design.launcherAnimation === 'pulse' ? 'anim-float' : `anim-${design.launcherAnimation}`)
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
