(() => {
	interface Citation {
		title: string;
		url?: string | null;
		snippet: string;
	}

	interface WidgetDesign {
		mascotType: 'icon' | 'custom' | 'robot' | 'spark' | 'owl' | 'fox';
		launcherAnimation: 'none' | 'float' | 'pulse' | 'wiggle';
		launcherShape: 'circle' | 'rounded' | 'pill';
		launcherSize: 'sm' | 'md' | 'lg';
		launcherText?: string | null;
		greetingBadge?: string | null;
		panelStyle: 'modern' | 'dark' | 'glass';
		headerStyle: 'solid' | 'gradient';
		accentColor: string;
		borderRadius: number;
		showPoweredBy: boolean;
		fontFamily: string;
		customFontName?: string | null;
		fontSize: 'sm' | 'md' | 'lg';
		gradientAngle: number;
		bubbleStyle: 'rounded' | 'pill' | 'sharp';
		chatWallpaper: 'clean' | 'dots' | 'mesh' | 'gradient';
		panelWidth: 'compact' | 'standard' | 'wide';
		headerSubtitle?: string | null;
		inputPlaceholder?: string | null;
		poweredByText?: string | null;
		showCitations: boolean;
		showFeedback: boolean;
	}

	interface PublicWidgetConfig {
		publicKey: string;
		botName: string;
		companyName: string;
		welcomeMessage: string;
		primaryColor: string;
		widgetPosition: 'bottom-right' | 'bottom-left';
		supportRtlAuto: boolean;
		logoUrl?: string | null;
		whatsAppNumber?: string | null;
		enableLeadCapture: boolean;
		starterQuestions: string[];
		widgetDesign?: WidgetDesign | null;
	}

	interface UiMessage {
		id?: string;
		role: 'visitor' | 'assistant' | 'humanagent';
		content: string;
		citations?: Citation[];
		feedback?: 'ThumbsUp' | 'ThumbsDown' | 'None';
		suggestLead?: boolean;
	}

	const currentScript = document.currentScript as HTMLScriptElement | null;
	const botKey =
		currentScript?.getAttribute('data-key') ||
		(window as any).__TEXAS_AI_BOT_KEY__ ||
		'';

	if (!botKey) {
		console.warn('[TexasAI Widget] Missing data-key attribute.');
		return;
	}

	let apiBase = currentScript?.getAttribute('data-api') || (window as any).__TEXAS_AI_API_URL__ || '';
	if (!apiBase && currentScript?.src) {
		try {
			apiBase = new URL(currentScript.src).origin;
		} catch {
			apiBase = window.location.origin;
		}
	}
	apiBase = apiBase.replace(/\/+$/, '');

	const STORAGE_KEY = `texas_ai_session_${botKey}`;
	let sessionId = localStorage.getItem(STORAGE_KEY) || '';
	if (!sessionId) {
		sessionId = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/-/g, '');
		localStorage.setItem(STORAGE_KEY, sessionId);
	}

	let config: PublicWidgetConfig | null = null;
	let conversationId: string | null = null;
	let isOpen = false;
	let isStreaming = false;
	let showLeadForm = false;
	let badgeDismissed = false;
	let messages: UiMessage[] = [];

	const host = document.createElement('div');
	host.id = 'texas-ai-chatbot-root';
	document.body.appendChild(host);
	const shadow = host.attachShadow({ mode: 'open' });

	const ARABIC_RE = /[\u0600-\u06FF]/;

	function escapeHtml(raw: string): string {
		return raw
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;');
	}

	function formatSafeMessage(raw: string): string {
		let html = escapeHtml(raw);
		html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
		html = html.replace(
			/(https?:\/\/[^\s<]+)/g,
			'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>'
		);
		return html.replace(/\n/g, '<br>');
	}

	function getMascotSvg(type: string, size: number): string {
		if (type === 'robot') {
			return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
				<g class="tx-bob">
					<line x1="32" y1="7" x2="32" y2="15" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
					<circle cx="32" cy="6" r="3.5" fill="#fde047"/>
				</g>
				<rect x="12" y="15" width="40" height="34" rx="12" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<rect x="18" y="24" width="28" height="14" rx="7" fill="#0f172a"/>
				<g class="tx-blink">
					<circle cx="26" cy="31" r="3" fill="#38bdf8"/>
					<circle cx="38" cy="31" r="3" fill="#38bdf8"/>
				</g>
				<path d="M25 43c2 2.4 12 2.4 14 0" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
				<rect x="7" y="26" width="4" height="12" rx="2" fill="currentColor"/>
				<rect x="53" y="26" width="4" height="12" rx="2" fill="currentColor"/>
			</svg>`;
		}
		if (type === 'spark') {
			return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
				<circle cx="32" cy="32" r="22" fill="rgba(255,255,255,0.18)" stroke="currentColor" stroke-width="2.5"/>
				<path class="tx-twinkle" d="M32 14l4.2 13.8L50 32l-13.8 4.2L32 50l-4.2-13.8L14 32l13.8-4.2L32 14z" fill="#fde047"/>
				<circle class="tx-bob" cx="48" cy="17" r="3" fill="#fff"/>
			</svg>`;
		}
		if (type === 'owl') {
			return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
				<path d="M16 20l6-7 10 5 10-5 6 7v20c0 9-7.2 16-16 16s-16-7-16-16V20z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<circle cx="24" cy="31" r="7" fill="#fff"/>
				<circle cx="40" cy="31" r="7" fill="#fff"/>
				<g class="tx-blink">
					<circle cx="24" cy="31" r="3.2" fill="#0f172a"/>
					<circle cx="40" cy="31" r="3.2" fill="#0f172a"/>
				</g>
				<path d="M29 39l3 5 3-5h-6z" fill="#f59e0b"/>
			</svg>`;
		}
		if (type === 'fox') {
			return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
				<path d="M14 14l11 10h14l11-10 3 22c0 10-9.4 18-21 18S11 46 11 36l3-22z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<g class="tx-blink">
					<circle cx="24" cy="33" r="2.8" fill="#0f172a"/>
					<circle cx="40" cy="33" r="2.8" fill="#0f172a"/>
				</g>
				<circle cx="32" cy="43" r="3" fill="#0f172a"/>
			</svg>`;
		}
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
	}

	function renderLauncherContent(design: WidgetDesign, logoUrl?: string | null): string {
		if (design.mascotType === 'custom' && logoUrl) {
			return `<img class="launcher-img" src="${escapeHtml(logoUrl)}" alt="Chat mascot" />`;
		}
		const iconSize = design.launcherSize === 'lg' ? 34 : design.launcherSize === 'sm' ? 24 : 28;
		return getMascotSvg(design.mascotType, iconSize);
	}

	function renderHeaderAvatar(design: WidgetDesign, logoUrl?: string | null): string {
		if (logoUrl && (design.mascotType === 'custom' || design.mascotType === 'icon')) {
			return `<img src="${escapeHtml(logoUrl)}" alt="Logo" />`;
		}
		if (design.mascotType !== 'icon' && design.mascotType !== 'custom') {
			return getMascotSvg(design.mascotType, 26);
		}
		return escapeHtml((config?.companyName || 'AI').slice(0, 2).toUpperCase());
	}

	let loadedFontKey = '';

	function ensureGoogleFont(fontName: string | null | undefined) {
		if (!fontName || fontName === 'system') return;
		const clean = fontName.replace(/[^a-zA-Z0-9 \-]/g, '').trim();
		if (!clean || loadedFontKey === clean) return;
		loadedFontKey = clean;
		const id = `tx-gfont-${clean.toLowerCase().replace(/\s+/g, '-')}`;
		if (document.getElementById(id)) return;
		const link = document.createElement('link');
		link.id = id;
		link.rel = 'stylesheet';
		link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(clean)}:wght@400;500;600;700&display=swap`;
		document.head.appendChild(link);
	}

	function render() {
		const primary = config?.primaryColor || '#2563eb';
		const rawD = config?.widgetDesign;
		const design: WidgetDesign = {
			mascotType: rawD?.mascotType || (config?.logoUrl ? 'custom' : 'icon'),
			launcherAnimation: rawD?.launcherAnimation || 'float',
			launcherShape: rawD?.launcherShape || 'circle',
			launcherSize: rawD?.launcherSize || 'md',
			launcherText: rawD?.launcherText ?? null,
			greetingBadge: rawD?.greetingBadge ?? null,
			panelStyle: rawD?.panelStyle || 'modern',
			headerStyle: rawD?.headerStyle || 'gradient',
			accentColor: rawD?.accentColor || '#0ea5e9',
			borderRadius: rawD?.borderRadius || 18,
			showPoweredBy: rawD?.showPoweredBy ?? true,
			fontFamily: rawD?.fontFamily || 'system',
			customFontName: rawD?.customFontName ?? null,
			fontSize: rawD?.fontSize || 'md',
			gradientAngle: rawD?.gradientAngle || 135,
			bubbleStyle: rawD?.bubbleStyle || 'rounded',
			chatWallpaper: rawD?.chatWallpaper || 'clean',
			panelWidth: rawD?.panelWidth || 'standard',
			headerSubtitle: rawD?.headerSubtitle ?? null,
			inputPlaceholder: rawD?.inputPlaceholder ?? null,
			poweredByText: rawD?.poweredByText ?? null,
			showCitations: rawD?.showCitations ?? true,
			showFeedback: rawD?.showFeedback ?? true
		};

		const selectedFont = design.fontFamily === 'custom'
			? (design.customFontName || '').trim()
			: design.fontFamily;
		ensureGoogleFont(selectedFont);
		const safeFontCss = selectedFont && selectedFont !== 'system'
			? `"${selectedFont.replace(/"/g, '')}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
			: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
		const baseFontPx = design.fontSize === 'lg' ? '14px' : design.fontSize === 'sm' ? '12px' : '13px';

		const isLeft = config?.widgetPosition === 'bottom-left';
		const sideCss = isLeft ? 'left: 20px;' : 'right: 20px;';
		const sizePx = design.launcherSize === 'lg' ? 68 : design.launcherSize === 'sm' ? 50 : 58;
		const isPill = design.launcherShape === 'pill' && !isOpen && !!(design.launcherText || '').trim();
		const launcherRadius = design.launcherShape === 'rounded' ? '18px' : '999px';
		const panelW = design.panelWidth === 'wide' ? '435px' : design.panelWidth === 'compact' ? '355px' : '390px';
		const bubbleRadius = design.bubbleStyle === 'pill' ? '20px' : design.bubbleStyle === 'sharp' ? '8px' : '14px';

		const fillBg = design.headerStyle === 'gradient'
			? `background-color: ${primary}; background-image: linear-gradient(${design.gradientAngle}deg, ${primary} 0%, ${design.accentColor} 100%);`
			: `background-color: ${primary}; background-image: none;`;

		const isDark = design.panelStyle === 'dark';
		const isGlass = design.panelStyle === 'glass';
		const panelBg = isDark ? '#0f172a' : isGlass ? 'rgba(255,255,255,0.88)' : '#ffffff';
		const panelBorder = isDark ? 'rgba(148,163,184,0.22)' : '#e2e8f0';
		const bodyBase = isDark ? '#0b1220' : isGlass ? 'rgba(248,250,252,0.72)' : '#f8fafc';
		const dotColor = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.08)';
		const bodyWallpaperCss = design.chatWallpaper === 'dots'
			? `background-color: ${bodyBase}; background-image: radial-gradient(${dotColor} 1.2px, transparent 1.2px); background-size: 16px 16px;`
			: design.chatWallpaper === 'mesh'
				? `background-color: ${bodyBase}; background-image: radial-gradient(circle at 12% 14%, ${primary}1c 0%, transparent 48%), radial-gradient(circle at 88% 85%, ${design.accentColor}1c 0%, transparent 50%);`
				: design.chatWallpaper === 'gradient'
					? `background-color: ${bodyBase}; background-image: linear-gradient(${design.gradientAngle}deg, ${primary}14 0%, ${design.accentColor}14 100%);`
					: `background-color: ${bodyBase};`;

		const botBubbleBg = isDark ? '#1e293b' : '#ffffff';
		const botBubbleText = isDark ? '#f1f5f9' : '#0f172a';
		const botBubbleBorder = isDark ? 'rgba(148,163,184,0.2)' : '#e2e8f0';
		const footerBg = isDark ? '#0f172a' : isGlass ? 'rgba(255,255,255,0.85)' : '#ffffff';
		const inputBg = isDark ? '#1e293b' : '#f8fafc';
		const inputText = isDark ? '#f8fafc' : '#0f172a';
		const inputBorder = isDark ? 'rgba(148,163,184,0.28)' : '#cbd5e1';

		const animClass = !isOpen && design.launcherAnimation !== 'none' ? `anim-${design.launcherAnimation}` : '';
		const panelBottom = sizePx + 32;

		shadow.innerHTML = `
      <style>
        :host { all: initial; font-family: ${safeFontCss}; }
        * { box-sizing: border-box; font-family: inherit; }
        @keyframes tx-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes tx-pulse { 0% { box-shadow: 0 0 0 0 ${primary}66, 0 10px 25px rgba(15,23,42,0.28); } 70% { box-shadow: 0 0 0 14px ${primary}00, 0 10px 25px rgba(15,23,42,0.28); } 100% { box-shadow: 0 0 0 0 ${primary}00, 0 10px 25px rgba(15,23,42,0.28); } }
        @keyframes tx-wiggle { 0%, 82%, 100% { transform: rotate(0deg); } 86% { transform: rotate(-9deg) scale(1.04); } 90% { transform: rotate(9deg) scale(1.04); } 94% { transform: rotate(-5deg); } }
        @keyframes tx-blink { 0%, 46%, 50%, 100% { transform: scaleY(1); } 48% { transform: scaleY(0.1); } }
        @keyframes tx-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
        @keyframes tx-twinkle { 0%, 100% { transform: scale(1) rotate(0deg); } 50% { transform: scale(1.08) rotate(8deg); } }
        .tx-blink { transform-box: fill-box; transform-origin: center; animation: tx-blink 4s infinite; }
        .tx-bob { animation: tx-bob 2.2s ease-in-out infinite; }
        .tx-twinkle { transform-box: fill-box; transform-origin: center; animation: tx-twinkle 2.8s ease-in-out infinite; }
        .launcher {
          position: fixed; bottom: 20px; ${sideCss} z-index: 2147483000;
          height: ${sizePx}px; ${isPill ? 'padding: 0 18px 0 12px; gap: 9px; width: auto;' : `width: ${sizePx}px; padding: 0;`}
          border-radius: ${launcherRadius}; border: none;
          ${fillBg} color: #fff; cursor: pointer;
          box-shadow: 0 10px 25px rgba(15,23,42,0.28);
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          overflow: hidden;
        }
        .launcher.anim-float { animation: tx-float 3s ease-in-out infinite; }
        .launcher.anim-pulse { animation: tx-pulse 2.2s infinite; }
        .launcher.anim-wiggle { animation: tx-wiggle 4.2s ease-in-out infinite; }
        .launcher:hover { transform: translateY(-2px) scale(1.04); animation-play-state: paused; }
        .launcher-img { width: ${isPill ? `${sizePx - 16}px` : '100%'}; height: ${isPill ? `${sizePx - 16}px` : '100%'}; object-fit: cover; border-radius: ${isPill ? '999px' : '0'}; }
        .launcher-label { font-size: ${baseFontPx}; font-weight: 700; white-space: nowrap; letter-spacing: -0.01em; }
        .greeting-pill {
          position: fixed; bottom: ${sizePx + 30}px; ${sideCss} z-index: 2147482999;
          background: ${isDark ? '#1e293b' : '#ffffff'}; color: ${isDark ? '#f8fafc' : '#0f172a'};
          border: 1px solid ${panelBorder}; border-radius: 14px;
          padding: 9px 30px 9px 13px; font-size: 12.5px; font-weight: 500; max-width: 240px;
          box-shadow: 0 12px 28px rgba(15,23,42,0.16); line-height: 1.35;
        }
        .greeting-close {
          position: absolute; top: 5px; right: 7px; border: none; background: transparent;
          color: #94a3b8; cursor: pointer; font-size: 12px; line-height: 1; padding: 2px 4px;
        }
        .panel {
          position: fixed; bottom: ${panelBottom}px; ${sideCss} z-index: 2147483000;
          width: min(${panelW}, calc(100vw - 24px)); height: min(580px, calc(100vh - ${panelBottom + 24}px));
          background: ${panelBg}; ${isGlass ? 'backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);' : ''}
          border: 1px solid ${panelBorder}; border-radius: ${design.borderRadius}px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.24);
          display: ${isOpen ? 'flex' : 'none'}; flex-direction: column; overflow: hidden;
        }
        .header {
          ${fillBg} color: #fff; padding: 14px 16px;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
        }
        .header-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .avatar {
          width: 38px; height: 38px; border-radius: 12px; background: rgba(255,255,255,0.2);
          display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; overflow: hidden; flex-shrink: 0;
        }
        .avatar img { width: 100%; height: 100%; object-fit: cover; }
        .title { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .subtitle { font-size: 11px; opacity: 0.9; display: flex; align-items: center; gap: 5px; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; display: inline-block; }
        .header-actions { display: flex; align-items: center; gap: 6px; }
        .icon-btn {
          background: rgba(255,255,255,0.16); color: #fff; border: none; border-radius: 8px;
          padding: 5px 8px; font-size: 11px; cursor: pointer; font-weight: 600;
        }
        .icon-btn:hover { background: rgba(255,255,255,0.28); }
        .body {
          flex: 1; overflow-y: auto; padding: 14px; ${bodyWallpaperCss}
          display: flex; flex-direction: column; gap: 10px;
        }
        .msg-row { display: flex; flex-direction: column; max-width: 86%; }
        .msg-row.visitor { align-self: flex-end; align-items: flex-end; }
        .msg-row.assistant, .msg-row.humanagent { align-self: flex-start; align-items: flex-start; }
        .bubble {
          padding: 10px 13px; border-radius: ${bubbleRadius}; font-size: ${baseFontPx}; line-height: 1.48; word-break: break-word;
        }
        .visitor .bubble { ${fillBg} color: #fff; border-bottom-right-radius: 4px; }
        .assistant .bubble, .humanagent .bubble {
          background: ${botBubbleBg}; color: ${botBubbleText}; border: 1px solid ${botBubbleBorder}; border-bottom-left-radius: 4px;
        }
        .human-tag { font-size: 10px; font-weight: 700; color: #059669; margin-bottom: 3px; }
        .citations { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
        .cite-chip {
          font-size: 10px; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;
          border-radius: 999px; padding: 2px 8px; text-decoration: none; max-width: 220px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .feedback-bar { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
        .fb-btn {
          background: ${botBubbleBg}; border: 1px solid ${botBubbleBorder}; border-radius: 6px; padding: 2px 6px;
          font-size: 11px; cursor: pointer; color: #94a3b8;
        }
        .fb-btn.active { border-color: ${primary}; color: ${primary}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: ${botBubbleBg}; border: 1px solid ${inputBorder}; border-radius: 999px; padding: 6px 11px;
          font-size: 11.5px; color: ${botBubbleText}; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${primary}; color: ${primary}; }
        .lead-card {
          background: ${botBubbleBg}; border: 1px solid ${inputBorder}; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: ${botBubbleText}; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid ${inputBorder}; border-radius: 8px; font-size: 12px; outline: none;
          background: ${inputBg}; color: ${inputText};
        }
        .lead-submit {
          ${fillBg} color: #fff; border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .footer {
          padding: 10px 12px; background: ${footerBg}; border-top: 1px solid ${panelBorder};
          display: flex; flex-direction: column; gap: 6px;
        }
        .input-row { display: flex; gap: 8px; align-items: center; }
        .chat-input {
          flex: 1; padding: 10px 12px; border: 1px solid ${inputBorder}; border-radius: 12px;
          font-size: ${baseFontPx}; outline: none; color: ${inputText}; background: ${inputBg};
        }
        .chat-input:focus { border-color: ${primary}; }
        .send-btn {
          ${fillBg} color: #fff; border: none; border-radius: 12px;
          padding: 10px 14px; font-size: ${baseFontPx}; font-weight: 600; cursor: pointer;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      ${!isOpen && !badgeDismissed && design.greetingBadge
			? `<div class="greeting-pill">${escapeHtml(design.greetingBadge)}<button class="greeting-close" id="badge-close-btn" aria-label="Dismiss">×</button></div>`
			: ''}

      <button class="launcher ${animClass}" id="launcher-btn" aria-label="Open support chat">
        ${isOpen
			? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>'
			: `${renderLauncherContent(design, config?.logoUrl)}${isPill ? `<span class="launcher-label">${escapeHtml(design.launcherText || '')}</span>` : ''}`
		}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar">
              ${renderHeaderAvatar(design, config?.logoUrl)}
            </div>
            <div style="min-width:0">
              <div class="title">${escapeHtml(config?.botName || 'Support Assistant')}</div>
              <div class="subtitle"><span class="dot"></span> ${escapeHtml(design.headerSubtitle || config?.companyName || 'Online')}</div>
            </div>
          </div>
          <div class="header-actions">
            ${config?.enableLeadCapture ? '<button class="icon-btn" id="lead-toggle-btn">Contact Team</button>' : ''}
            <button class="icon-btn" id="close-btn">✕</button>
          </div>
        </div>

        <div class="body" id="messages-box">
          ${messages.map((m, idx) => {
			const isRtl = config?.supportRtlAuto && ARABIC_RE.test(m.content);
			const dirAttr = isRtl ? 'dir="rtl"' : '';
			const citesHtml = (design.showCitations && m.citations && m.citations.length > 0)
				? `<div class="citations">${m.citations.map((c) => c.url
					? `<a class="cite-chip" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.title)}</a>`
					: `<span class="cite-chip">${escapeHtml(c.title)}</span>`
				).join('')}</div>`
				: '';

			const fbHtml = (design.showFeedback && m.role === 'assistant' && m.id)
				? `<div class="feedback-bar">
                    <button class="fb-btn ${m.feedback === 'ThumbsUp' ? 'active' : ''}" data-fb-idx="${idx}" data-val="true">👍</button>
                    <button class="fb-btn ${m.feedback === 'ThumbsDown' ? 'active' : ''}" data-fb-idx="${idx}" data-val="false">👎</button>
                  </div>`
				: '';

			return `<div class="msg-row ${m.role}" ${dirAttr}>
                ${m.role === 'humanagent' ? '<div class="human-tag">Support Agent</div>' : ''}
                <div class="bubble">${m.content ? formatSafeMessage(m.content) : '<em>Thinking...</em>'}</div>
                ${citesHtml}
                ${fbHtml}
              </div>`;
		}).join('')}

          ${messages.length <= 1 && (config?.starterQuestions?.length || 0) > 0
			? `<div class="starters">${config!.starterQuestions.map((q) => `<button class="starter-btn" data-starter="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}</div>`
			: ''}

          ${showLeadForm ? `
            <form class="lead-card" id="lead-form">
              <h4>Connect with ${escapeHtml(config?.companyName || 'our team')}</h4>
              <input class="lead-input" id="lead-name" placeholder="Your name *" required />
              <input class="lead-input" id="lead-phone" placeholder="Phone / WhatsApp" />
              <input class="lead-input" id="lead-email" type="email" placeholder="Email address" />
              <input class="lead-input" id="lead-note" placeholder="How can we help?" />
              <button class="lead-submit" type="submit">Request Callback</button>
            </form>
          ` : ''}
        </div>

        <form class="footer" id="chat-form">
          <div class="input-row">
            <input class="chat-input" id="chat-input" placeholder="${escapeHtml(design.inputPlaceholder || 'Ask a question...')}" ${isStreaming ? 'disabled' : ''} autocomplete="off" />
            <button class="send-btn" type="submit" ${isStreaming ? 'disabled' : ''}>Send</button>
          </div>
          ${design.showPoweredBy || config?.whatsAppNumber ? `
            <div class="powered">
              <span>${design.showPoweredBy ? escapeHtml(design.poweredByText || 'AI Support Assistant') : ''}</span>
              ${config?.whatsAppNumber
				? `<a class="wa-link" href="https://wa.me/${escapeHtml(config.whatsAppNumber.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`
				: ''}
            </div>
          ` : ''}
        </form>
      </div>
    `;

		bindEvents();
		const box = shadow.getElementById('messages-box');
		if (box) box.scrollTop = box.scrollHeight;
	}

	function bindEvents() {
		shadow.getElementById('badge-close-btn')?.addEventListener('click', (e) => {
			e.stopPropagation();
			badgeDismissed = true;
			render();
		});
		shadow.getElementById('launcher-btn')?.addEventListener('click', () => {
			isOpen = !isOpen;
			render();
			if (isOpen) shadow.getElementById('chat-input')?.focus();
		});
		shadow.getElementById('close-btn')?.addEventListener('click', () => {
			isOpen = false;
			render();
		});
		shadow.getElementById('lead-toggle-btn')?.addEventListener('click', () => {
			showLeadForm = !showLeadForm;
			render();
		});

		shadow.querySelectorAll<HTMLButtonElement>('[data-starter]').forEach((btn) => {
			btn.addEventListener('click', () => {
				const q = btn.getAttribute('data-starter') || '';
				if (q) sendMessage(q);
			});
		});

		shadow.querySelectorAll<HTMLButtonElement>('[data-fb-idx]').forEach((btn) => {
			btn.addEventListener('click', async () => {
				const idx = Number(btn.getAttribute('data-fb-idx'));
				const helpful = btn.getAttribute('data-val') === 'true';
				const msg = messages[idx];
				if (!msg?.id) return;

				msg.feedback = helpful ? 'ThumbsUp' : 'ThumbsDown';
				if (!helpful && config?.enableLeadCapture) showLeadForm = true;
				render();

				await fetch(`${apiBase}/api/widget/${encodeURIComponent(botKey)}/feedback`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ messageId: msg.id, isHelpful: helpful })
				}).catch(() => {});
			});
		});

		shadow.getElementById('chat-form')?.addEventListener('submit', (e) => {
			e.preventDefault();
			const input = shadow.getElementById('chat-input') as HTMLInputElement | null;
			const text = input?.value?.trim() || '';
			if (!text || isStreaming) return;
			if (input) input.value = '';
			sendMessage(text);
		});

		shadow.getElementById('lead-form')?.addEventListener('submit', async (e) => {
			e.preventDefault();
			const name = (shadow.getElementById('lead-name') as HTMLInputElement)?.value?.trim();
			const phone = (shadow.getElementById('lead-phone') as HTMLInputElement)?.value?.trim();
			const email = (shadow.getElementById('lead-email') as HTMLInputElement)?.value?.trim();
			const requirement = (shadow.getElementById('lead-note') as HTMLInputElement)?.value?.trim();
			if (!name || (!phone && !email)) return;

			const res = await fetch(`${apiBase}/api/widget/${encodeURIComponent(botKey)}/lead`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					conversationId,
					visitorSessionId: sessionId,
					name,
					email: email || null,
					phone: phone || null,
					requirement: requirement || null,
					sourcePageUrl: window.location.href
				})
			});
			if (res.ok) {
				showLeadForm = false;
				messages.push({ role: 'assistant', content: 'Thank you! Our support team has received your details and will reach out shortly.' });
				render();
			}
		});
	}

	async function sendMessage(text: string) {
		if (isStreaming) return;
		isStreaming = true;
		messages.push({ role: 'visitor', content: text });
		const assistantMsg: UiMessage = { role: 'assistant', content: '', citations: [], feedback: 'None' };
		messages.push(assistantMsg);
		render();

		try {
			const resp = await fetch(`${apiBase}/api/widget/${encodeURIComponent(botKey)}/chat`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					visitorSessionId: sessionId,
					message: text,
					sourcePageUrl: window.location.href
				})
			});

			if (!resp.ok || !resp.body) {
				assistantMsg.content = config?.enableLeadCapture
					? 'Sorry, I could not connect right now. Please leave your details below.'
					: 'Sorry, support chat is temporarily unavailable.';
				showLeadForm = Boolean(config?.enableLeadCapture);
				return;
			}

			const reader = resp.body.getReader();
			const decoder = new TextDecoder();
			let buffer = '';

			while (true) {
				const { value, done } = await reader.read();
				if (done) break;
				buffer += decoder.decode(value, { stream: true });
				const events = buffer.split('\n\n');
				buffer = events.pop() || '';

				for (const rawEvt of events) {
					const line = rawEvt.trim();
					if (!line.startsWith('data:')) continue;
					try {
						const evt = JSON.parse(line.slice(5).trim());
						if (evt.conversationId) conversationId = evt.conversationId;
						if (evt.eventType === 'token' && evt.token) {
							assistantMsg.content += evt.token;
							const box = shadow.getElementById('messages-box');
							const lastBubble = box?.querySelectorAll('.assistant .bubble');
							if (lastBubble && lastBubble.length > 0) {
								lastBubble[lastBubble.length - 1].innerHTML = formatSafeMessage(assistantMsg.content);
								if (box) box.scrollTop = box.scrollHeight;
							}
						} else if (evt.eventType === 'done') {
							assistantMsg.id = evt.messageId;
							assistantMsg.citations = evt.citations || [];
							if (evt.suggestLeadCapture) showLeadForm = true;
						}
					} catch {
						// Ignore malformed chunk
					}
				}
			}
		} catch {
			assistantMsg.content = 'Connection error. Please try again.';
		} finally {
			isStreaming = false;
			render();
			shadow.getElementById('chat-input')?.focus();
		}
	}

	async function init() {
		try {
			const cfgRes = await fetch(`${apiBase}/api/widget/${encodeURIComponent(botKey)}/config`);
			if (!cfgRes.ok) return;
			config = await cfgRes.json();

			const histRes = await fetch(`${apiBase}/api/widget/${encodeURIComponent(botKey)}/history/${encodeURIComponent(sessionId)}`);
			if (histRes.ok) {
				const hist = await histRes.json();
				if (Array.isArray(hist) && hist.length > 0) {
					messages = hist.map((m: any) => ({
						id: m.id,
						role: String(m.role || 'assistant').toLowerCase() as UiMessage['role'],
						content: m.content,
						citations: m.citations || [],
						feedback: m.feedback || 'None'
					}));
				}
			}

			if (messages.length === 0 && config?.welcomeMessage) {
				messages.push({ role: 'assistant', content: config.welcomeMessage });
			}

			render();
		} catch (e) {
			console.warn('[TexasAI Widget] Failed to initialize:', e);
		}
	}

	init();
})();
