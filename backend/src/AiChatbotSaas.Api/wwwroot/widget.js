(function(){"use strict";(()=>{const S=document.currentScript,I=(S==null?void 0:S.getAttribute("data-key"))||window.__TEXAS_AI_BOT_KEY__||"";if(!I){console.warn("[TexasAI Widget] Missing data-key attribute.");return}let C=(S==null?void 0:S.getAttribute("data-api"))||window.__TEXAS_AI_API_URL__||"";if(!C&&(S!=null&&S.src))try{C=new URL(S.src).origin}catch{C=window.location.origin}C=C.replace(/\/+$/,"");const J=`texas_ai_session_${I}`;let z=localStorage.getItem(J)||"";z||(z=(crypto.randomUUID?crypto.randomUUID():`${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/-/g,""),localStorage.setItem(J,z));let o=null,K=null,B=!1,L=!1,E=!1,V=!1,y=[];const j=document.createElement("div");j.id="texas-ai-chatbot-root",j.style.cssText="display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;transform:none!important;",document.body.appendChild(j);const f=j.attachShadow({mode:"open"}),ce=/[\u0600-\u06FF]/;function b(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Q(a){let e=b(a);e=e.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"),e=e.replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>');const t=e.split(`
`),s=[];for(const v of t){const w=v.match(/^\s*(?:\*|-|•)\s+(.+)$/);w?s.push(`<div class="tx-li"><span class="tx-bullet">•</span><span>${w[1]}</span></div>`):s.push(v)}return s.join("<br>").replace(/<\/div><br><div class="tx-li">/g,'</div><div class="tx-li">').replace(/<\/div><br>/g,"</div>")}function Z(a){try{const e=a?new Date(a):new Date;return Number.isNaN(e.getTime())?"":e.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}catch{return""}}function D(a,e){return a==="robot"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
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
			</svg>`:`<svg width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`}function pe(a,e){if(a.mascotType==="custom"&&e)return`<img class="launcher-img" src="${b(e)}" alt="Chat mascot" />`;const t=a.launcherSize==="lg"?34:a.launcherSize==="sm"?24:28;return D(a.mascotType,t)}function fe(a,e){return e&&(a.mascotType==="custom"||a.mascotType==="icon")?`<img src="${b(e)}" alt="Logo" />`:a.mascotType!=="icon"&&a.mascotType!=="custom"?D(a.mascotType,26):b(((o==null?void 0:o.companyName)||"AI").slice(0,2).toUpperCase())}let ee="";function be(a){if(!a||a==="system")return;const e=a.replace(/[^a-zA-Z0-9 \-]/g,"").trim();if(!e||ee===e)return;ee=e;const t=`tx-gfont-${e.toLowerCase().replace(/\s+/g,"-")}`;if(document.getElementById(t))return;const s=document.createElement("link");s.id=t,s.rel="stylesheet",s.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(e)}:wght@400;500;600;700&display=swap`,document.head.appendChild(s)}function A(){var se,le;const a=(o==null?void 0:o.primaryColor)||"#2563eb",e=o==null?void 0:o.widgetDesign,t={mascotType:(e==null?void 0:e.mascotType)||(o!=null&&o.logoUrl?"custom":"icon"),launcherAnimation:(e==null?void 0:e.launcherAnimation)||"float",launcherShape:(e==null?void 0:e.launcherShape)||"circle",launcherSize:(e==null?void 0:e.launcherSize)||"md",launcherText:(e==null?void 0:e.launcherText)??null,greetingBadge:(e==null?void 0:e.greetingBadge)??null,panelStyle:(e==null?void 0:e.panelStyle)||"modern",headerStyle:(e==null?void 0:e.headerStyle)||"gradient",accentColor:(e==null?void 0:e.accentColor)||"#0ea5e9",borderRadius:(e==null?void 0:e.borderRadius)||18,showPoweredBy:(e==null?void 0:e.showPoweredBy)??!0,fontFamily:(e==null?void 0:e.fontFamily)||"system",customFontName:(e==null?void 0:e.customFontName)??null,fontSize:(e==null?void 0:e.fontSize)||"md",gradientAngle:(e==null?void 0:e.gradientAngle)||135,bubbleStyle:(e==null?void 0:e.bubbleStyle)||"rounded",chatWallpaper:(e==null?void 0:e.chatWallpaper)||"clean",panelWidth:(e==null?void 0:e.panelWidth)||"standard",headerSubtitle:(e==null?void 0:e.headerSubtitle)??null,inputPlaceholder:(e==null?void 0:e.inputPlaceholder)??null,poweredByText:(e==null?void 0:e.poweredByText)??null,showCitations:(e==null?void 0:e.showCitations)??!0,showFeedback:(e==null?void 0:e.showFeedback)??!0,offsetX:typeof(e==null?void 0:e.offsetX)=="number"?e.offsetX:20,offsetY:typeof(e==null?void 0:e.offsetY)=="number"?e.offsetY:20},s=t.fontFamily==="custom"?(t.customFontName||"").trim():t.fontFamily;be(s);const v=s&&s!=="system"?`"${s.replace(/"/g,"")}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`:'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',w=t.fontSize==="lg"?"14px":t.fontSize==="sm"?"12px":"13px",d=(o==null?void 0:o.widgetPosition)||"bottom-right",p=d.endsWith("-left"),g=d.startsWith("top-"),u=d.startsWith("middle-"),m=Math.min(320,Math.max(0,Number(t.offsetX??20))),k=Math.min(320,Math.max(0,Number(t.offsetY??20))),h=p?"left":"right",l=t.launcherSize==="lg"?68:t.launcherSize==="sm"?50:58,$=t.launcherShape==="pill"&&!B&&!!(t.launcherText||"").trim(),T=t.launcherShape==="rounded"?"18px":"999px",M=t.panelWidth==="wide"?"435px":t.panelWidth==="compact"?"355px":"390px",P=t.bubbleStyle==="pill"?"20px":t.bubbleStyle==="sharp"?"8px":"14px",F=g?`${h}: ${m}px; top: ${k}px;`:u?`${h}: ${m}px; top: clamp(12px, calc(50% - ${Math.round(l/2)}px + ${k-20}px), calc(100vh - ${l+12}px));`:`${h}: ${m}px; bottom: ${k}px;`,N=g?`${h}: max(12px, min(${m}px, calc(100vw - 252px))); top: ${k+l+10}px;`:u?`${h}: max(12px, min(${m}px, calc(100vw - 252px))); top: clamp(12px, calc(50% + ${Math.round(l/2)+8}px + ${k-20}px), calc(100vh - 56px));`:`${h}: max(12px, min(${m}px, calc(100vw - 252px))); bottom: ${k+l+10}px;`,Y="min(580px, calc(100vh - 24px))",ge=g?`${h}: max(12px, min(${m}px, calc(100vw - ${M} - 12px))); top: clamp(12px, ${k+l+12}px, calc(100vh - ${Y} - 12px));`:u?`${h}: max(12px, min(${m}px, calc(100vw - ${M} - 12px))); bottom: 16px;`:`${h}: max(12px, min(${m}px, calc(100vw - ${M} - 12px))); bottom: clamp(12px, ${k+l+12}px, calc(100vh - ${Y} - 12px));`,U=t.headerStyle==="gradient"?`background-color: ${a}; background-image: linear-gradient(${t.gradientAngle}deg, ${a} 0%, ${t.accentColor} 100%);`:`background-color: ${a}; background-image: none;`,x=t.panelStyle==="dark",W=t.panelStyle==="glass",i=t.panelStyle==="whatsapp",n=t.panelStyle==="instagram",r=t.panelStyle==="imessage",he=!x,me=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64' fill='none'%3E%3Ccircle cx='14' cy='14' r='4' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5'/%3E%3Cpath d='M44 10l5 5-5 5' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5' stroke-linecap='round'/%3E%3Crect x='40' y='40' width='10' height='8' rx='3' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5'/%3E%3Cpath d='M12 46c3-3 7-3 10 0' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E")`,oe="linear-gradient(135deg, #5b51d8 0%, #833ab4 45%, #c13584 82%, #e1306c 100%)",$e=i?"#efeae2":n||r?"#ffffff":x?"#0f172a":W?"rgba(255,255,255,0.88)":"#ffffff",q=i?"rgba(0,0,0,0.1)":n?"#dbdbdb":r?"rgba(0,0,0,0.12)":x?"rgba(148,163,184,0.22)":"#e2e8f0",O=i?"#efeae2":n||r?"#ffffff":x?"#0b1220":W?"rgba(248,250,252,0.72)":"#f8fafc",ye=x?"rgba(148,163,184,0.16)":"rgba(15,23,42,0.08)",we=i?`background-color: #efeae2; background-image: ${me}; background-size: 72px 72px;`:n||r?"background-color: #ffffff;":t.chatWallpaper==="dots"?`background-color: ${O}; background-image: radial-gradient(${ye} 1.2px, transparent 1.2px); background-size: 16px 16px;`:t.chatWallpaper==="mesh"?`background-color: ${O}; background-image: radial-gradient(circle at 12% 14%, ${a}1c 0%, transparent 48%), radial-gradient(circle at 88% 85%, ${t.accentColor}1c 0%, transparent 50%);`:t.chatWallpaper==="gradient"?`background-color: ${O}; background-image: linear-gradient(${t.gradientAngle}deg, ${a}14 0%, ${t.accentColor}14 100%);`:`background-color: ${O};`,ve=i?"background: #075e54; color: #ffffff;":n?"background: #ffffff; color: #0f172a; border-bottom: 1px solid #efefef;":r?"background: rgba(245,245,247,0.92); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); color: #0f172a; border-bottom: 1px solid rgba(15,23,42,0.08);":`${U} color: #ffffff;`,ke=n||r?"#64748b":"rgba(255,255,255,0.88)",Se=n||r?"background: rgba(15,23,42,0.06); color: #0f172a;":"background: rgba(255,255,255,0.16); color: #ffffff;",Ce=n||r?"background: rgba(15,23,42,0.12);":"background: rgba(255,255,255,0.28);",Be=i?"background: #d9fdd3; color: #111b21; border-radius: 12px; border-top-right-radius: 2px; box-shadow: 0 1px 1.5px rgba(11,20,26,0.13);":n?`background: ${oe}; color: #ffffff; border-radius: 22px; border-bottom-right-radius: 6px;`:r?"background: #007aff; color: #ffffff; border-radius: 18px; border-bottom-right-radius: 5px;":`${U} color: #ffffff; border-radius: ${P}; border-bottom-right-radius: 4px;`,Ae=i?"background: #ffffff; color: #111b21; border: none; border-radius: 12px; border-top-left-radius: 2px; box-shadow: 0 1px 1.5px rgba(11,20,26,0.13);":n?"background: #efefef; color: #0f172a; border: none; border-radius: 22px; border-bottom-left-radius: 6px;":r?"background: #e9e9eb; color: #000000; border: none; border-radius: 18px; border-bottom-left-radius: 5px;":`background: ${x?"#1e293b":"#ffffff"}; color: ${x?"#f1f5f9":"#0f172a"}; border: 1px solid ${x?"rgba(148,163,184,0.2)":"#e2e8f0"}; border-radius: ${P}; border-bottom-left-radius: 4px;`,X=x?"#1e293b":"#ffffff",ae=x?"#f1f5f9":"#0f172a",Te=x?"rgba(148,163,184,0.2)":"#e2e8f0",Ie=i?"#f0f2f5":n||r?"#ffffff":x?"#0f172a":W?"rgba(255,255,255,0.85)":"#ffffff",re=i||n||r?"#ffffff":x?"#1e293b":"#f8fafc",ne=i||n||r||he?"#0f172a":"#f8fafc",_=i?"transparent":n?"#dbdbdb":r?"#c7c7cc":x?"rgba(148,163,184,0.28)":"#cbd5e1",Ee=i?"background: #00a884; color: #ffffff;":n?`background: ${oe}; color: #ffffff;`:r?"background: #007aff; color: #ffffff;":`${U} color: #ffffff;`,Me=r?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>':'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>',ze='<svg width="14" height="10" viewBox="0 0 16 11" fill="none" style="display:inline-block;vertical-align:-1px;margin-left:3px;"><path d="M11.5 1.5L5.2 8.2L2.5 5.5" stroke="#53bdeb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 1.5L8.2 8.2L6.8 6.8" stroke="#53bdeb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',ie=!!(o!=null&&o.logoUrl)&&(t.mascotType==="custom"||t.mascotType==="icon"),Le=t.mascotType==="custom"&&!!(o!=null&&o.logoUrl)&&!B&&!$,Re=y.reduce((c,R,de)=>R.role==="visitor"?de:c,-1),Pe=!B&&t.launcherAnimation!=="none"?`anim-${t.launcherAnimation}`:"";f.innerHTML=`
      <style>
        :host { all: initial; font-family: ${v}; }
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
          position: fixed; ${F} z-index: 2147483000;
          height: ${l}px; ${Le?`width: auto; max-width: ${Math.round(l*2.4)}px; padding: 0; border-radius: 0; background: transparent; box-shadow: none; overflow: visible;`:`${$?"padding: 0 18px 0 12px; gap: 9px; width: auto;":`width: ${l}px; padding: 0;`} border-radius: ${T}; ${U} box-shadow: 0 10px 25px rgba(15,23,42,0.28); overflow: hidden;`}
          border: none; color: #fff; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .launcher.anim-float { animation: tx-float 3s ease-in-out infinite; }
        .launcher.anim-pulse { animation: tx-pulse 2.2s infinite; }
        .launcher.anim-wiggle { animation: tx-wiggle 4.2s ease-in-out infinite; }
        .launcher:hover { transform: translateY(-2px) scale(1.04); animation-play-state: paused; }
        .launcher-img {
          ${$?`height: ${l-14}px; width: auto; max-width: ${l+12}px; border-radius: 0;`:"height: 100%; width: auto; max-width: 100%; border-radius: 0; filter: drop-shadow(0 8px 16px rgba(15,23,42,0.22));"}
          object-fit: contain; display: block;
        }
        .launcher-label { font-size: ${w}; font-weight: 700; white-space: nowrap; letter-spacing: -0.01em; }
        .greeting-pill {
          position: fixed; ${N} z-index: 2147482999;
          background: ${x?"#1e293b":"#ffffff"}; color: ${x?"#f8fafc":"#0f172a"};
          border: 1px solid ${q}; border-radius: 14px;
          padding: 9px 30px 9px 13px; font-size: 12.5px; font-weight: 500; max-width: 240px;
          box-shadow: 0 12px 28px rgba(15,23,42,0.16); line-height: 1.35;
        }
        .greeting-close {
          position: absolute; top: 5px; right: 7px; border: none; background: transparent;
          color: #94a3b8; cursor: pointer; font-size: 12px; line-height: 1; padding: 2px 4px;
        }
        .panel {
          position: fixed; ${ge} z-index: 2147483000;
          width: min(${M}, calc(100vw - 24px)); height: ${Y};
          background: ${$e}; ${W?"backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);":""}
          border: 1px solid ${q}; border-radius: ${t.borderRadius}px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.24);
          display: ${B?"flex":"none"}; flex-direction: column; overflow: hidden;
        }
        .header {
          ${ve} padding: 13px 15px;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
        }
        .header-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .avatar-wrap {
          ${n&&!ie?"padding: 2px; background: linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); border-radius: 50%; flex-shrink: 0;":"flex-shrink: 0;"}
        }
        .avatar {
          height: 36px;
          ${ie?"width: auto; max-width: 68px; border-radius: 0; background: transparent; border: none;":`width: 38px; height: 38px; border-radius: ${i||n||r?"50%":"12px"}; background: ${n?"#f1f5f9":r?"#e5e7eb":"rgba(255,255,255,0.2)"}; ${n?"border: 2px solid #ffffff;":""}`}
          color: ${n||r?"#0f172a":"#ffffff"};
          display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; overflow: hidden;
        }
        .avatar img { width: auto; max-width: 100%; height: 100%; object-fit: contain; display: block; }
        .title { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .subtitle { font-size: 11px; color: ${ke}; display: flex; align-items: center; gap: 5px; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: ${i?"#25d366":"#22c55e"}; display: inline-block; }
        .header-actions { display: flex; align-items: center; gap: 6px; }
        .icon-btn {
          ${Se} border: none; border-radius: ${i||n||r?"999px":"8px"};
          padding: 5px 9px; font-size: 11px; cursor: pointer; font-weight: 600;
        }
        .icon-btn:hover { ${Ce} }
        .body {
          flex: 1; overflow-y: auto; padding: 14px; ${we}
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
          padding: ${i?"7px 10px 6px":"10px 14px"}; font-size: ${w}; line-height: 1.48; word-break: break-word;
        }
        .tx-li { display: flex; align-items: flex-start; gap: 6px; margin-top: 3px; }
        .tx-bullet { font-weight: 700; opacity: 0.78; flex-shrink: 0; }
        .wa-meta {
          display: flex; align-items: center; justify-content: flex-end; gap: 2px;
          font-size: 10px; color: #667781; margin-top: 3px; line-height: 1;
        }
        .status-caption { font-size: 10px; color: #8e8e93; font-weight: 500; margin-top: 2px; padding: 0 4px; }
        .visitor .bubble { ${Be} }
        .assistant .bubble, .humanagent .bubble { ${Ae} }
        .human-tag { font-size: 10px; font-weight: 700; color: #059669; margin-bottom: 3px; }
        .citations { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
        .cite-chip {
          font-size: 10px; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;
          border-radius: 999px; padding: 2px 8px; text-decoration: none; max-width: 220px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .feedback-bar { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
        .fb-btn {
          background: ${X}; border: 1px solid ${Te}; border-radius: 6px; padding: 2px 6px;
          font-size: 11px; cursor: pointer; color: #94a3b8;
        }
        .fb-btn.active { border-color: ${a}; color: ${a}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: ${X}; border: 1px solid ${_}; border-radius: 999px; padding: 6px 11px;
          font-size: 11.5px; color: ${ae}; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${a}; color: ${a}; }
        .lead-card {
          background: ${X}; border: 1px solid ${_}; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: ${ae}; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid ${_}; border-radius: 8px; font-size: 12px; outline: none;
          background: ${re}; color: ${ne};
        }
        .lead-submit {
          ${Ee} border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .footer {
          padding: ${i||n||r?"8px 12px":"10px 12px"}; background: ${Ie};
          border-top: 1px solid ${i?"rgba(0,0,0,0.06)":q};
          display: flex; flex-direction: column; gap: 5px;
        }
        .input-row {
          display: flex; gap: ${n||r?"6px":"8px"}; align-items: center;
          ${n||r?`border: 1px solid ${_}; border-radius: 999px; padding: 4px 5px 4px 14px; background: #ffffff;`:""}
        }
        .input-row:focus-within { ${n||r?`border-color: ${r?"#007aff":"#a855f7"};`:""} }
        .chat-input {
          flex: 1;
          padding: ${n||r?"6px 4px":i?"9px 14px":"10px 12px"};
          border: ${n||r?"none":`1px solid ${_}`};
          border-radius: ${i?"999px":"12px"};
          ${i?"box-shadow: 0 1px 2px rgba(0,0,0,0.06);":""}
          font-size: ${w}; outline: none; color: ${ne}; background: ${n||r?"transparent":re};
          min-width: 0;
        }
        .chat-input:focus { ${!n&&!r&&!i?`border-color: ${a};`:""} }
        .send-btn {
          ${n?"background: transparent; color: #0095f6; padding: 6px 10px; font-weight: 700;":r?"background: #007aff; color: #ffffff; width: 30px; height: 30px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;":i?"background: #00a884; color: #ffffff; width: 38px; height: 38px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,168,132,0.28);":`${U} color: #fff; border-radius: 12px; padding: 10px 14px; font-weight: 600;`}
          border: none; font-size: ${w}; cursor: pointer; flex-shrink: 0;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      ${!B&&!V&&t.greetingBadge?`<div class="greeting-pill">${b(t.greetingBadge)}<button class="greeting-close" id="badge-close-btn" aria-label="Dismiss">×</button></div>`:""}

      <button class="launcher ${Pe}" id="launcher-btn" aria-label="Open support chat">
        ${B?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>':`${pe(t,o==null?void 0:o.logoUrl)}${$?`<span class="launcher-label">${b(t.launcherText||"")}</span>`:""}`}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar-wrap">
              <div class="avatar">
                ${fe(t,o==null?void 0:o.logoUrl)}
              </div>
            </div>
            <div style="min-width:0">
              <div class="title">${b((o==null?void 0:o.botName)||"Support Assistant")}</div>
              <div class="subtitle"><span class="dot"></span> ${b(t.headerSubtitle||(i?"online":n?"Active now":r?"iMessage • Online":(o==null?void 0:o.companyName)||"Online"))}</div>
            </div>
          </div>
          <div class="header-actions">
            ${o!=null&&o.enableLeadCapture?'<button class="icon-btn" id="lead-toggle-btn">Contact Team</button>':""}
            <button class="icon-btn" id="close-btn">✕</button>
          </div>
        </div>

        <div class="body" id="messages-box">
          ${i||r||n?`<div class="date-divider">${i?"TODAY":`Today ${Z((se=y[0])==null?void 0:se.createdAt)}`}</div>`:""}
          ${y.map((c,R)=>{const Ue=(o==null?void 0:o.supportRtlAuto)&&ce.test(c.content)?'dir="rtl"':"",_e=t.showCitations&&c.citations&&c.citations.length>0?`<div class="citations">${c.citations.map(H=>H.url?`<a class="cite-chip" href="${b(H.url)}" target="_blank" rel="noopener noreferrer">${b(H.title)}</a>`:`<span class="cite-chip">${b(H.title)}</span>`).join("")}</div>`:"",je=t.showFeedback&&c.role==="assistant"&&c.id?`<div class="feedback-bar">
                    <button class="fb-btn ${c.feedback==="ThumbsUp"?"active":""}" data-fb-idx="${R}" data-val="true">👍</button>
                    <button class="fb-btn ${c.feedback==="ThumbsDown"?"active":""}" data-fb-idx="${R}" data-val="false">👎</button>
                  </div>`:"",Fe=i?`<div class="wa-meta"><span>${Z(c.createdAt)}</span>${c.role==="visitor"?ze:""}</div>`:"",Ne=c.role==="visitor"&&R===Re?r?'<div class="status-caption">Delivered</div>':n&&R<y.length-1?'<div class="status-caption">Seen</div>':"":"";return`<div class="msg-row ${c.role}" ${Ue}>
                ${c.role==="humanagent"?'<div class="human-tag">Support Agent</div>':""}
                <div class="bubble"><div class="bubble-text">${c.content?Q(c.content):"<em>Thinking...</em>"}</div>${Fe}</div>
                ${Ne}
                ${_e}
                ${je}
              </div>`}).join("")}

          ${y.length<=1&&(((le=o==null?void 0:o.starterQuestions)==null?void 0:le.length)||0)>0?`<div class="starters">${o.starterQuestions.map(c=>`<button class="starter-btn" data-starter="${b(c)}">${b(c)}</button>`).join("")}</div>`:""}

          ${E?`
            <form class="lead-card" id="lead-form">
              <h4>Connect with ${b((o==null?void 0:o.companyName)||"our team")}</h4>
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
            <input class="chat-input" id="chat-input" placeholder="${b(t.inputPlaceholder||(r?"iMessage":n?"Message...":i?"Message":"Ask a question..."))}" ${L?"disabled":""} autocomplete="off" />
            <button class="send-btn" type="submit" aria-label="Send message" ${L?"disabled":""}>${i||r?Me:"Send"}</button>
          </div>
          ${t.showPoweredBy||o!=null&&o.whatsAppNumber?`
            <div class="powered">
              <span>${t.showPoweredBy?b(t.poweredByText||"AI Support Assistant"):""}</span>
              ${o!=null&&o.whatsAppNumber?`<a class="wa-link" href="https://wa.me/${b(o.whatsAppNumber.replace(/[^0-9]/g,""))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`:""}
            </div>
          `:""}
        </form>
      </div>
    `,ue();const G=f.getElementById("messages-box");G&&(G.scrollTop=G.scrollHeight)}function ue(){var a,e,t,s,v,w;(a=f.getElementById("badge-close-btn"))==null||a.addEventListener("click",d=>{d.stopPropagation(),V=!0,A()}),(e=f.getElementById("launcher-btn"))==null||e.addEventListener("click",()=>{var d;B=!B,A(),B&&((d=f.getElementById("chat-input"))==null||d.focus())}),(t=f.getElementById("close-btn"))==null||t.addEventListener("click",()=>{B=!1,A()}),(s=f.getElementById("lead-toggle-btn"))==null||s.addEventListener("click",()=>{E=!E,A()}),f.querySelectorAll("[data-starter]").forEach(d=>{d.addEventListener("click",()=>{const p=d.getAttribute("data-starter")||"";p&&te(p)})}),f.querySelectorAll("[data-fb-idx]").forEach(d=>{d.addEventListener("click",async()=>{const p=Number(d.getAttribute("data-fb-idx")),g=d.getAttribute("data-val")==="true",u=y[p];u!=null&&u.id&&(u.feedback=g?"ThumbsUp":"ThumbsDown",!g&&(o!=null&&o.enableLeadCapture)&&(E=!0),A(),await fetch(`${C}/api/widget/${encodeURIComponent(I)}/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messageId:u.id,isHelpful:g})}).catch(()=>{}))})}),(v=f.getElementById("chat-form"))==null||v.addEventListener("submit",d=>{var u;d.preventDefault();const p=f.getElementById("chat-input"),g=((u=p==null?void 0:p.value)==null?void 0:u.trim())||"";!g||L||(p&&(p.value=""),te(g))}),(w=f.getElementById("lead-form"))==null||w.addEventListener("submit",async d=>{var h,l,$,T,M,P,F,N;d.preventDefault();const p=(l=(h=f.getElementById("lead-name"))==null?void 0:h.value)==null?void 0:l.trim(),g=(T=($=f.getElementById("lead-phone"))==null?void 0:$.value)==null?void 0:T.trim(),u=(P=(M=f.getElementById("lead-email"))==null?void 0:M.value)==null?void 0:P.trim(),m=(N=(F=f.getElementById("lead-note"))==null?void 0:F.value)==null?void 0:N.trim();if(!p||!g&&!u)return;(await fetch(`${C}/api/widget/${encodeURIComponent(I)}/lead`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:K,visitorSessionId:z,name:p,email:u||null,phone:g||null,requirement:m||null,sourcePageUrl:window.location.href})})).ok&&(E=!1,y.push({role:"assistant",content:"Thank you! Our support team has received your details and will reach out shortly."}),A())})}async function te(a){var s;if(L)return;L=!0;const e=new Date().toISOString();y.push({role:"visitor",content:a,createdAt:e});const t={role:"assistant",content:"",citations:[],feedback:"None",createdAt:e};y.push(t),A();try{const v=await fetch(`${C}/api/widget/${encodeURIComponent(I)}/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorSessionId:z,message:a,sourcePageUrl:window.location.href})});if(!v.ok||!v.body){t.content=o!=null&&o.enableLeadCapture?"Sorry, I could not connect right now. Please leave your details below.":"Sorry, support chat is temporarily unavailable.",E=!!(o!=null&&o.enableLeadCapture);return}const w=v.body.getReader(),d=new TextDecoder;let p="";for(;;){const{value:g,done:u}=await w.read();if(u)break;p+=d.decode(g,{stream:!0});const m=p.split(`

`);p=m.pop()||"";for(const k of m){const h=k.trim();if(h.startsWith("data:"))try{const l=JSON.parse(h.slice(5).trim());if(l.conversationId&&(K=l.conversationId),l.eventType==="token"&&l.token){t.content+=l.token;const $=f.getElementById("messages-box"),T=$==null?void 0:$.querySelectorAll(".assistant .bubble-text");T&&T.length>0&&(T[T.length-1].innerHTML=Q(t.content),$&&($.scrollTop=$.scrollHeight))}else l.eventType==="done"&&(t.id=l.messageId,t.citations=l.citations||[],l.suggestLeadCapture&&(E=!0))}catch{}}}}catch{t.content="Connection error. Please try again."}finally{L=!1,A(),(s=f.getElementById("chat-input"))==null||s.focus()}}async function xe(){try{const a=await fetch(`${C}/api/widget/${encodeURIComponent(I)}/config`);if(!a.ok)return;o=await a.json();const e=await fetch(`${C}/api/widget/${encodeURIComponent(I)}/history/${encodeURIComponent(z)}`);if(e.ok){const t=await e.json();Array.isArray(t)&&t.length>0&&(y=t.map(s=>({id:s.id,role:String(s.role||"assistant").toLowerCase(),content:s.content,citations:s.citations||[],feedback:s.feedback||"None",createdAt:s.createdAtUtc})))}y.length===0&&(o!=null&&o.welcomeMessage)&&y.push({role:"assistant",content:o.welcomeMessage,createdAt:new Date().toISOString()}),A()}catch(a){console.warn("[TexasAI Widget] Failed to initialize:",a)}}xe()})()})();
