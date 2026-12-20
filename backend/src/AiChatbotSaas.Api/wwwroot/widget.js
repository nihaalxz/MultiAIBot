(function(){"use strict";(()=>{const g=document.currentScript,w=(g==null?void 0:g.getAttribute("data-key"))||window.__TEXAS_AI_BOT_KEY__||"";if(!w){console.warn("[TexasAI Widget] Missing data-key attribute.");return}let h=(g==null?void 0:g.getAttribute("data-api"))||window.__TEXAS_AI_API_URL__||"";if(!h&&(g!=null&&g.src))try{h=new URL(g.src).origin}catch{h=window.location.origin}h=h.replace(/\/+$/,"");const W=`texas_ai_session_${w}`;let B=localStorage.getItem(W)||"";B||(B=(crypto.randomUUID?crypto.randomUUID():`${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/-/g,""),localStorage.setItem(W,B));let t=null,N=null,x=!1,C=!1,v=!1,j=!1,m=[];const P=document.createElement("div");P.id="texas-ai-chatbot-root",document.body.appendChild(P);const d=P.attachShadow({mode:"open"}),Z=/[\u0600-\u06FF]/;function p(o){return o.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function O(o){let e=p(o);return e=e.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"),e=e.replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>'),e.replace(/\n/g,"<br>")}function H(o,e){return o==="robot"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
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
			</svg>`:o==="spark"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
				<circle cx="32" cy="32" r="22" fill="rgba(255,255,255,0.18)" stroke="currentColor" stroke-width="2.5"/>
				<path class="tx-twinkle" d="M32 14l4.2 13.8L50 32l-13.8 4.2L32 50l-4.2-13.8L14 32l13.8-4.2L32 14z" fill="#fde047"/>
				<circle class="tx-bob" cx="48" cy="17" r="3" fill="#fff"/>
			</svg>`:o==="owl"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
				<path d="M16 20l6-7 10 5 10-5 6 7v20c0 9-7.2 16-16 16s-16-7-16-16V20z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<circle cx="24" cy="31" r="7" fill="#fff"/>
				<circle cx="40" cy="31" r="7" fill="#fff"/>
				<g class="tx-blink">
					<circle cx="24" cy="31" r="3.2" fill="#0f172a"/>
					<circle cx="40" cy="31" r="3.2" fill="#0f172a"/>
				</g>
				<path d="M29 39l3 5 3-5h-6z" fill="#f59e0b"/>
			</svg>`:o==="fox"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
				<path d="M14 14l11 10h14l11-10 3 22c0 10-9.4 18-21 18S11 46 11 36l3-22z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<g class="tx-blink">
					<circle cx="24" cy="33" r="2.8" fill="#0f172a"/>
					<circle cx="40" cy="33" r="2.8" fill="#0f172a"/>
				</g>
				<circle cx="32" cy="43" r="3" fill="#0f172a"/>
			</svg>`:`<svg width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`}function D(o,e){if(o.mascotType==="custom"&&e)return`<img class="launcher-img" src="${p(e)}" alt="Chat mascot" />`;const a=o.launcherSize==="lg"?34:o.launcherSize==="sm"?24:28;return H(o.mascotType,a)}function ee(o,e){return e&&(o.mascotType==="custom"||o.mascotType==="icon")?`<img src="${p(e)}" alt="Logo" />`:o.mascotType!=="icon"&&o.mascotType!=="custom"?H(o.mascotType,26):p(((t==null?void 0:t.companyName)||"AI").slice(0,2).toUpperCase())}let Y="";function te(o){if(!o||o==="system")return;const e=o.replace(/[^a-zA-Z0-9 \-]/g,"").trim();if(!e||Y===e)return;Y=e;const a=`tx-gfont-${e.toLowerCase().replace(/\s+/g,"-")}`;if(document.getElementById(a))return;const n=document.createElement("link");n.id=a,n.rel="stylesheet",n.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(e)}:wght@400;500;600;700&display=swap`,document.head.appendChild(n)}function y(){var V;const o=(t==null?void 0:t.primaryColor)||"#2563eb",e=t==null?void 0:t.widgetDesign,a={mascotType:(e==null?void 0:e.mascotType)||(t!=null&&t.logoUrl?"custom":"icon"),launcherAnimation:(e==null?void 0:e.launcherAnimation)||"float",launcherShape:(e==null?void 0:e.launcherShape)||"circle",launcherSize:(e==null?void 0:e.launcherSize)||"md",launcherText:(e==null?void 0:e.launcherText)??null,greetingBadge:(e==null?void 0:e.greetingBadge)??null,panelStyle:(e==null?void 0:e.panelStyle)||"modern",headerStyle:(e==null?void 0:e.headerStyle)||"gradient",accentColor:(e==null?void 0:e.accentColor)||"#0ea5e9",borderRadius:(e==null?void 0:e.borderRadius)||18,showPoweredBy:(e==null?void 0:e.showPoweredBy)??!0,fontFamily:(e==null?void 0:e.fontFamily)||"system",customFontName:(e==null?void 0:e.customFontName)??null,fontSize:(e==null?void 0:e.fontSize)||"md",gradientAngle:(e==null?void 0:e.gradientAngle)||135,bubbleStyle:(e==null?void 0:e.bubbleStyle)||"rounded",chatWallpaper:(e==null?void 0:e.chatWallpaper)||"clean",panelWidth:(e==null?void 0:e.panelWidth)||"standard",headerSubtitle:(e==null?void 0:e.headerSubtitle)??null,inputPlaceholder:(e==null?void 0:e.inputPlaceholder)??null,poweredByText:(e==null?void 0:e.poweredByText)??null,showCitations:(e==null?void 0:e.showCitations)??!0,showFeedback:(e==null?void 0:e.showFeedback)??!0},n=a.fontFamily==="custom"?(a.customFontName||"").trim():a.fontFamily;te(n);const I=n&&n!=="system"?`"${n.replace(/"/g,"")}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`:'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',$=a.fontSize==="lg"?"14px":a.fontSize==="sm"?"12px":"13px",s=(t==null?void 0:t.widgetPosition)==="bottom-left"?"left: 20px;":"right: 20px;",c=a.launcherSize==="lg"?68:a.launcherSize==="sm"?50:58,l=a.launcherShape==="pill"&&!x&&!!(a.launcherText||"").trim(),A=a.launcherShape==="rounded"?"18px":"999px",E=a.panelWidth==="wide"?"435px":a.panelWidth==="compact"?"355px":"390px",b=a.bubbleStyle==="pill"?"20px":a.bubbleStyle==="sharp"?"8px":"14px",u=a.headerStyle==="gradient"?`background-color: ${o}; background-image: linear-gradient(${a.gradientAngle}deg, ${o} 0%, ${a.accentColor} 100%);`:`background-color: ${o}; background-image: none;`,r=a.panelStyle==="dark",k=a.panelStyle==="glass",z=r?"#0f172a":k?"rgba(255,255,255,0.88)":"#ffffff",T=r?"rgba(148,163,184,0.22)":"#e2e8f0",S=r?"#0b1220":k?"rgba(248,250,252,0.72)":"#f8fafc",L=r?"rgba(148,163,184,0.16)":"rgba(15,23,42,0.08)",ne=a.chatWallpaper==="dots"?`background-color: ${S}; background-image: radial-gradient(${L} 1.2px, transparent 1.2px); background-size: 16px 16px;`:a.chatWallpaper==="mesh"?`background-color: ${S}; background-image: radial-gradient(circle at 12% 14%, ${o}1c 0%, transparent 48%), radial-gradient(circle at 88% 85%, ${a.accentColor}1c 0%, transparent 50%);`:a.chatWallpaper==="gradient"?`background-color: ${S}; background-image: linear-gradient(${a.gradientAngle}deg, ${o}14 0%, ${a.accentColor}14 100%);`:`background-color: ${S};`,R=r?"#1e293b":"#ffffff",U=r?"#f1f5f9":"#0f172a",J=r?"rgba(148,163,184,0.2)":"#e2e8f0",re=r?"#0f172a":k?"rgba(255,255,255,0.85)":"#ffffff",K=r?"#1e293b":"#f8fafc",G=r?"#f8fafc":"#0f172a",_=r?"rgba(148,163,184,0.28)":"#cbd5e1",ie=!x&&a.launcherAnimation!=="none"?`anim-${a.launcherAnimation}`:"",Q=c+32;d.innerHTML=`
      <style>
        :host { all: initial; font-family: ${I}; }
        * { box-sizing: border-box; font-family: inherit; }
        @keyframes tx-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes tx-pulse { 0% { box-shadow: 0 0 0 0 ${o}66, 0 10px 25px rgba(15,23,42,0.28); } 70% { box-shadow: 0 0 0 14px ${o}00, 0 10px 25px rgba(15,23,42,0.28); } 100% { box-shadow: 0 0 0 0 ${o}00, 0 10px 25px rgba(15,23,42,0.28); } }
        @keyframes tx-wiggle { 0%, 82%, 100% { transform: rotate(0deg); } 86% { transform: rotate(-9deg) scale(1.04); } 90% { transform: rotate(9deg) scale(1.04); } 94% { transform: rotate(-5deg); } }
        @keyframes tx-blink { 0%, 46%, 50%, 100% { transform: scaleY(1); } 48% { transform: scaleY(0.1); } }
        @keyframes tx-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
        @keyframes tx-twinkle { 0%, 100% { transform: scale(1) rotate(0deg); } 50% { transform: scale(1.08) rotate(8deg); } }
        .tx-blink { transform-box: fill-box; transform-origin: center; animation: tx-blink 4s infinite; }
        .tx-bob { animation: tx-bob 2.2s ease-in-out infinite; }
        .tx-twinkle { transform-box: fill-box; transform-origin: center; animation: tx-twinkle 2.8s ease-in-out infinite; }
        .launcher {
          position: fixed; bottom: 20px; ${s} z-index: 2147483000;
          height: ${c}px; ${l?"padding: 0 18px 0 12px; gap: 9px; width: auto;":`width: ${c}px; padding: 0;`}
          border-radius: ${A}; border: none;
          ${u} color: #fff; cursor: pointer;
          box-shadow: 0 10px 25px rgba(15,23,42,0.28);
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          overflow: hidden;
        }
        .launcher.anim-float { animation: tx-float 3s ease-in-out infinite; }
        .launcher.anim-pulse { animation: tx-pulse 2.2s infinite; }
        .launcher.anim-wiggle { animation: tx-wiggle 4.2s ease-in-out infinite; }
        .launcher:hover { transform: translateY(-2px) scale(1.04); animation-play-state: paused; }
        .launcher-img { width: ${l?`${c-16}px`:"100%"}; height: ${l?`${c-16}px`:"100%"}; object-fit: cover; border-radius: ${l?"999px":"0"}; }
        .launcher-label { font-size: ${$}; font-weight: 700; white-space: nowrap; letter-spacing: -0.01em; }
        .greeting-pill {
          position: fixed; bottom: ${c+30}px; ${s} z-index: 2147482999;
          background: ${r?"#1e293b":"#ffffff"}; color: ${r?"#f8fafc":"#0f172a"};
          border: 1px solid ${T}; border-radius: 14px;
          padding: 9px 30px 9px 13px; font-size: 12.5px; font-weight: 500; max-width: 240px;
          box-shadow: 0 12px 28px rgba(15,23,42,0.16); line-height: 1.35;
        }
        .greeting-close {
          position: absolute; top: 5px; right: 7px; border: none; background: transparent;
          color: #94a3b8; cursor: pointer; font-size: 12px; line-height: 1; padding: 2px 4px;
        }
        .panel {
          position: fixed; bottom: ${Q}px; ${s} z-index: 2147483000;
          width: min(${E}, calc(100vw - 24px)); height: min(580px, calc(100vh - ${Q+24}px));
          background: ${z}; ${k?"backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);":""}
          border: 1px solid ${T}; border-radius: ${a.borderRadius}px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.24);
          display: ${x?"flex":"none"}; flex-direction: column; overflow: hidden;
        }
        .header {
          ${u} color: #fff; padding: 14px 16px;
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
          flex: 1; overflow-y: auto; padding: 14px; ${ne}
          display: flex; flex-direction: column; gap: 10px;
        }
        .msg-row { display: flex; flex-direction: column; max-width: 86%; }
        .msg-row.visitor { align-self: flex-end; align-items: flex-end; }
        .msg-row.assistant, .msg-row.humanagent { align-self: flex-start; align-items: flex-start; }
        .bubble {
          padding: 10px 13px; border-radius: ${b}; font-size: ${$}; line-height: 1.48; word-break: break-word;
        }
        .visitor .bubble { ${u} color: #fff; border-bottom-right-radius: 4px; }
        .assistant .bubble, .humanagent .bubble {
          background: ${R}; color: ${U}; border: 1px solid ${J}; border-bottom-left-radius: 4px;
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
          background: ${R}; border: 1px solid ${J}; border-radius: 6px; padding: 2px 6px;
          font-size: 11px; cursor: pointer; color: #94a3b8;
        }
        .fb-btn.active { border-color: ${o}; color: ${o}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: ${R}; border: 1px solid ${_}; border-radius: 999px; padding: 6px 11px;
          font-size: 11.5px; color: ${U}; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${o}; color: ${o}; }
        .lead-card {
          background: ${R}; border: 1px solid ${_}; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: ${U}; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid ${_}; border-radius: 8px; font-size: 12px; outline: none;
          background: ${K}; color: ${G};
        }
        .lead-submit {
          ${u} color: #fff; border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .footer {
          padding: 10px 12px; background: ${re}; border-top: 1px solid ${T};
          display: flex; flex-direction: column; gap: 6px;
        }
        .input-row { display: flex; gap: 8px; align-items: center; }
        .chat-input {
          flex: 1; padding: 10px 12px; border: 1px solid ${_}; border-radius: 12px;
          font-size: ${$}; outline: none; color: ${G}; background: ${K};
        }
        .chat-input:focus { border-color: ${o}; }
        .send-btn {
          ${u} color: #fff; border: none; border-radius: 12px;
          padding: 10px 14px; font-size: ${$}; font-weight: 600; cursor: pointer;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      ${!x&&!j&&a.greetingBadge?`<div class="greeting-pill">${p(a.greetingBadge)}<button class="greeting-close" id="badge-close-btn" aria-label="Dismiss">×</button></div>`:""}

      <button class="launcher ${ie}" id="launcher-btn" aria-label="Open support chat">
        ${x?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>':`${D(a,t==null?void 0:t.logoUrl)}${l?`<span class="launcher-label">${p(a.launcherText||"")}</span>`:""}`}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar">
              ${ee(a,t==null?void 0:t.logoUrl)}
            </div>
            <div style="min-width:0">
              <div class="title">${p((t==null?void 0:t.botName)||"Support Assistant")}</div>
              <div class="subtitle"><span class="dot"></span> ${p(a.headerSubtitle||(t==null?void 0:t.companyName)||"Online")}</div>
            </div>
          </div>
          <div class="header-actions">
            ${t!=null&&t.enableLeadCapture?'<button class="icon-btn" id="lead-toggle-btn">Contact Team</button>':""}
            <button class="icon-btn" id="close-btn">✕</button>
          </div>
        </div>

        <div class="body" id="messages-box">
          ${m.map((f,X)=>{const le=(t==null?void 0:t.supportRtlAuto)&&Z.test(f.content)?'dir="rtl"':"",se=a.showCitations&&f.citations&&f.citations.length>0?`<div class="citations">${f.citations.map(F=>F.url?`<a class="cite-chip" href="${p(F.url)}" target="_blank" rel="noopener noreferrer">${p(F.title)}</a>`:`<span class="cite-chip">${p(F.title)}</span>`).join("")}</div>`:"",de=a.showFeedback&&f.role==="assistant"&&f.id?`<div class="feedback-bar">
                    <button class="fb-btn ${f.feedback==="ThumbsUp"?"active":""}" data-fb-idx="${X}" data-val="true">👍</button>
                    <button class="fb-btn ${f.feedback==="ThumbsDown"?"active":""}" data-fb-idx="${X}" data-val="false">👎</button>
                  </div>`:"";return`<div class="msg-row ${f.role}" ${le}>
                ${f.role==="humanagent"?'<div class="human-tag">Support Agent</div>':""}
                <div class="bubble">${f.content?O(f.content):"<em>Thinking...</em>"}</div>
                ${se}
                ${de}
              </div>`}).join("")}

          ${m.length<=1&&(((V=t==null?void 0:t.starterQuestions)==null?void 0:V.length)||0)>0?`<div class="starters">${t.starterQuestions.map(f=>`<button class="starter-btn" data-starter="${p(f)}">${p(f)}</button>`).join("")}</div>`:""}

          ${v?`
            <form class="lead-card" id="lead-form">
              <h4>Connect with ${p((t==null?void 0:t.companyName)||"our team")}</h4>
              <input class="lead-input" id="lead-name" placeholder="Your name *" required />
              <input class="lead-input" id="lead-phone" placeholder="Phone / WhatsApp" />
              <input class="lead-input" id="lead-email" type="email" placeholder="Email address" />
              <input class="lead-input" id="lead-note" placeholder="How can we help?" />
              <button class="lead-submit" type="submit">Request Callback</button>
            </form>
          `:""}
        </div>

        <form class="footer" id="chat-form">
          <div class="input-row">
            <input class="chat-input" id="chat-input" placeholder="${p(a.inputPlaceholder||"Ask a question...")}" ${C?"disabled":""} autocomplete="off" />
            <button class="send-btn" type="submit" ${C?"disabled":""}>Send</button>
          </div>
          ${a.showPoweredBy||t!=null&&t.whatsAppNumber?`
            <div class="powered">
              <span>${a.showPoweredBy?p(a.poweredByText||"AI Support Assistant"):""}</span>
              ${t!=null&&t.whatsAppNumber?`<a class="wa-link" href="https://wa.me/${p(t.whatsAppNumber.replace(/[^0-9]/g,""))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`:""}
            </div>
          `:""}
        </form>
      </div>
    `,ae();const M=d.getElementById("messages-box");M&&(M.scrollTop=M.scrollHeight)}function ae(){var o,e,a,n,I,$;(o=d.getElementById("badge-close-btn"))==null||o.addEventListener("click",i=>{i.stopPropagation(),j=!0,y()}),(e=d.getElementById("launcher-btn"))==null||e.addEventListener("click",()=>{var i;x=!x,y(),x&&((i=d.getElementById("chat-input"))==null||i.focus())}),(a=d.getElementById("close-btn"))==null||a.addEventListener("click",()=>{x=!1,y()}),(n=d.getElementById("lead-toggle-btn"))==null||n.addEventListener("click",()=>{v=!v,y()}),d.querySelectorAll("[data-starter]").forEach(i=>{i.addEventListener("click",()=>{const s=i.getAttribute("data-starter")||"";s&&q(s)})}),d.querySelectorAll("[data-fb-idx]").forEach(i=>{i.addEventListener("click",async()=>{const s=Number(i.getAttribute("data-fb-idx")),c=i.getAttribute("data-val")==="true",l=m[s];l!=null&&l.id&&(l.feedback=c?"ThumbsUp":"ThumbsDown",!c&&(t!=null&&t.enableLeadCapture)&&(v=!0),y(),await fetch(`${h}/api/widget/${encodeURIComponent(w)}/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messageId:l.id,isHelpful:c})}).catch(()=>{}))})}),(I=d.getElementById("chat-form"))==null||I.addEventListener("submit",i=>{var l;i.preventDefault();const s=d.getElementById("chat-input"),c=((l=s==null?void 0:s.value)==null?void 0:l.trim())||"";!c||C||(s&&(s.value=""),q(c))}),($=d.getElementById("lead-form"))==null||$.addEventListener("submit",async i=>{var b,u,r,k,z,T,S,L;i.preventDefault();const s=(u=(b=d.getElementById("lead-name"))==null?void 0:b.value)==null?void 0:u.trim(),c=(k=(r=d.getElementById("lead-phone"))==null?void 0:r.value)==null?void 0:k.trim(),l=(T=(z=d.getElementById("lead-email"))==null?void 0:z.value)==null?void 0:T.trim(),A=(L=(S=d.getElementById("lead-note"))==null?void 0:S.value)==null?void 0:L.trim();if(!s||!c&&!l)return;(await fetch(`${h}/api/widget/${encodeURIComponent(w)}/lead`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:N,visitorSessionId:B,name:s,email:l||null,phone:c||null,requirement:A||null,sourcePageUrl:window.location.href})})).ok&&(v=!1,m.push({role:"assistant",content:"Thank you! Our support team has received your details and will reach out shortly."}),y())})}async function q(o){var a;if(C)return;C=!0,m.push({role:"visitor",content:o});const e={role:"assistant",content:"",citations:[],feedback:"None"};m.push(e),y();try{const n=await fetch(`${h}/api/widget/${encodeURIComponent(w)}/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorSessionId:B,message:o,sourcePageUrl:window.location.href})});if(!n.ok||!n.body){e.content=t!=null&&t.enableLeadCapture?"Sorry, I could not connect right now. Please leave your details below.":"Sorry, support chat is temporarily unavailable.",v=!!(t!=null&&t.enableLeadCapture);return}const I=n.body.getReader(),$=new TextDecoder;let i="";for(;;){const{value:s,done:c}=await I.read();if(c)break;i+=$.decode(s,{stream:!0});const l=i.split(`

`);i=l.pop()||"";for(const A of l){const E=A.trim();if(E.startsWith("data:"))try{const b=JSON.parse(E.slice(5).trim());if(b.conversationId&&(N=b.conversationId),b.eventType==="token"&&b.token){e.content+=b.token;const u=d.getElementById("messages-box"),r=u==null?void 0:u.querySelectorAll(".assistant .bubble");r&&r.length>0&&(r[r.length-1].innerHTML=O(e.content),u&&(u.scrollTop=u.scrollHeight))}else b.eventType==="done"&&(e.id=b.messageId,e.citations=b.citations||[],b.suggestLeadCapture&&(v=!0))}catch{}}}}catch{e.content="Connection error. Please try again."}finally{C=!1,y(),(a=d.getElementById("chat-input"))==null||a.focus()}}async function oe(){try{const o=await fetch(`${h}/api/widget/${encodeURIComponent(w)}/config`);if(!o.ok)return;t=await o.json();const e=await fetch(`${h}/api/widget/${encodeURIComponent(w)}/history/${encodeURIComponent(B)}`);if(e.ok){const a=await e.json();Array.isArray(a)&&a.length>0&&(m=a.map(n=>({id:n.id,role:String(n.role||"assistant").toLowerCase(),content:n.content,citations:n.citations||[],feedback:n.feedback||"None"})))}m.length===0&&(t!=null&&t.welcomeMessage)&&m.push({role:"assistant",content:t.welcomeMessage}),y()}catch(o){console.warn("[TexasAI Widget] Failed to initialize:",o)}}oe()})()})();
