import { writable } from 'svelte/store';

export const API_BASE =
	(import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ||
	'http://localhost:5150';

export interface UserProfile {
	id: string;
	tenantId: string;
	tenantName: string;
	planTier: string;
	fullName: string;
	email: string;
	role: string;
	maxBots?: number;
}

export interface UserAccountDetails {
	id: string;
	tenantId: string;
	tenantName: string;
	tenantSlug: string;
	planTier: string;
	monthlyMessageQuota: number;
	maxKnowledgeSources: number;
	maxBots: number;
	messagesThisMonth: number;
	fullName: string;
	email: string;
	role: string;
	createdAtUtc: string;
}

const TOKEN_KEY = 'texas_ai_saas_token';

function loadInitialToken(): string {
	if (typeof localStorage === 'undefined') return '';
	return localStorage.getItem(TOKEN_KEY) || '';
}

export const authToken = writable<string>(loadInitialToken());
export const currentUser = writable<UserProfile | null>(null);

export function setSession(token: string, user: UserProfile) {
	if (typeof localStorage !== 'undefined') localStorage.setItem(TOKEN_KEY, token);
	authToken.set(token);
	currentUser.set(user);
}

export function clearSession() {
	if (typeof localStorage !== 'undefined') localStorage.removeItem(TOKEN_KEY);
	authToken.set('');
	currentUser.set(null);
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
	const token = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : '';
	const headers = new Headers(init.headers);
	if (token) headers.set('Authorization', `Bearer ${token}`);
	if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
		headers.set('Content-Type', 'application/json');
	}

	const resp = await fetch(`${API_BASE}${path}`, { ...init, headers });
	if (!resp.ok) {
		let msg = `Request failed (${resp.status})`;
		try {
			const data = await resp.json();
			msg = data.message || data.title || msg;
		} catch {
			// keep status text
		}
		throw new Error(msg);
	}
	if (resp.status === 204) return undefined as T;
	return resp.json();
}

export interface BotWidgetDesign {
	mascotType: 'icon' | 'custom' | 'robot' | 'spark' | 'owl' | 'fox';
	launcherAnimation: 'none' | 'float' | 'pulse' | 'wiggle';
	launcherShape: 'circle' | 'rounded' | 'pill';
	launcherSize: 'sm' | 'md' | 'lg';
	launcherText: string | null;
	greetingBadge: string | null;
	panelStyle: 'modern' | 'dark' | 'glass' | 'whatsapp' | 'instagram' | 'imessage';
	headerStyle: 'solid' | 'gradient';
	accentColor: string;
	borderRadius: number;
	showPoweredBy: boolean;
	fontFamily: string;
	customFontName: string | null;
	fontSize: 'sm' | 'md' | 'lg';
	gradientAngle: number;
	bubbleStyle: 'rounded' | 'pill' | 'sharp';
	chatWallpaper: 'clean' | 'dots' | 'mesh' | 'gradient';
	panelWidth: 'compact' | 'standard' | 'wide';
	headerSubtitle: string | null;
	inputPlaceholder: string | null;
	poweredByText: string | null;
	showCitations: boolean;
	showFeedback: boolean;
	offsetX: number;
	offsetY: number;
	customX: number;
	customY: number;
}

export interface BotConfig {
	id: string;
	tenantId: string;
	name: string;
	companyName: string;
	publicWidgetKey: string;
	welcomeMessage: string;
	fallbackMessage: string;
	systemPersona: string;
	primaryColor: string;
	widgetPosition: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'middle-right' | 'middle-left' | 'custom';
	supportRtlAuto: boolean;
	logoUrl: string | null;
	whatsAppNumber: string | null;
	supportEmail: string | null;
	allowedOrigins: string;
	starterQuestions: string[];
	chatProvider: string;
	chatModelName: string;
	embeddingModelName: string;
	providerBaseUrl: string | null;
	hasProviderApiKey: boolean;
	contextWindowTokens: number;
	maxRetrievedChunks: number;
	temperature: number;
	enableSemanticCache: boolean;
	semanticCacheThreshold: number;
	enableLeadCapture: boolean;
	isActive: boolean;
	updatedAtUtc: string;
	widgetDesign?: BotWidgetDesign | null;
}

export interface KnowledgeSource {
	id: string;
	botConfigId: string;
	sourceType: string;
	name: string;
	sourceUrl: string | null;
	fileName: string | null;
	maxCrawlPages: number;
	status: string;
	pagesIndexed: number;
	chunksCount: number;
	errorMessage: string | null;
	lastSyncedAtUtc: string | null;
	createdAtUtc: string;
}

export interface FaqEntry {
	id: string;
	botConfigId: string;
	question: string;
	answer: string;
	category: string | null;
	hitCount: number;
	isActive: boolean;
	updatedAtUtc: string;
}

export interface ConversationSummary {
	id: string;
	botConfigId: string;
	botName: string;
	visitorSessionId: string;
	visitorName: string | null;
	visitorEmail: string | null;
	visitorPhone: string | null;
	sourcePageUrl: string | null;
	channel: string;
	externalUserId: string | null;
	isHumanTakeover: boolean;
	isResolved: boolean;
	needsAttention: boolean;
	messageCount: number;
	lastMessagePreview: string | null;
	lastMessageAtUtc: string;
}

export interface ChatMessageDto {
	id: string;
	role: string;
	content: string;
	citations: { title: string; url: string | null; snippet: string }[];
	topMatchScore: number | null;
	usedCache: boolean;
	triggeredFallback: boolean;
	latencyMs: number;
	feedback: string;
	createdAtUtc: string;
	outboundDelivered?: boolean | null;
	outboundError?: string | null;
}

export interface UnansweredGap {
	messageId: string;
	conversationId: string;
	botConfigId: string;
	botName: string;
	visitorQuestion: string;
	assistantReply: string;
	topMatchScore: number | null;
	feedback: string;
	triggeredFallback: boolean;
	createdAtUtc: string;
}

export interface LeadDto {
	id: string;
	botConfigId: string;
	botName: string;
	conversationId: string | null;
	name: string;
	email: string | null;
	phone: string | null;
	requirement: string | null;
	sourcePageUrl: string | null;
	status: string;
	createdAtUtc: string;
}

export interface AnalyticsOverview {
	totalBots: number;
	totalKnowledgeSources: number;
	totalIndexedChunks: number;
	totalFaqs: number;
	totalConversations: number;
	totalMessagesThisMonth: number;
	monthlyQuota: number;
	cacheHitsThisMonth: number;
	unansweredGapsCount: number;
	leadsCaptured: number;
}

export interface ChannelConnectionDto {
	id: string;
	botConfigId: string;
	channel: 'WhatsApp' | 'Instagram';
	externalAccountId: string;
	displayHandle: string | null;
	hasAccessToken: boolean;
	hasAppSecret: boolean;
	verifyToken: string;
	isActive: boolean;
	lastInboundAtUtc: string | null;
	lastError: string | null;
	updatedAtUtc: string;
}

export interface ChannelTestResultDto {
	success: boolean;
	message: string;
	verifiedAccountName?: string | null;
}
