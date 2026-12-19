(() => {
	interface Citation {
		title: string;
		url?: string | null;
		snippet: string;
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

	function render() {
		const primary = config?.primaryColor || '#2563eb';
		const isLeft = config?.widgetPosition === 'bottom-left';
		const sideCss = isLeft ? 'left: 20px;' : 'right: 20px;';

		shadow.innerHTML = `
      <style>
        :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        * { box-sizing: border-box; }
        .launcher {
          position: fixed; bottom: 20px; ${sideCss} z-index: 2147483000;
          width: 58px; height: 58px; border-radius: 999px; border: none;
          background: ${primary}; color: #fff; cursor: pointer;
          box-shadow: 0 10px 25px rgba(15,23,42,0.28);
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .launcher:hover { transform: translateY(-2px) scale(1.04); }
        .panel {
          position: fixed; bottom: 90px; ${sideCss} z-index: 2147483000;
          width: min(390px, calc(100vw - 24px)); height: min(580px, calc(100vh - 115px));
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.22);
          display: ${isOpen ? 'flex' : 'none'}; flex-direction: column; overflow: hidden;
        }
        .header {
          background: ${primary}; color: #fff; padding: 14px 16px;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
        }
        .header-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .avatar {
          width: 36px; height: 36px; border-radius: 10px; background: rgba(255,255,255,0.2);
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
          flex: 1; overflow-y: auto; padding: 14px; background: #f8fafc;
          display: flex; flex-direction: column; gap: 10px;
        }
        .msg-row { display: flex; flex-direction: column; max-width: 86%; }
        .msg-row.visitor { align-self: flex-end; align-items: flex-end; }
        .msg-row.assistant, .msg-row.humanagent { align-self: flex-start; align-items: flex-start; }
        .bubble {
          padding: 10px 13px; border-radius: 14px; font-size: 13px; line-height: 1.48; word-break: break-word;
        }
        .visitor .bubble { background: ${primary}; color: #fff; border-bottom-right-radius: 4px; }
        .assistant .bubble, .humanagent .bubble {
          background: #ffffff; color: #0f172a; border: 1px solid #e2e8f0; border-bottom-left-radius: 4px;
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
          background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 2px 6px;
          font-size: 11px; cursor: pointer; color: #64748b;
        }
        .fb-btn.active { border-color: ${primary}; color: ${primary}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: #fff; border: 1px solid #cbd5e1; border-radius: 999px; padding: 6px 11px;
          font-size: 11px; color: #1e293b; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${primary}; color: ${primary}; }
        .lead-card {
          background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: #0f172a; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 12px; outline: none;
        }
        .lead-submit {
          background: ${primary}; color: #fff; border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .footer {
          padding: 10px 12px; background: #fff; border-top: 1px solid #e2e8f0;
          display: flex; flex-direction: column; gap: 6px;
        }
        .input-row { display: flex; gap: 8px; align-items: center; }
        .chat-input {
          flex: 1; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 12px;
          font-size: 13px; outline: none; color: #0f172a; background: #f8fafc;
        }
        .chat-input:focus { border-color: ${primary}; background: #fff; }
        .send-btn {
          background: ${primary}; color: #fff; border: none; border-radius: 12px;
          padding: 10px 14px; font-size: 13px; font-weight: 600; cursor: pointer;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      <button class="launcher" id="launcher-btn" aria-label="Open support chat">
        ${isOpen
			? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>'
			: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
		}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar">
              ${config?.logoUrl ? `<img src="${escapeHtml(config.logoUrl)}" alt="Logo" />` : escapeHtml((config?.companyName || 'AI').slice(0, 2).toUpperCase())}
            </div>
            <div style="min-width:0">
              <div class="title">${escapeHtml(config?.botName || 'Support Assistant')}</div>
              <div class="subtitle"><span class="dot"></span> ${escapeHtml(config?.companyName || 'Online')}</div>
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
			const citesHtml = (m.citations && m.citations.length > 0)
				? `<div class="citations">${m.citations.map((c) => c.url
					? `<a class="cite-chip" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.title)}</a>`
					: `<span class="cite-chip">${escapeHtml(c.title)}</span>`
				).join('')}</div>`
				: '';

			const fbHtml = (m.role === 'assistant' && m.id)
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
            <input class="chat-input" id="chat-input" placeholder="Ask a question..." ${isStreaming ? 'disabled' : ''} autocomplete="off" />
            <button class="send-btn" type="submit" ${isStreaming ? 'disabled' : ''}>Send</button>
          </div>
          <div class="powered">
            <span>AI Support Assistant</span>
            ${config?.whatsAppNumber
				? `<a class="wa-link" href="https://wa.me/${escapeHtml(config.whatsAppNumber.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`
				: ''}
          </div>
        </form>
      </div>
    `;

		bindEvents();
		const box = shadow.getElementById('messages-box');
		if (box) box.scrollTop = box.scrollHeight;
	}

	function bindEvents() {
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
