(function(){"use strict";(()=>{const g=document.currentScript,v=(g==null?void 0:g.getAttribute("data-key"))||window.__TEXAS_AI_BOT_KEY__||"";if(!v){console.warn("[TexasAI Widget] Missing data-key attribute.");return}let x=(g==null?void 0:g.getAttribute("data-api"))||window.__TEXAS_AI_API_URL__||"";if(!x&&(g!=null&&g.src))try{x=new URL(g.src).origin}catch{x=window.location.origin}x=x.replace(/\/+$/,"");const M=`texas_ai_session_${v}`;let I=localStorage.getItem(M)||"";I||(I=(crypto.randomUUID?crypto.randomUUID():`${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/-/g,""),localStorage.setItem(M,I));let e=null,U=null,w=!1,C=!1,k=!1,P=!1,y=[];const _=document.createElement("div");_.id="texas-ai-chatbot-root",document.body.appendChild(_);const i=_.attachShadow({mode:"open"}),ae=/[\u0600-\u06FF]/;function d(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function j(a){let t=d(a);return t=t.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"),t=t.replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>'),t.replace(/\n/g,"<br>")}function N(a,t){return a==="robot"?`<svg width="${t}" height="${t}" viewBox="0 0 64 64" fill="none">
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
			</svg>`:a==="spark"?`<svg width="${t}" height="${t}" viewBox="0 0 64 64" fill="none">
				<circle cx="32" cy="32" r="22" fill="rgba(255,255,255,0.18)" stroke="currentColor" stroke-width="2.5"/>
				<path class="tx-twinkle" d="M32 14l4.2 13.8L50 32l-13.8 4.2L32 50l-4.2-13.8L14 32l13.8-4.2L32 14z" fill="#fde047"/>
				<circle class="tx-bob" cx="48" cy="17" r="3" fill="#fff"/>
			</svg>`:a==="owl"?`<svg width="${t}" height="${t}" viewBox="0 0 64 64" fill="none">
				<path d="M16 20l6-7 10 5 10-5 6 7v20c0 9-7.2 16-16 16s-16-7-16-16V20z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<circle cx="24" cy="31" r="7" fill="#fff"/>
				<circle cx="40" cy="31" r="7" fill="#fff"/>
				<g class="tx-blink">
					<circle cx="24" cy="31" r="3.2" fill="#0f172a"/>
					<circle cx="40" cy="31" r="3.2" fill="#0f172a"/>
				</g>
				<path d="M29 39l3 5 3-5h-6z" fill="#f59e0b"/>
			</svg>`:a==="fox"?`<svg width="${t}" height="${t}" viewBox="0 0 64 64" fill="none">
				<path d="M14 14l11 10h14l11-10 3 22c0 10-9.4 18-21 18S11 46 11 36l3-22z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<g class="tx-blink">
					<circle cx="24" cy="33" r="2.8" fill="#0f172a"/>
					<circle cx="40" cy="33" r="2.8" fill="#0f172a"/>
				</g>
				<circle cx="32" cy="43" r="3" fill="#0f172a"/>
			</svg>`:`<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`}function re(a,t){if(a.mascotType==="custom"&&t)return`<img class="launcher-img" src="${d(t)}" alt="Chat mascot" />`;const f=a.launcherSize==="lg"?34:a.launcherSize==="sm"?24:28;return N(a.mascotType,f)}function oe(a,t){return t&&(a.mascotType==="custom"||a.mascotType==="icon")?`<img src="${d(t)}" alt="Logo" />`:a.mascotType!=="icon"&&a.mascotType!=="custom"?N(a.mascotType,26):d(((e==null?void 0:e.companyName)||"AI").slice(0,2).toUpperCase())}function $(){var Y,q,F,W,J,K,G,Q,V,X,Z,ee;const a=(e==null?void 0:e.primaryColor)||"#2563eb",t={mascotType:((Y=e==null?void 0:e.widgetDesign)==null?void 0:Y.mascotType)||(e!=null&&e.logoUrl?"custom":"icon"),launcherAnimation:((q=e==null?void 0:e.widgetDesign)==null?void 0:q.launcherAnimation)||"float",launcherShape:((F=e==null?void 0:e.widgetDesign)==null?void 0:F.launcherShape)||"circle",launcherSize:((W=e==null?void 0:e.widgetDesign)==null?void 0:W.launcherSize)||"md",launcherText:((J=e==null?void 0:e.widgetDesign)==null?void 0:J.launcherText)??null,greetingBadge:((K=e==null?void 0:e.widgetDesign)==null?void 0:K.greetingBadge)??null,panelStyle:((G=e==null?void 0:e.widgetDesign)==null?void 0:G.panelStyle)||"modern",headerStyle:((Q=e==null?void 0:e.widgetDesign)==null?void 0:Q.headerStyle)||"gradient",accentColor:((V=e==null?void 0:e.widgetDesign)==null?void 0:V.accentColor)||"#0ea5e9",borderRadius:((X=e==null?void 0:e.widgetDesign)==null?void 0:X.borderRadius)||18,showPoweredBy:((Z=e==null?void 0:e.widgetDesign)==null?void 0:Z.showPoweredBy)??!0},l=(e==null?void 0:e.widgetPosition)==="bottom-left"?"left: 20px;":"right: 20px;",b=t.launcherSize==="lg"?68:t.launcherSize==="sm"?50:58,m=t.launcherShape==="pill"&&!w&&!!(t.launcherText||"").trim(),o=t.launcherShape==="rounded"?"18px":"999px",s=t.headerStyle==="gradient"?`linear-gradient(135deg, ${a}, ${t.accentColor})`:a,r=t.panelStyle==="dark",n=t.panelStyle==="glass",T=r?"#0f172a":n?"rgba(255,255,255,0.88)":"#ffffff",B=r?"rgba(148,163,184,0.22)":"#e2e8f0",p=r?"#0b1220":n?"rgba(248,250,252,0.72)":"#f8fafc",u=r?"#1e293b":"#ffffff",h=r?"#f1f5f9":"#0f172a",A=r?"rgba(148,163,184,0.2)":"#e2e8f0",L=r?"#0f172a":n?"rgba(255,255,255,0.85)":"#ffffff",E=r?"#1e293b":"#f8fafc",z=r?"#f8fafc":"#0f172a",S=r?"rgba(148,163,184,0.28)":"#cbd5e1",se=!w&&t.launcherAnimation!=="none"?`anim-${t.launcherAnimation}`:"",H=b+32;i.innerHTML=`
      <style>
        :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        * { box-sizing: border-box; }
        @keyframes tx-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes tx-pulse { 0% { box-shadow: 0 0 0 0 ${a}66, 0 10px 25px rgba(15,23,42,0.28); } 70% { box-shadow: 0 0 0 14px ${a}00, 0 10px 25px rgba(15,23,42,0.28); } 100% { box-shadow: 0 0 0 0 ${a}00, 0 10px 25px rgba(15,23,42,0.28); } }
        @keyframes tx-wiggle { 0%, 82%, 100% { transform: rotate(0deg); } 86% { transform: rotate(-9deg) scale(1.04); } 90% { transform: rotate(9deg) scale(1.04); } 94% { transform: rotate(-5deg); } }
        @keyframes tx-blink { 0%, 46%, 50%, 100% { transform: scaleY(1); } 48% { transform: scaleY(0.1); } }
        @keyframes tx-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
        @keyframes tx-twinkle { 0%, 100% { transform: scale(1) rotate(0deg); } 50% { transform: scale(1.08) rotate(8deg); } }
        .tx-blink { transform-box: fill-box; transform-origin: center; animation: tx-blink 4s infinite; }
        .tx-bob { animation: tx-bob 2.2s ease-in-out infinite; }
        .tx-twinkle { transform-box: fill-box; transform-origin: center; animation: tx-twinkle 2.8s ease-in-out infinite; }
        .launcher {
          position: fixed; bottom: 20px; ${l} z-index: 2147483000;
          height: ${b}px; ${m?"padding: 0 18px 0 12px; gap: 9px; width: auto;":`width: ${b}px; padding: 0;`}
          border-radius: ${o}; border: none;
          background: ${s}; color: #fff; cursor: pointer;
          box-shadow: 0 10px 25px rgba(15,23,42,0.28);
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          overflow: hidden;
        }
        .launcher.anim-float { animation: tx-float 3s ease-in-out infinite; }
        .launcher.anim-pulse { animation: tx-pulse 2.2s infinite; }
        .launcher.anim-wiggle { animation: tx-wiggle 4.2s ease-in-out infinite; }
        .launcher:hover { transform: translateY(-2px) scale(1.04); animation-play-state: paused; }
        .launcher-img { width: ${m?`${b-16}px`:"100%"}; height: ${m?`${b-16}px`:"100%"}; object-fit: cover; border-radius: ${m?"999px":"0"}; }
        .launcher-label { font-size: 13px; font-weight: 700; white-space: nowrap; letter-spacing: -0.01em; }
        .greeting-pill {
          position: fixed; bottom: ${b+30}px; ${l} z-index: 2147482999;
          background: ${r?"#1e293b":"#ffffff"}; color: ${r?"#f8fafc":"#0f172a"};
          border: 1px solid ${B}; border-radius: 14px;
          padding: 9px 30px 9px 13px; font-size: 12.5px; font-weight: 500; max-width: 240px;
          box-shadow: 0 12px 28px rgba(15,23,42,0.16); line-height: 1.35;
        }
        .greeting-close {
          position: absolute; top: 5px; right: 7px; border: none; background: transparent;
          color: #94a3b8; cursor: pointer; font-size: 12px; line-height: 1; padding: 2px 4px;
        }
        .panel {
          position: fixed; bottom: ${H}px; ${l} z-index: 2147483000;
          width: min(390px, calc(100vw - 24px)); height: min(580px, calc(100vh - ${H+24}px));
          background: ${T}; ${n?"backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);":""}
          border: 1px solid ${B}; border-radius: ${t.borderRadius}px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.24);
          display: ${w?"flex":"none"}; flex-direction: column; overflow: hidden;
        }
        .header {
          background: ${s}; color: #fff; padding: 14px 16px;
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
          flex: 1; overflow-y: auto; padding: 14px; background: ${p};
          display: flex; flex-direction: column; gap: 10px;
        }
        .msg-row { display: flex; flex-direction: column; max-width: 86%; }
        .msg-row.visitor { align-self: flex-end; align-items: flex-end; }
        .msg-row.assistant, .msg-row.humanagent { align-self: flex-start; align-items: flex-start; }
        .bubble {
          padding: 10px 13px; border-radius: 14px; font-size: 13px; line-height: 1.48; word-break: break-word;
        }
        .visitor .bubble { background: ${a}; color: #fff; border-bottom-right-radius: 4px; }
        .assistant .bubble, .humanagent .bubble {
          background: ${u}; color: ${h}; border: 1px solid ${A}; border-bottom-left-radius: 4px;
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
          background: ${u}; border: 1px solid ${A}; border-radius: 6px; padding: 2px 6px;
          font-size: 11px; cursor: pointer; color: #94a3b8;
        }
        .fb-btn.active { border-color: ${a}; color: ${a}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: ${u}; border: 1px solid ${S}; border-radius: 999px; padding: 6px 11px;
          font-size: 11px; color: ${h}; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${a}; color: ${a}; }
        .lead-card {
          background: ${u}; border: 1px solid ${S}; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: ${h}; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid ${S}; border-radius: 8px; font-size: 12px; outline: none;
          background: ${E}; color: ${z};
        }
        .lead-submit {
          background: ${a}; color: #fff; border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .footer {
          padding: 10px 12px; background: ${L}; border-top: 1px solid ${B};
          display: flex; flex-direction: column; gap: 6px;
        }
        .input-row { display: flex; gap: 8px; align-items: center; }
        .chat-input {
          flex: 1; padding: 10px 12px; border: 1px solid ${S}; border-radius: 12px;
          font-size: 13px; outline: none; color: ${z}; background: ${E};
        }
        .chat-input:focus { border-color: ${a}; }
        .send-btn {
          background: ${a}; color: #fff; border: none; border-radius: 12px;
          padding: 10px 14px; font-size: 13px; font-weight: 600; cursor: pointer;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      ${!w&&!P&&t.greetingBadge?`<div class="greeting-pill">${d(t.greetingBadge)}<button class="greeting-close" id="badge-close-btn" aria-label="Dismiss">×</button></div>`:""}

      <button class="launcher ${se}" id="launcher-btn" aria-label="Open support chat">
        ${w?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>':`${re(t,e==null?void 0:e.logoUrl)}${m?`<span class="launcher-label">${d(t.launcherText||"")}</span>`:""}`}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar">
              ${oe(t,e==null?void 0:e.logoUrl)}
            </div>
            <div style="min-width:0">
              <div class="title">${d((e==null?void 0:e.botName)||"Support Assistant")}</div>
              <div class="subtitle"><span class="dot"></span> ${d((e==null?void 0:e.companyName)||"Online")}</div>
            </div>
          </div>
          <div class="header-actions">
            ${e!=null&&e.enableLeadCapture?'<button class="icon-btn" id="lead-toggle-btn">Contact Team</button>':""}
            <button class="icon-btn" id="close-btn">✕</button>
          </div>
        </div>

        <div class="body" id="messages-box">
          ${y.map((c,te)=>{const le=(e==null?void 0:e.supportRtlAuto)&&ae.test(c.content)?'dir="rtl"':"",de=c.citations&&c.citations.length>0?`<div class="citations">${c.citations.map(R=>R.url?`<a class="cite-chip" href="${d(R.url)}" target="_blank" rel="noopener noreferrer">${d(R.title)}</a>`:`<span class="cite-chip">${d(R.title)}</span>`).join("")}</div>`:"",ce=c.role==="assistant"&&c.id?`<div class="feedback-bar">
                    <button class="fb-btn ${c.feedback==="ThumbsUp"?"active":""}" data-fb-idx="${te}" data-val="true">👍</button>
                    <button class="fb-btn ${c.feedback==="ThumbsDown"?"active":""}" data-fb-idx="${te}" data-val="false">👎</button>
                  </div>`:"";return`<div class="msg-row ${c.role}" ${le}>
                ${c.role==="humanagent"?'<div class="human-tag">Support Agent</div>':""}
                <div class="bubble">${c.content?j(c.content):"<em>Thinking...</em>"}</div>
                ${de}
                ${ce}
              </div>`}).join("")}

          ${y.length<=1&&(((ee=e==null?void 0:e.starterQuestions)==null?void 0:ee.length)||0)>0?`<div class="starters">${e.starterQuestions.map(c=>`<button class="starter-btn" data-starter="${d(c)}">${d(c)}</button>`).join("")}</div>`:""}

          ${k?`
            <form class="lead-card" id="lead-form">
              <h4>Connect with ${d((e==null?void 0:e.companyName)||"our team")}</h4>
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
            <input class="chat-input" id="chat-input" placeholder="Ask a question..." ${C?"disabled":""} autocomplete="off" />
            <button class="send-btn" type="submit" ${C?"disabled":""}>Send</button>
          </div>
          ${t.showPoweredBy||e!=null&&e.whatsAppNumber?`
            <div class="powered">
              <span>${t.showPoweredBy?"AI Support Assistant":""}</span>
              ${e!=null&&e.whatsAppNumber?`<a class="wa-link" href="https://wa.me/${d(e.whatsAppNumber.replace(/[^0-9]/g,""))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`:""}
            </div>
          `:""}
        </form>
      </div>
    `,ne();const D=i.getElementById("messages-box");D&&(D.scrollTop=D.scrollHeight)}function ne(){var a,t,f,l,b,m;(a=i.getElementById("badge-close-btn"))==null||a.addEventListener("click",o=>{o.stopPropagation(),P=!0,$()}),(t=i.getElementById("launcher-btn"))==null||t.addEventListener("click",()=>{var o;w=!w,$(),w&&((o=i.getElementById("chat-input"))==null||o.focus())}),(f=i.getElementById("close-btn"))==null||f.addEventListener("click",()=>{w=!1,$()}),(l=i.getElementById("lead-toggle-btn"))==null||l.addEventListener("click",()=>{k=!k,$()}),i.querySelectorAll("[data-starter]").forEach(o=>{o.addEventListener("click",()=>{const s=o.getAttribute("data-starter")||"";s&&O(s)})}),i.querySelectorAll("[data-fb-idx]").forEach(o=>{o.addEventListener("click",async()=>{const s=Number(o.getAttribute("data-fb-idx")),r=o.getAttribute("data-val")==="true",n=y[s];n!=null&&n.id&&(n.feedback=r?"ThumbsUp":"ThumbsDown",!r&&(e!=null&&e.enableLeadCapture)&&(k=!0),$(),await fetch(`${x}/api/widget/${encodeURIComponent(v)}/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messageId:n.id,isHelpful:r})}).catch(()=>{}))})}),(b=i.getElementById("chat-form"))==null||b.addEventListener("submit",o=>{var n;o.preventDefault();const s=i.getElementById("chat-input"),r=((n=s==null?void 0:s.value)==null?void 0:n.trim())||"";!r||C||(s&&(s.value=""),O(r))}),(m=i.getElementById("lead-form"))==null||m.addEventListener("submit",async o=>{var p,u,h,A,L,E,z,S;o.preventDefault();const s=(u=(p=i.getElementById("lead-name"))==null?void 0:p.value)==null?void 0:u.trim(),r=(A=(h=i.getElementById("lead-phone"))==null?void 0:h.value)==null?void 0:A.trim(),n=(E=(L=i.getElementById("lead-email"))==null?void 0:L.value)==null?void 0:E.trim(),T=(S=(z=i.getElementById("lead-note"))==null?void 0:z.value)==null?void 0:S.trim();if(!s||!r&&!n)return;(await fetch(`${x}/api/widget/${encodeURIComponent(v)}/lead`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:U,visitorSessionId:I,name:s,email:n||null,phone:r||null,requirement:T||null,sourcePageUrl:window.location.href})})).ok&&(k=!1,y.push({role:"assistant",content:"Thank you! Our support team has received your details and will reach out shortly."}),$())})}async function O(a){var f;if(C)return;C=!0,y.push({role:"visitor",content:a});const t={role:"assistant",content:"",citations:[],feedback:"None"};y.push(t),$();try{const l=await fetch(`${x}/api/widget/${encodeURIComponent(v)}/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorSessionId:I,message:a,sourcePageUrl:window.location.href})});if(!l.ok||!l.body){t.content=e!=null&&e.enableLeadCapture?"Sorry, I could not connect right now. Please leave your details below.":"Sorry, support chat is temporarily unavailable.",k=!!(e!=null&&e.enableLeadCapture);return}const b=l.body.getReader(),m=new TextDecoder;let o="";for(;;){const{value:s,done:r}=await b.read();if(r)break;o+=m.decode(s,{stream:!0});const n=o.split(`

`);o=n.pop()||"";for(const T of n){const B=T.trim();if(B.startsWith("data:"))try{const p=JSON.parse(B.slice(5).trim());if(p.conversationId&&(U=p.conversationId),p.eventType==="token"&&p.token){t.content+=p.token;const u=i.getElementById("messages-box"),h=u==null?void 0:u.querySelectorAll(".assistant .bubble");h&&h.length>0&&(h[h.length-1].innerHTML=j(t.content),u&&(u.scrollTop=u.scrollHeight))}else p.eventType==="done"&&(t.id=p.messageId,t.citations=p.citations||[],p.suggestLeadCapture&&(k=!0))}catch{}}}}catch{t.content="Connection error. Please try again."}finally{C=!1,$(),(f=i.getElementById("chat-input"))==null||f.focus()}}async function ie(){try{const a=await fetch(`${x}/api/widget/${encodeURIComponent(v)}/config`);if(!a.ok)return;e=await a.json();const t=await fetch(`${x}/api/widget/${encodeURIComponent(v)}/history/${encodeURIComponent(I)}`);if(t.ok){const f=await t.json();Array.isArray(f)&&f.length>0&&(y=f.map(l=>({id:l.id,role:String(l.role||"assistant").toLowerCase(),content:l.content,citations:l.citations||[],feedback:l.feedback||"None"})))}y.length===0&&(e!=null&&e.welcomeMessage)&&y.push({role:"assistant",content:e.welcomeMessage}),$()}catch(a){console.warn("[TexasAI Widget] Failed to initialize:",a)}}ie()})()})();
