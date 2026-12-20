(function(){"use strict";(()=>{const w=document.currentScript,B=(w==null?void 0:w.getAttribute("data-key"))||window.__TEXAS_AI_BOT_KEY__||"";if(!B){console.warn("[TexasAI Widget] Missing data-key attribute.");return}let k=(w==null?void 0:w.getAttribute("data-api"))||window.__TEXAS_AI_API_URL__||"";if(!k&&(w!=null&&w.src))try{k=new URL(w.src).origin}catch{k=window.location.origin}k=k.replace(/\/+$/,"");const O=`texas_ai_session_${B}`;let I=localStorage.getItem(O)||"";I||(I=(crypto.randomUUID?crypto.randomUUID():`${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/-/g,""),localStorage.setItem(O,I));let o=null,W=null,v=!1,T=!1,A=!1,H=!1,h=[];const M=document.createElement("div");M.id="texas-ai-chatbot-root",M.style.cssText="display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;transform:none!important;",document.body.appendChild(M);const f=M.attachShadow({mode:"open"}),re=/[\u0600-\u06FF]/;function x(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Y(a){let e=x(a);e=e.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"),e=e.replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>');const t=e.split(`
`),s=[];for(const y of t){const m=y.match(/^\s*(?:\*|-|•)\s+(.+)$/);m?s.push(`<div class="tx-li"><span class="tx-bullet">•</span><span>${m[1]}</span></div>`):s.push(y)}return s.join("<br>").replace(/<\/div><br><div class="tx-li">/g,'</div><div class="tx-li">').replace(/<\/div><br>/g,"</div>")}function q(a){try{const e=a?new Date(a):new Date;return Number.isNaN(e.getTime())?"":e.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}catch{return""}}function G(a,e){return a==="robot"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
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
			</svg>`:a==="spark"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
				<circle cx="32" cy="32" r="22" fill="rgba(255,255,255,0.18)" stroke="currentColor" stroke-width="2.5"/>
				<path class="tx-twinkle" d="M32 14l4.2 13.8L50 32l-13.8 4.2L32 50l-4.2-13.8L14 32l13.8-4.2L32 14z" fill="#fde047"/>
				<circle class="tx-bob" cx="48" cy="17" r="3" fill="#fff"/>
			</svg>`:a==="owl"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
				<path d="M16 20l6-7 10 5 10-5 6 7v20c0 9-7.2 16-16 16s-16-7-16-16V20z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<circle cx="24" cy="31" r="7" fill="#fff"/>
				<circle cx="40" cy="31" r="7" fill="#fff"/>
				<g class="tx-blink">
					<circle cx="24" cy="31" r="3.2" fill="#0f172a"/>
					<circle cx="40" cy="31" r="3.2" fill="#0f172a"/>
				</g>
				<path d="M29 39l3 5 3-5h-6z" fill="#f59e0b"/>
			</svg>`:a==="fox"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
				<path d="M14 14l11 10h14l11-10 3 22c0 10-9.4 18-21 18S11 46 11 36l3-22z" fill="rgba(255,255,255,0.22)" stroke="currentColor" stroke-width="3"/>
				<g class="tx-blink">
					<circle cx="24" cy="33" r="2.8" fill="#0f172a"/>
					<circle cx="40" cy="33" r="2.8" fill="#0f172a"/>
				</g>
				<circle cx="32" cy="43" r="3" fill="#0f172a"/>
			</svg>`:`<svg width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`}function ne(a,e){if(a.mascotType==="custom"&&e)return`<img class="launcher-img" src="${x(e)}" alt="Chat mascot" />`;const t=a.launcherSize==="lg"?34:a.launcherSize==="sm"?24:28;return G(a.mascotType,t)}function ie(a,e){return e&&(a.mascotType==="custom"||a.mascotType==="icon")?`<img src="${x(e)}" alt="Logo" />`:a.mascotType!=="icon"&&a.mascotType!=="custom"?G(a.mascotType,26):x(((o==null?void 0:o.companyName)||"AI").slice(0,2).toUpperCase())}let J="";function se(a){if(!a||a==="system")return;const e=a.replace(/[^a-zA-Z0-9 \-]/g,"").trim();if(!e||J===e)return;J=e;const t=`tx-gfont-${e.toLowerCase().replace(/\s+/g,"-")}`;if(document.getElementById(t))return;const s=document.createElement("link");s.id=t,s.rel="stylesheet",s.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(e)}:wght@400;500;600;700&display=swap`,document.head.appendChild(s)}function S(){var te,oe;const a=(o==null?void 0:o.primaryColor)||"#2563eb",e=o==null?void 0:o.widgetDesign,t={mascotType:(e==null?void 0:e.mascotType)||(o!=null&&o.logoUrl?"custom":"icon"),launcherAnimation:(e==null?void 0:e.launcherAnimation)||"float",launcherShape:(e==null?void 0:e.launcherShape)||"circle",launcherSize:(e==null?void 0:e.launcherSize)||"md",launcherText:(e==null?void 0:e.launcherText)??null,greetingBadge:(e==null?void 0:e.greetingBadge)??null,panelStyle:(e==null?void 0:e.panelStyle)||"modern",headerStyle:(e==null?void 0:e.headerStyle)||"gradient",accentColor:(e==null?void 0:e.accentColor)||"#0ea5e9",borderRadius:(e==null?void 0:e.borderRadius)||18,showPoweredBy:(e==null?void 0:e.showPoweredBy)??!0,fontFamily:(e==null?void 0:e.fontFamily)||"system",customFontName:(e==null?void 0:e.customFontName)??null,fontSize:(e==null?void 0:e.fontSize)||"md",gradientAngle:(e==null?void 0:e.gradientAngle)||135,bubbleStyle:(e==null?void 0:e.bubbleStyle)||"rounded",chatWallpaper:(e==null?void 0:e.chatWallpaper)||"clean",panelWidth:(e==null?void 0:e.panelWidth)||"standard",headerSubtitle:(e==null?void 0:e.headerSubtitle)??null,inputPlaceholder:(e==null?void 0:e.inputPlaceholder)??null,poweredByText:(e==null?void 0:e.poweredByText)??null,showCitations:(e==null?void 0:e.showCitations)??!0,showFeedback:(e==null?void 0:e.showFeedback)??!0},s=t.fontFamily==="custom"?(t.customFontName||"").trim():t.fontFamily;se(s);const y=s&&s!=="system"?`"${s.replace(/"/g,"")}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`:'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',m=t.fontSize==="lg"?"14px":t.fontSize==="sm"?"12px":"13px",d=(o==null?void 0:o.widgetPosition)==="bottom-left"?"left: 20px;":"right: 20px;",p=t.launcherSize==="lg"?68:t.launcherSize==="sm"?50:58,u=t.launcherShape==="pill"&&!v&&!!(t.launcherText||"").trim(),E=t.launcherShape==="rounded"?"18px":"999px",R=t.panelWidth==="wide"?"435px":t.panelWidth==="compact"?"355px":"390px",C=t.bubbleStyle==="pill"?"20px":t.bubbleStyle==="sharp"?"8px":"14px",g=t.headerStyle==="gradient"?`background-color: ${a}; background-image: linear-gradient(${t.gradientAngle}deg, ${a} 0%, ${t.accentColor} 100%);`:`background-color: ${a}; background-image: none;`,l=t.panelStyle==="dark",$=t.panelStyle==="glass",i=t.panelStyle==="whatsapp",n=t.panelStyle==="instagram",r=t.panelStyle==="imessage",U=!l,ce=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64' fill='none'%3E%3Ccircle cx='14' cy='14' r='4' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5'/%3E%3Cpath d='M44 10l5 5-5 5' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5' stroke-linecap='round'/%3E%3Crect x='40' y='40' width='10' height='8' rx='3' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5'/%3E%3Cpath d='M12 46c3-3 7-3 10 0' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E")`,V="linear-gradient(135deg, #5b51d8 0%, #833ab4 45%, #c13584 82%, #e1306c 100%)",pe=i?"#efeae2":n||r?"#ffffff":l?"#0f172a":$?"rgba(255,255,255,0.88)":"#ffffff",F=i?"rgba(0,0,0,0.1)":n?"#dbdbdb":r?"rgba(0,0,0,0.12)":l?"rgba(148,163,184,0.22)":"#e2e8f0",_=i?"#efeae2":n||r?"#ffffff":l?"#0b1220":$?"rgba(248,250,252,0.72)":"#f8fafc",fe=l?"rgba(148,163,184,0.16)":"rgba(15,23,42,0.08)",be=i?`background-color: #efeae2; background-image: ${ce}; background-size: 72px 72px;`:n||r?"background-color: #ffffff;":t.chatWallpaper==="dots"?`background-color: ${_}; background-image: radial-gradient(${fe} 1.2px, transparent 1.2px); background-size: 16px 16px;`:t.chatWallpaper==="mesh"?`background-color: ${_}; background-image: radial-gradient(circle at 12% 14%, ${a}1c 0%, transparent 48%), radial-gradient(circle at 88% 85%, ${t.accentColor}1c 0%, transparent 50%);`:t.chatWallpaper==="gradient"?`background-color: ${_}; background-image: linear-gradient(${t.gradientAngle}deg, ${a}14 0%, ${t.accentColor}14 100%);`:`background-color: ${_};`,ue=i?"background: #075e54; color: #ffffff;":n?"background: #ffffff; color: #0f172a; border-bottom: 1px solid #efefef;":r?"background: rgba(245,245,247,0.92); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); color: #0f172a; border-bottom: 1px solid rgba(15,23,42,0.08);":`${g} color: #ffffff;`,ge=n||r?"#64748b":"rgba(255,255,255,0.88)",xe=n||r?"background: rgba(15,23,42,0.06); color: #0f172a;":"background: rgba(255,255,255,0.16); color: #ffffff;",he=n||r?"background: rgba(15,23,42,0.12);":"background: rgba(255,255,255,0.28);",me=i?"background: #d9fdd3; color: #111b21; border-radius: 12px; border-top-right-radius: 2px; box-shadow: 0 1px 1.5px rgba(11,20,26,0.13);":n?`background: ${V}; color: #ffffff; border-radius: 22px; border-bottom-right-radius: 6px;`:r?"background: #007aff; color: #ffffff; border-radius: 18px; border-bottom-right-radius: 5px;":`${g} color: #ffffff; border-radius: ${C}; border-bottom-right-radius: 4px;`,$e=i?"background: #ffffff; color: #111b21; border: none; border-radius: 12px; border-top-left-radius: 2px; box-shadow: 0 1px 1.5px rgba(11,20,26,0.13);":n?"background: #efefef; color: #0f172a; border: none; border-radius: 22px; border-bottom-left-radius: 6px;":r?"background: #e9e9eb; color: #000000; border: none; border-radius: 18px; border-bottom-left-radius: 5px;":`background: ${l?"#1e293b":"#ffffff"}; color: ${l?"#f1f5f9":"#0f172a"}; border: 1px solid ${l?"rgba(148,163,184,0.2)":"#e2e8f0"}; border-radius: ${C}; border-bottom-left-radius: 4px;`,P=l?"#1e293b":"#ffffff",Q=l?"#f1f5f9":"#0f172a",ye=l?"rgba(148,163,184,0.2)":"#e2e8f0",we=i?"#f0f2f5":n||r?"#ffffff":l?"#0f172a":$?"rgba(255,255,255,0.85)":"#ffffff",X=i||n||r?"#ffffff":l?"#1e293b":"#f8fafc",Z=i||n||r||U?"#0f172a":"#f8fafc",L=i?"transparent":n?"#dbdbdb":r?"#c7c7cc":l?"rgba(148,163,184,0.28)":"#cbd5e1",ke=i?"background: #00a884; color: #ffffff;":n?`background: ${V}; color: #ffffff;`:r?"background: #007aff; color: #ffffff;":`${g} color: #ffffff;`,ve=r?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>':'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>',Se='<svg width="14" height="10" viewBox="0 0 16 11" fill="none" style="display:inline-block;vertical-align:-1px;margin-left:3px;"><path d="M11.5 1.5L5.2 8.2L2.5 5.5" stroke="#53bdeb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 1.5L8.2 8.2L6.8 6.8" stroke="#53bdeb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',D=!!(o!=null&&o.logoUrl)&&(t.mascotType==="custom"||t.mascotType==="icon"),Ce=t.mascotType==="custom"&&!!(o!=null&&o.logoUrl)&&!v&&!u,Be=h.reduce((c,z,ae)=>z.role==="visitor"?ae:c,-1),Ae=!v&&t.launcherAnimation!=="none"?`anim-${t.launcherAnimation}`:"",ee=p+32;f.innerHTML=`
      <style>
        :host { all: initial; font-family: ${y}; }
        * { box-sizing: border-box; font-family: inherit; }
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
          position: fixed; bottom: 20px; ${d} z-index: 2147483000;
          height: ${p}px; ${Ce?`width: auto; max-width: ${Math.round(p*2.4)}px; padding: 0; border-radius: 0; background: transparent; box-shadow: none; overflow: visible;`:`${u?"padding: 0 18px 0 12px; gap: 9px; width: auto;":`width: ${p}px; padding: 0;`} border-radius: ${E}; ${g} box-shadow: 0 10px 25px rgba(15,23,42,0.28); overflow: hidden;`}
          border: none; color: #fff; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .launcher.anim-float { animation: tx-float 3s ease-in-out infinite; }
        .launcher.anim-pulse { animation: tx-pulse 2.2s infinite; }
        .launcher.anim-wiggle { animation: tx-wiggle 4.2s ease-in-out infinite; }
        .launcher:hover { transform: translateY(-2px) scale(1.04); animation-play-state: paused; }
        .launcher-img {
          ${u?`height: ${p-14}px; width: auto; max-width: ${p+12}px; border-radius: 0;`:"height: 100%; width: auto; max-width: 100%; border-radius: 0; filter: drop-shadow(0 8px 16px rgba(15,23,42,0.22));"}
          object-fit: contain; display: block;
        }
        .launcher-label { font-size: ${m}; font-weight: 700; white-space: nowrap; letter-spacing: -0.01em; }
        .greeting-pill {
          position: fixed; bottom: ${p+30}px; ${d} z-index: 2147482999;
          background: ${l?"#1e293b":"#ffffff"}; color: ${l?"#f8fafc":"#0f172a"};
          border: 1px solid ${F}; border-radius: 14px;
          padding: 9px 30px 9px 13px; font-size: 12.5px; font-weight: 500; max-width: 240px;
          box-shadow: 0 12px 28px rgba(15,23,42,0.16); line-height: 1.35;
        }
        .greeting-close {
          position: absolute; top: 5px; right: 7px; border: none; background: transparent;
          color: #94a3b8; cursor: pointer; font-size: 12px; line-height: 1; padding: 2px 4px;
        }
        .panel {
          position: fixed; bottom: ${ee}px; ${d} z-index: 2147483000;
          width: min(${R}, calc(100vw - 24px)); height: min(580px, calc(100vh - ${ee+24}px));
          background: ${pe}; ${$?"backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);":""}
          border: 1px solid ${F}; border-radius: ${t.borderRadius}px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.24);
          display: ${v?"flex":"none"}; flex-direction: column; overflow: hidden;
        }
        .header {
          ${ue} padding: 13px 15px;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
        }
        .header-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .avatar-wrap {
          ${n&&!D?"padding: 2px; background: linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); border-radius: 50%; flex-shrink: 0;":"flex-shrink: 0;"}
        }
        .avatar {
          height: 36px;
          ${D?"width: auto; max-width: 68px; border-radius: 0; background: transparent; border: none;":`width: 38px; height: 38px; border-radius: ${i||n||r?"50%":"12px"}; background: ${n?"#f1f5f9":r?"#e5e7eb":"rgba(255,255,255,0.2)"}; ${n?"border: 2px solid #ffffff;":""}`}
          color: ${n||r?"#0f172a":"#ffffff"};
          display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; overflow: hidden;
        }
        .avatar img { width: auto; max-width: 100%; height: 100%; object-fit: contain; display: block; }
        .title { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .subtitle { font-size: 11px; color: ${ge}; display: flex; align-items: center; gap: 5px; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: ${i?"#25d366":"#22c55e"}; display: inline-block; }
        .header-actions { display: flex; align-items: center; gap: 6px; }
        .icon-btn {
          ${xe} border: none; border-radius: ${i||n||r?"999px":"8px"};
          padding: 5px 9px; font-size: 11px; cursor: pointer; font-weight: 600;
        }
        .icon-btn:hover { ${he} }
        .body {
          flex: 1; overflow-y: auto; padding: 14px; ${be}
          display: flex; flex-direction: column; gap: 8px;
        }
        .date-divider {
          align-self: center; font-size: 10.5px; font-weight: 600;
          color: ${i?"#54656f":"#8e8e93"};
          background: ${i?"rgba(255,255,255,0.88)":"transparent"};
          padding: ${i?"3px 10px":"2px 6px"}; border-radius: 8px;
          ${i?"box-shadow: 0 1px 1px rgba(11,20,26,0.08);":""} margin-bottom: 2px;
        }
        .msg-row { display: flex; flex-direction: column; max-width: 85%; }
        .msg-row.visitor { align-self: flex-end; align-items: flex-end; }
        .msg-row.assistant, .msg-row.humanagent { align-self: flex-start; align-items: flex-start; }
        .bubble {
          padding: ${i?"7px 10px 6px":"10px 14px"}; font-size: ${m}; line-height: 1.48; word-break: break-word;
        }
        .tx-li { display: flex; align-items: flex-start; gap: 6px; margin-top: 3px; }
        .tx-bullet { font-weight: 700; opacity: 0.78; flex-shrink: 0; }
        .wa-meta {
          display: flex; align-items: center; justify-content: flex-end; gap: 2px;
          font-size: 10px; color: #667781; margin-top: 3px; line-height: 1;
        }
        .status-caption { font-size: 10px; color: #8e8e93; font-weight: 500; margin-top: 2px; padding: 0 4px; }
        .visitor .bubble { ${me} }
        .assistant .bubble, .humanagent .bubble { ${$e} }
        .human-tag { font-size: 10px; font-weight: 700; color: #059669; margin-bottom: 3px; }
        .citations { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
        .cite-chip {
          font-size: 10px; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;
          border-radius: 999px; padding: 2px 8px; text-decoration: none; max-width: 220px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .feedback-bar { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
        .fb-btn {
          background: ${P}; border: 1px solid ${ye}; border-radius: 6px; padding: 2px 6px;
          font-size: 11px; cursor: pointer; color: #94a3b8;
        }
        .fb-btn.active { border-color: ${a}; color: ${a}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: ${P}; border: 1px solid ${L}; border-radius: 999px; padding: 6px 11px;
          font-size: 11.5px; color: ${Q}; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${a}; color: ${a}; }
        .lead-card {
          background: ${P}; border: 1px solid ${L}; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: ${Q}; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid ${L}; border-radius: 8px; font-size: 12px; outline: none;
          background: ${X}; color: ${Z};
        }
        .lead-submit {
          ${ke} border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .footer {
          padding: ${i||n||r?"8px 12px":"10px 12px"}; background: ${we};
          border-top: 1px solid ${i?"rgba(0,0,0,0.06)":F};
          display: flex; flex-direction: column; gap: 5px;
        }
        .input-row {
          display: flex; gap: ${n||r?"6px":"8px"}; align-items: center;
          ${n||r?`border: 1px solid ${L}; border-radius: 999px; padding: 4px 5px 4px 14px; background: #ffffff;`:""}
        }
        .input-row:focus-within { ${n||r?`border-color: ${r?"#007aff":"#a855f7"};`:""} }
        .chat-input {
          flex: 1;
          padding: ${n||r?"6px 4px":i?"9px 14px":"10px 12px"};
          border: ${n||r?"none":`1px solid ${L}`};
          border-radius: ${i?"999px":"12px"};
          ${i?"box-shadow: 0 1px 2px rgba(0,0,0,0.06);":""}
          font-size: ${m}; outline: none; color: ${Z}; background: ${n||r?"transparent":X};
          min-width: 0;
        }
        .chat-input:focus { ${!n&&!r&&!i?`border-color: ${a};`:""} }
        .send-btn {
          ${n?"background: transparent; color: #0095f6; padding: 6px 10px; font-weight: 700;":r?"background: #007aff; color: #ffffff; width: 30px; height: 30px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;":i?"background: #00a884; color: #ffffff; width: 38px; height: 38px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,168,132,0.28);":`${g} color: #fff; border-radius: 12px; padding: 10px 14px; font-weight: 600;`}
          border: none; font-size: ${m}; cursor: pointer; flex-shrink: 0;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      ${!v&&!H&&t.greetingBadge?`<div class="greeting-pill">${x(t.greetingBadge)}<button class="greeting-close" id="badge-close-btn" aria-label="Dismiss">×</button></div>`:""}

      <button class="launcher ${Ae}" id="launcher-btn" aria-label="Open support chat">
        ${v?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>':`${ne(t,o==null?void 0:o.logoUrl)}${u?`<span class="launcher-label">${x(t.launcherText||"")}</span>`:""}`}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar-wrap">
              <div class="avatar">
                ${ie(t,o==null?void 0:o.logoUrl)}
              </div>
            </div>
            <div style="min-width:0">
              <div class="title">${x((o==null?void 0:o.botName)||"Support Assistant")}</div>
              <div class="subtitle"><span class="dot"></span> ${x(t.headerSubtitle||(i?"online":n?"Active now":r?"iMessage • Online":(o==null?void 0:o.companyName)||"Online"))}</div>
            </div>
          </div>
          <div class="header-actions">
            ${o!=null&&o.enableLeadCapture?'<button class="icon-btn" id="lead-toggle-btn">Contact Team</button>':""}
            <button class="icon-btn" id="close-btn">✕</button>
          </div>
        </div>

        <div class="body" id="messages-box">
          ${i||r||n?`<div class="date-divider">${i?"TODAY":`Today ${q((te=h[0])==null?void 0:te.createdAt)}`}</div>`:""}
          ${h.map((c,z)=>{const Ie=(o==null?void 0:o.supportRtlAuto)&&re.test(c.content)?'dir="rtl"':"",Te=t.showCitations&&c.citations&&c.citations.length>0?`<div class="citations">${c.citations.map(j=>j.url?`<a class="cite-chip" href="${x(j.url)}" target="_blank" rel="noopener noreferrer">${x(j.title)}</a>`:`<span class="cite-chip">${x(j.title)}</span>`).join("")}</div>`:"",Ee=t.showFeedback&&c.role==="assistant"&&c.id?`<div class="feedback-bar">
                    <button class="fb-btn ${c.feedback==="ThumbsUp"?"active":""}" data-fb-idx="${z}" data-val="true">👍</button>
                    <button class="fb-btn ${c.feedback==="ThumbsDown"?"active":""}" data-fb-idx="${z}" data-val="false">👎</button>
                  </div>`:"",ze=i?`<div class="wa-meta"><span>${q(c.createdAt)}</span>${c.role==="visitor"?Se:""}</div>`:"",Le=c.role==="visitor"&&z===Be?r?'<div class="status-caption">Delivered</div>':n&&z<h.length-1?'<div class="status-caption">Seen</div>':"":"";return`<div class="msg-row ${c.role}" ${Ie}>
                ${c.role==="humanagent"?'<div class="human-tag">Support Agent</div>':""}
                <div class="bubble"><div class="bubble-text">${c.content?Y(c.content):"<em>Thinking...</em>"}</div>${ze}</div>
                ${Le}
                ${Te}
                ${Ee}
              </div>`}).join("")}

          ${h.length<=1&&(((oe=o==null?void 0:o.starterQuestions)==null?void 0:oe.length)||0)>0?`<div class="starters">${o.starterQuestions.map(c=>`<button class="starter-btn" data-starter="${x(c)}">${x(c)}</button>`).join("")}</div>`:""}

          ${A?`
            <form class="lead-card" id="lead-form">
              <h4>Connect with ${x((o==null?void 0:o.companyName)||"our team")}</h4>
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
            <input class="chat-input" id="chat-input" placeholder="${x(t.inputPlaceholder||(r?"iMessage":n?"Message...":i?"Message":"Ask a question..."))}" ${T?"disabled":""} autocomplete="off" />
            <button class="send-btn" type="submit" aria-label="Send message" ${T?"disabled":""}>${i||r?ve:"Send"}</button>
          </div>
          ${t.showPoweredBy||o!=null&&o.whatsAppNumber?`
            <div class="powered">
              <span>${t.showPoweredBy?x(t.poweredByText||"AI Support Assistant"):""}</span>
              ${o!=null&&o.whatsAppNumber?`<a class="wa-link" href="https://wa.me/${x(o.whatsAppNumber.replace(/[^0-9]/g,""))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`:""}
            </div>
          `:""}
        </form>
      </div>
    `,le();const N=f.getElementById("messages-box");N&&(N.scrollTop=N.scrollHeight)}function le(){var a,e,t,s,y,m;(a=f.getElementById("badge-close-btn"))==null||a.addEventListener("click",b=>{b.stopPropagation(),H=!0,S()}),(e=f.getElementById("launcher-btn"))==null||e.addEventListener("click",()=>{var b;v=!v,S(),v&&((b=f.getElementById("chat-input"))==null||b.focus())}),(t=f.getElementById("close-btn"))==null||t.addEventListener("click",()=>{v=!1,S()}),(s=f.getElementById("lead-toggle-btn"))==null||s.addEventListener("click",()=>{A=!A,S()}),f.querySelectorAll("[data-starter]").forEach(b=>{b.addEventListener("click",()=>{const d=b.getAttribute("data-starter")||"";d&&K(d)})}),f.querySelectorAll("[data-fb-idx]").forEach(b=>{b.addEventListener("click",async()=>{const d=Number(b.getAttribute("data-fb-idx")),p=b.getAttribute("data-val")==="true",u=h[d];u!=null&&u.id&&(u.feedback=p?"ThumbsUp":"ThumbsDown",!p&&(o!=null&&o.enableLeadCapture)&&(A=!0),S(),await fetch(`${k}/api/widget/${encodeURIComponent(B)}/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messageId:u.id,isHelpful:p})}).catch(()=>{}))})}),(y=f.getElementById("chat-form"))==null||y.addEventListener("submit",b=>{var u;b.preventDefault();const d=f.getElementById("chat-input"),p=((u=d==null?void 0:d.value)==null?void 0:u.trim())||"";!p||T||(d&&(d.value=""),K(p))}),(m=f.getElementById("lead-form"))==null||m.addEventListener("submit",async b=>{var C,g,l,$,i,n,r,U;b.preventDefault();const d=(g=(C=f.getElementById("lead-name"))==null?void 0:C.value)==null?void 0:g.trim(),p=($=(l=f.getElementById("lead-phone"))==null?void 0:l.value)==null?void 0:$.trim(),u=(n=(i=f.getElementById("lead-email"))==null?void 0:i.value)==null?void 0:n.trim(),E=(U=(r=f.getElementById("lead-note"))==null?void 0:r.value)==null?void 0:U.trim();if(!d||!p&&!u)return;(await fetch(`${k}/api/widget/${encodeURIComponent(B)}/lead`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:W,visitorSessionId:I,name:d,email:u||null,phone:p||null,requirement:E||null,sourcePageUrl:window.location.href})})).ok&&(A=!1,h.push({role:"assistant",content:"Thank you! Our support team has received your details and will reach out shortly."}),S())})}async function K(a){var s;if(T)return;T=!0;const e=new Date().toISOString();h.push({role:"visitor",content:a,createdAt:e});const t={role:"assistant",content:"",citations:[],feedback:"None",createdAt:e};h.push(t),S();try{const y=await fetch(`${k}/api/widget/${encodeURIComponent(B)}/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorSessionId:I,message:a,sourcePageUrl:window.location.href})});if(!y.ok||!y.body){t.content=o!=null&&o.enableLeadCapture?"Sorry, I could not connect right now. Please leave your details below.":"Sorry, support chat is temporarily unavailable.",A=!!(o!=null&&o.enableLeadCapture);return}const m=y.body.getReader(),b=new TextDecoder;let d="";for(;;){const{value:p,done:u}=await m.read();if(u)break;d+=b.decode(p,{stream:!0});const E=d.split(`

`);d=E.pop()||"";for(const R of E){const C=R.trim();if(C.startsWith("data:"))try{const g=JSON.parse(C.slice(5).trim());if(g.conversationId&&(W=g.conversationId),g.eventType==="token"&&g.token){t.content+=g.token;const l=f.getElementById("messages-box"),$=l==null?void 0:l.querySelectorAll(".assistant .bubble-text");$&&$.length>0&&($[$.length-1].innerHTML=Y(t.content),l&&(l.scrollTop=l.scrollHeight))}else g.eventType==="done"&&(t.id=g.messageId,t.citations=g.citations||[],g.suggestLeadCapture&&(A=!0))}catch{}}}}catch{t.content="Connection error. Please try again."}finally{T=!1,S(),(s=f.getElementById("chat-input"))==null||s.focus()}}async function de(){try{const a=await fetch(`${k}/api/widget/${encodeURIComponent(B)}/config`);if(!a.ok)return;o=await a.json();const e=await fetch(`${k}/api/widget/${encodeURIComponent(B)}/history/${encodeURIComponent(I)}`);if(e.ok){const t=await e.json();Array.isArray(t)&&t.length>0&&(h=t.map(s=>({id:s.id,role:String(s.role||"assistant").toLowerCase(),content:s.content,citations:s.citations||[],feedback:s.feedback||"None",createdAt:s.createdAtUtc})))}h.length===0&&(o!=null&&o.welcomeMessage)&&h.push({role:"assistant",content:o.welcomeMessage,createdAt:new Date().toISOString()}),S()}catch(a){console.warn("[TexasAI Widget] Failed to initialize:",a)}}de()})()})();
