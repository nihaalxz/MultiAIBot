(function(){"use strict";(()=>{const C=document.currentScript,E=(C==null?void 0:C.getAttribute("data-key"))||window.__TEXAS_AI_BOT_KEY__||"";if(!E){console.warn("[TexasAI Widget] Missing data-key attribute.");return}let B=(C==null?void 0:C.getAttribute("data-api"))||window.__TEXAS_AI_API_URL__||"";if(!B&&(C!=null&&C.src))try{B=new URL(C.src).origin}catch{B=window.location.origin}B=B.replace(/\/+$/,"");const J=`texas_ai_session_${E}`;let R=localStorage.getItem(J)||"";R||(R=(crypto.randomUUID?crypto.randomUUID():`${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/-/g,""),localStorage.setItem(J,R));let o=null,K=null,M=!1,P=!1,z=!1,V=!1,v=[];const F=document.createElement("div");F.id="texas-ai-chatbot-root",F.style.cssText="display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;transform:none!important;",document.body.appendChild(F);const f=F.attachShadow({mode:"open"}),pe=/[\u0600-\u06FF]/;function b(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function Q(a){let e=b(a);e=e.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"),e=e.replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>');const t=e.split(`
`),s=[];for(const S of t){const w=S.match(/^\s*(?:\*|-|•)\s+(.+)$/);w?s.push(`<div class="tx-li"><span class="tx-bullet">•</span><span>${w[1]}</span></div>`):s.push(S)}return s.join("<br>").replace(/<\/div><br><div class="tx-li">/g,'</div><div class="tx-li">').replace(/<\/div><br>/g,"</div>")}function Z(a){try{const e=a?new Date(a):new Date;return Number.isNaN(e.getTime())?"":e.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})}catch{return""}}function D(a,e){return a==="robot"?`<svg width="${e}" height="${e}" viewBox="0 0 64 64" fill="none">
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
			</svg>`:`<svg width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`}function fe(a,e){if(a.mascotType==="custom"&&e)return`<img class="launcher-img" src="${b(e)}" alt="Chat mascot" />`;const t=a.launcherSize==="lg"?34:a.launcherSize==="sm"?24:28;return D(a.mascotType,t)}function ue(a,e){return e&&(a.mascotType==="custom"||a.mascotType==="icon")?`<img src="${b(e)}" alt="Logo" />`:a.mascotType!=="icon"&&a.mascotType!=="custom"?D(a.mascotType,26):b(((o==null?void 0:o.companyName)||"AI").slice(0,2).toUpperCase())}let ee="";function be(a){if(!a||a==="system")return;const e=a.replace(/[^a-zA-Z0-9 \-]/g,"").trim();if(!e||ee===e)return;ee=e;const t=`tx-gfont-${e.toLowerCase().replace(/\s+/g,"-")}`;if(document.getElementById(t))return;const s=document.createElement("link");s.id=t,s.rel="stylesheet",s.href=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(e)}:wght@400;500;600;700&display=swap`,document.head.appendChild(s)}function A(){var le,ce;const a=(o==null?void 0:o.primaryColor)||"#2563eb",e=o==null?void 0:o.widgetDesign,t={mascotType:(e==null?void 0:e.mascotType)||(o!=null&&o.logoUrl?"custom":"icon"),launcherAnimation:(e==null?void 0:e.launcherAnimation)||"float",launcherShape:(e==null?void 0:e.launcherShape)||"circle",launcherSize:(e==null?void 0:e.launcherSize)||"md",launcherText:(e==null?void 0:e.launcherText)??null,greetingBadge:(e==null?void 0:e.greetingBadge)??null,panelStyle:(e==null?void 0:e.panelStyle)||"modern",headerStyle:(e==null?void 0:e.headerStyle)||"gradient",accentColor:(e==null?void 0:e.accentColor)||"#0ea5e9",borderRadius:(e==null?void 0:e.borderRadius)||18,showPoweredBy:(e==null?void 0:e.showPoweredBy)??!0,fontFamily:(e==null?void 0:e.fontFamily)||"system",customFontName:(e==null?void 0:e.customFontName)??null,fontSize:(e==null?void 0:e.fontSize)||"md",gradientAngle:(e==null?void 0:e.gradientAngle)||135,bubbleStyle:(e==null?void 0:e.bubbleStyle)||"rounded",chatWallpaper:(e==null?void 0:e.chatWallpaper)||"clean",panelWidth:(e==null?void 0:e.panelWidth)||"standard",headerSubtitle:(e==null?void 0:e.headerSubtitle)??null,inputPlaceholder:(e==null?void 0:e.inputPlaceholder)??null,poweredByText:(e==null?void 0:e.poweredByText)??null,showCitations:(e==null?void 0:e.showCitations)??!0,showFeedback:(e==null?void 0:e.showFeedback)??!0,offsetX:typeof(e==null?void 0:e.offsetX)=="number"?e.offsetX:20,offsetY:typeof(e==null?void 0:e.offsetY)=="number"?e.offsetY:20,customX:typeof(e==null?void 0:e.customX)=="number"?e.customX:92,customY:typeof(e==null?void 0:e.customY)=="number"?e.customY:88},s=t.fontFamily==="custom"?(t.customFontName||"").trim():t.fontFamily;be(s);const S=s&&s!=="system"?`"${s.replace(/"/g,"")}", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`:'-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',w=t.fontSize==="lg"?"14px":t.fontSize==="sm"?"12px":"13px",c=(o==null?void 0:o.widgetPosition)||"bottom-right",d=c==="custom",y=c.endsWith("-left"),x=c.startsWith("top-"),I=c.startsWith("middle-"),k=Math.min(320,Math.max(0,Number(t.offsetX??20))),$=Math.min(320,Math.max(0,Number(t.offsetY??20))),u=Math.min(100,Math.max(0,Number(t.customX??92))),m=Math.min(100,Math.max(0,Number(t.customY??88))),g=y?"left":"right",l=t.launcherSize==="lg"?68:t.launcherSize==="sm"?50:58,L=t.launcherShape==="pill"&&!M&&!!(t.launcherText||"").trim(),W=t.launcherShape==="rounded"?"18px":"999px",T=t.panelWidth==="wide"?"435px":t.panelWidth==="compact"?"355px":"390px",oe=t.bubbleStyle==="pill"?"20px":t.bubbleStyle==="sharp"?"8px":"14px",he=d?`left: clamp(12px, calc(${u}% - ${Math.round(l/2)}px), calc(100vw - ${l+12}px)); top: clamp(12px, calc(${m}% - ${Math.round(l/2)}px), calc(100vh - ${l+12}px));`:x?`${g}: ${k}px; top: ${$}px;`:I?`${g}: ${k}px; top: clamp(12px, calc(50% - ${Math.round(l/2)}px + ${$-20}px), calc(100vh - ${l+12}px));`:`${g}: ${k}px; bottom: ${$}px;`,me=d?`left: clamp(12px, calc(${u}% - ${u>50?200:Math.round(l/2)}px), calc(100vw - 252px)); top: clamp(12px, calc(${m}% ${m>50?`- ${Math.round(l/2)+48}px`:`+ ${Math.round(l/2)+8}px`}), calc(100vh - 56px));`:x?`${g}: max(12px, min(${k}px, calc(100vw - 252px))); top: ${$+l+10}px;`:I?`${g}: max(12px, min(${k}px, calc(100vw - 252px))); top: clamp(12px, calc(50% + ${Math.round(l/2)+8}px + ${$-20}px), calc(100vh - 56px));`:`${g}: max(12px, min(${k}px, calc(100vw - 252px))); bottom: ${$+l+10}px;`,_="min(580px, calc(100vh - 24px))",$e=d?`left: clamp(12px, calc(${u}% - ${u>50?`${T} + ${Math.round(l/2)}px`:`${Math.round(l/2)}px`}), calc(100vw - min(${T}, calc(100vw - 24px)) - 12px)); top: clamp(12px, calc(${m}% ${m>50?`- ${Math.round(l/2)}px - ${_} - 10px`:`+ ${Math.round(l/2)+10}px`}), calc(100vh - ${_} - 12px));`:x?`${g}: max(12px, min(${k}px, calc(100vw - ${T} - 12px))); top: clamp(12px, ${$+l+12}px, calc(100vh - ${_} - 12px));`:I?`${g}: max(12px, min(${k}px, calc(100vw - ${T} - 12px))); bottom: 16px;`:`${g}: max(12px, min(${k}px, calc(100vw - ${T} - 12px))); bottom: clamp(12px, ${$+l+12}px, calc(100vh - ${_} - 12px));`,N=t.headerStyle==="gradient"?`background-color: ${a}; background-image: linear-gradient(${t.gradientAngle}deg, ${a} 0%, ${t.accentColor} 100%);`:`background-color: ${a}; background-image: none;`,h=t.panelStyle==="dark",Y=t.panelStyle==="glass",i=t.panelStyle==="whatsapp",r=t.panelStyle==="instagram",n=t.panelStyle==="imessage",ye=!h,ve=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64' fill='none'%3E%3Ccircle cx='14' cy='14' r='4' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5'/%3E%3Cpath d='M44 10l5 5-5 5' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5' stroke-linecap='round'/%3E%3Crect x='40' y='40' width='10' height='8' rx='3' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5'/%3E%3Cpath d='M12 46c3-3 7-3 10 0' stroke='%238c8273' stroke-opacity='0.14' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E")`,ae="linear-gradient(135deg, #5b51d8 0%, #833ab4 45%, #c13584 82%, #e1306c 100%)",we=i?"#efeae2":r||n?"#ffffff":h?"#0f172a":Y?"rgba(255,255,255,0.88)":"#ffffff",X=i?"rgba(0,0,0,0.1)":r?"#dbdbdb":n?"rgba(0,0,0,0.12)":h?"rgba(148,163,184,0.22)":"#e2e8f0",O=i?"#efeae2":r||n?"#ffffff":h?"#0b1220":Y?"rgba(248,250,252,0.72)":"#f8fafc",ke=h?"rgba(148,163,184,0.16)":"rgba(15,23,42,0.08)",Se=i?`background-color: #efeae2; background-image: ${ve}; background-size: 72px 72px;`:r||n?"background-color: #ffffff;":t.chatWallpaper==="dots"?`background-color: ${O}; background-image: radial-gradient(${ke} 1.2px, transparent 1.2px); background-size: 16px 16px;`:t.chatWallpaper==="mesh"?`background-color: ${O}; background-image: radial-gradient(circle at 12% 14%, ${a}1c 0%, transparent 48%), radial-gradient(circle at 88% 85%, ${t.accentColor}1c 0%, transparent 50%);`:t.chatWallpaper==="gradient"?`background-color: ${O}; background-image: linear-gradient(${t.gradientAngle}deg, ${a}14 0%, ${t.accentColor}14 100%);`:`background-color: ${O};`,Ce=i?"background: #075e54; color: #ffffff;":r?"background: #ffffff; color: #0f172a; border-bottom: 1px solid #efefef;":n?"background: rgba(245,245,247,0.92); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); color: #0f172a; border-bottom: 1px solid rgba(15,23,42,0.08);":`${N} color: #ffffff;`,Be=r||n?"#64748b":"rgba(255,255,255,0.88)",Me=r||n?"background: rgba(15,23,42,0.06); color: #0f172a;":"background: rgba(255,255,255,0.16); color: #ffffff;",Ae=r||n?"background: rgba(15,23,42,0.12);":"background: rgba(255,255,255,0.28);",Te=i?"background: #d9fdd3; color: #111b21; border-radius: 12px; border-top-right-radius: 2px; box-shadow: 0 1px 1.5px rgba(11,20,26,0.13);":r?`background: ${ae}; color: #ffffff; border-radius: 22px; border-bottom-right-radius: 6px;`:n?"background: #007aff; color: #ffffff; border-radius: 18px; border-bottom-right-radius: 5px;":`${N} color: #ffffff; border-radius: ${oe}; border-bottom-right-radius: 4px;`,Ie=i?"background: #ffffff; color: #111b21; border: none; border-radius: 12px; border-top-left-radius: 2px; box-shadow: 0 1px 1.5px rgba(11,20,26,0.13);":r?"background: #efefef; color: #0f172a; border: none; border-radius: 22px; border-bottom-left-radius: 6px;":n?"background: #e9e9eb; color: #000000; border: none; border-radius: 18px; border-bottom-left-radius: 5px;":`background: ${h?"#1e293b":"#ffffff"}; color: ${h?"#f1f5f9":"#0f172a"}; border: 1px solid ${h?"rgba(148,163,184,0.2)":"#e2e8f0"}; border-radius: ${oe}; border-bottom-left-radius: 4px;`,q=h?"#1e293b":"#ffffff",ne=h?"#f1f5f9":"#0f172a",Ee=h?"rgba(148,163,184,0.2)":"#e2e8f0",ze=i?"#f0f2f5":r||n?"#ffffff":h?"#0f172a":Y?"rgba(255,255,255,0.85)":"#ffffff",re=i||r||n?"#ffffff":h?"#1e293b":"#f8fafc",ie=i||r||n||ye?"#0f172a":"#f8fafc",j=i?"transparent":r?"#dbdbdb":n?"#c7c7cc":h?"rgba(148,163,184,0.28)":"#cbd5e1",Le=i?"background: #00a884; color: #ffffff;":r?`background: ${ae}; color: #ffffff;`:n?"background: #007aff; color: #ffffff;":`${N} color: #ffffff;`,Re=n?'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>':'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>',Pe='<svg width="14" height="10" viewBox="0 0 16 11" fill="none" style="display:inline-block;vertical-align:-1px;margin-left:3px;"><path d="M11.5 1.5L5.2 8.2L2.5 5.5" stroke="#53bdeb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 1.5L8.2 8.2L6.8 6.8" stroke="#53bdeb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',se=!!(o!=null&&o.logoUrl)&&(t.mascotType==="custom"||t.mascotType==="icon"),Ue=t.mascotType==="custom"&&!!(o!=null&&o.logoUrl)&&!M&&!L,_e=v.reduce((p,U,de)=>U.role==="visitor"?de:p,-1),Ne=!M&&t.launcherAnimation!=="none"?`anim-${t.launcherAnimation}`:"";f.innerHTML=`
      <style>
        :host { all: initial; font-family: ${S}; }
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
          position: fixed; ${he} z-index: 2147483000;
          height: ${l}px; ${Ue?`width: auto; max-width: ${Math.round(l*2.4)}px; padding: 0; border-radius: 0; background: transparent; box-shadow: none; overflow: visible;`:`${L?"padding: 0 18px 0 12px; gap: 9px; width: auto;":`width: ${l}px; padding: 0;`} border-radius: ${W}; ${N} box-shadow: 0 10px 25px rgba(15,23,42,0.28); overflow: hidden;`}
          border: none; color: #fff; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .launcher.anim-float { animation: tx-float 3s ease-in-out infinite; }
        .launcher.anim-pulse { animation: tx-pulse 2.2s infinite; }
        .launcher.anim-wiggle { animation: tx-wiggle 4.2s ease-in-out infinite; }
        .launcher:hover { transform: translateY(-2px) scale(1.04); animation-play-state: paused; }
        .launcher-img {
          ${L?`height: ${l-14}px; width: auto; max-width: ${l+12}px; border-radius: 0;`:"height: 100%; width: auto; max-width: 100%; border-radius: 0; filter: drop-shadow(0 8px 16px rgba(15,23,42,0.22));"}
          object-fit: contain; display: block;
        }
        .launcher-label { font-size: ${w}; font-weight: 700; white-space: nowrap; letter-spacing: -0.01em; }
        .greeting-pill {
          position: fixed; ${me} z-index: 2147482999;
          background: ${h?"#1e293b":"#ffffff"}; color: ${h?"#f8fafc":"#0f172a"};
          border: 1px solid ${X}; border-radius: 14px;
          padding: 9px 30px 9px 13px; font-size: 12.5px; font-weight: 500; max-width: 240px;
          box-shadow: 0 12px 28px rgba(15,23,42,0.16); line-height: 1.35;
        }
        .greeting-close {
          position: absolute; top: 5px; right: 7px; border: none; background: transparent;
          color: #94a3b8; cursor: pointer; font-size: 12px; line-height: 1; padding: 2px 4px;
        }
        .panel {
          position: fixed; ${$e} z-index: 2147483000;
          width: min(${T}, calc(100vw - 24px)); height: ${_};
          background: ${we}; ${Y?"backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);":""}
          border: 1px solid ${X}; border-radius: ${t.borderRadius}px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.24);
          display: ${M?"flex":"none"}; flex-direction: column; overflow: hidden;
        }
        .header {
          ${Ce} padding: 13px 15px;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
        }
        .header-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .avatar-wrap {
          ${r&&!se?"padding: 2px; background: linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888); border-radius: 50%; flex-shrink: 0;":"flex-shrink: 0;"}
        }
        .avatar {
          height: 36px;
          ${se?"width: auto; max-width: 68px; border-radius: 0; background: transparent; border: none;":`width: 38px; height: 38px; border-radius: ${i||r||n?"50%":"12px"}; background: ${r?"#f1f5f9":n?"#e5e7eb":"rgba(255,255,255,0.2)"}; ${r?"border: 2px solid #ffffff;":""}`}
          color: ${r||n?"#0f172a":"#ffffff"};
          display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; overflow: hidden;
        }
        .avatar img { width: auto; max-width: 100%; height: 100%; object-fit: contain; display: block; }
        .title { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .subtitle { font-size: 11px; color: ${Be}; display: flex; align-items: center; gap: 5px; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: ${i?"#25d366":"#22c55e"}; display: inline-block; }
        .header-actions { display: flex; align-items: center; gap: 6px; }
        .icon-btn {
          ${Me} border: none; border-radius: ${i||r||n?"999px":"8px"};
          padding: 5px 9px; font-size: 11px; cursor: pointer; font-weight: 600;
        }
        .icon-btn:hover { ${Ae} }
        .body {
          flex: 1; overflow-y: auto; padding: 14px; ${Se}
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
        .visitor .bubble { ${Te} }
        .assistant .bubble, .humanagent .bubble { ${Ie} }
        .human-tag { font-size: 10px; font-weight: 700; color: #059669; margin-bottom: 3px; }
        .citations { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; }
        .cite-chip {
          font-size: 10px; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;
          border-radius: 999px; padding: 2px 8px; text-decoration: none; max-width: 220px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .feedback-bar { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
        .fb-btn {
          background: ${q}; border: 1px solid ${Ee}; border-radius: 6px; padding: 2px 6px;
          font-size: 11px; cursor: pointer; color: #94a3b8;
        }
        .fb-btn.active { border-color: ${a}; color: ${a}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: ${q}; border: 1px solid ${j}; border-radius: 999px; padding: 6px 11px;
          font-size: 11.5px; color: ${ne}; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${a}; color: ${a}; }
        .lead-card {
          background: ${q}; border: 1px solid ${j}; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: ${ne}; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid ${j}; border-radius: 8px; font-size: 12px; outline: none;
          background: ${re}; color: ${ie};
        }
        .lead-submit {
          ${Le} border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
        }
        .footer {
          padding: ${i||r||n?"8px 12px":"10px 12px"}; background: ${ze};
          border-top: 1px solid ${i?"rgba(0,0,0,0.06)":X};
          display: flex; flex-direction: column; gap: 5px;
        }
        .input-row {
          display: flex; gap: ${r||n?"6px":"8px"}; align-items: center;
          ${r||n?`border: 1px solid ${j}; border-radius: 999px; padding: 4px 5px 4px 14px; background: #ffffff;`:""}
        }
        .input-row:focus-within { ${r||n?`border-color: ${n?"#007aff":"#a855f7"};`:""} }
        .chat-input {
          flex: 1;
          padding: ${r||n?"6px 4px":i?"9px 14px":"10px 12px"};
          border: ${r||n?"none":`1px solid ${j}`};
          border-radius: ${i?"999px":"12px"};
          ${i?"box-shadow: 0 1px 2px rgba(0,0,0,0.06);":""}
          font-size: ${w}; outline: none; color: ${ie}; background: ${r||n?"transparent":re};
          min-width: 0;
        }
        .chat-input:focus { ${!r&&!n&&!i?`border-color: ${a};`:""} }
        .send-btn {
          ${r?"background: transparent; color: #0095f6; padding: 6px 10px; font-weight: 700;":n?"background: #007aff; color: #ffffff; width: 30px; height: 30px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;":i?"background: #00a884; color: #ffffff; width: 38px; height: 38px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0,168,132,0.28);":`${N} color: #fff; border-radius: 12px; padding: 10px 14px; font-weight: 600;`}
          border: none; font-size: ${w}; cursor: pointer; flex-shrink: 0;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      ${!M&&!V&&t.greetingBadge?`<div class="greeting-pill">${b(t.greetingBadge)}<button class="greeting-close" id="badge-close-btn" aria-label="Dismiss">×</button></div>`:""}

      <button class="launcher ${Ne}" id="launcher-btn" aria-label="Open support chat">
        ${M?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>':`${fe(t,o==null?void 0:o.logoUrl)}${L?`<span class="launcher-label">${b(t.launcherText||"")}</span>`:""}`}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar-wrap">
              <div class="avatar">
                ${ue(t,o==null?void 0:o.logoUrl)}
              </div>
            </div>
            <div style="min-width:0">
              <div class="title">${b((o==null?void 0:o.botName)||"Support Assistant")}</div>
              <div class="subtitle"><span class="dot"></span> ${b(t.headerSubtitle||(i?"online":r?"Active now":n?"iMessage • Online":(o==null?void 0:o.companyName)||"Online"))}</div>
            </div>
          </div>
          <div class="header-actions">
            ${o!=null&&o.enableLeadCapture?'<button class="icon-btn" id="lead-toggle-btn">Contact Team</button>':""}
            <button class="icon-btn" id="close-btn">✕</button>
          </div>
        </div>

        <div class="body" id="messages-box">
          ${i||n||r?`<div class="date-divider">${i?"TODAY":`Today ${Z((le=v[0])==null?void 0:le.createdAt)}`}</div>`:""}
          ${v.map((p,U)=>{const je=(o==null?void 0:o.supportRtlAuto)&&pe.test(p.content)?'dir="rtl"':"",Fe=t.showCitations&&p.citations&&p.citations.length>0?`<div class="citations">${p.citations.map(H=>H.url?`<a class="cite-chip" href="${b(H.url)}" target="_blank" rel="noopener noreferrer">${b(H.title)}</a>`:`<span class="cite-chip">${b(H.title)}</span>`).join("")}</div>`:"",We=t.showFeedback&&p.role==="assistant"&&p.id?`<div class="feedback-bar">
                    <button class="fb-btn ${p.feedback==="ThumbsUp"?"active":""}" data-fb-idx="${U}" data-val="true">👍</button>
                    <button class="fb-btn ${p.feedback==="ThumbsDown"?"active":""}" data-fb-idx="${U}" data-val="false">👎</button>
                  </div>`:"",Ye=i?`<div class="wa-meta"><span>${Z(p.createdAt)}</span>${p.role==="visitor"?Pe:""}</div>`:"",Oe=p.role==="visitor"&&U===_e?n?'<div class="status-caption">Delivered</div>':r&&U<v.length-1?'<div class="status-caption">Seen</div>':"":"";return`<div class="msg-row ${p.role}" ${je}>
                ${p.role==="humanagent"?'<div class="human-tag">Support Agent</div>':""}
                <div class="bubble"><div class="bubble-text">${p.content?Q(p.content):"<em>Thinking...</em>"}</div>${Ye}</div>
                ${Oe}
                ${Fe}
                ${We}
              </div>`}).join("")}

          ${v.length<=1&&(((ce=o==null?void 0:o.starterQuestions)==null?void 0:ce.length)||0)>0?`<div class="starters">${o.starterQuestions.map(p=>`<button class="starter-btn" data-starter="${b(p)}">${b(p)}</button>`).join("")}</div>`:""}

          ${z?`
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
            <input class="chat-input" id="chat-input" placeholder="${b(t.inputPlaceholder||(n?"iMessage":r?"Message...":i?"Message":"Ask a question..."))}" ${P?"disabled":""} autocomplete="off" />
            <button class="send-btn" type="submit" aria-label="Send message" ${P?"disabled":""}>${i||n?Re:"Send"}</button>
          </div>
          ${t.showPoweredBy||o!=null&&o.whatsAppNumber?`
            <div class="powered">
              <span>${t.showPoweredBy?b(t.poweredByText||"AI Support Assistant"):""}</span>
              ${o!=null&&o.whatsAppNumber?`<a class="wa-link" href="https://wa.me/${b(o.whatsAppNumber.replace(/[^0-9]/g,""))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`:""}
            </div>
          `:""}
        </form>
      </div>
    `,xe();const G=f.getElementById("messages-box");G&&(G.scrollTop=G.scrollHeight)}function xe(){var a,e,t,s,S,w;(a=f.getElementById("badge-close-btn"))==null||a.addEventListener("click",c=>{c.stopPropagation(),V=!0,A()}),(e=f.getElementById("launcher-btn"))==null||e.addEventListener("click",()=>{var c;M=!M,A(),M&&((c=f.getElementById("chat-input"))==null||c.focus())}),(t=f.getElementById("close-btn"))==null||t.addEventListener("click",()=>{M=!1,A()}),(s=f.getElementById("lead-toggle-btn"))==null||s.addEventListener("click",()=>{z=!z,A()}),f.querySelectorAll("[data-starter]").forEach(c=>{c.addEventListener("click",()=>{const d=c.getAttribute("data-starter")||"";d&&te(d)})}),f.querySelectorAll("[data-fb-idx]").forEach(c=>{c.addEventListener("click",async()=>{const d=Number(c.getAttribute("data-fb-idx")),y=c.getAttribute("data-val")==="true",x=v[d];x!=null&&x.id&&(x.feedback=y?"ThumbsUp":"ThumbsDown",!y&&(o!=null&&o.enableLeadCapture)&&(z=!0),A(),await fetch(`${B}/api/widget/${encodeURIComponent(E)}/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messageId:x.id,isHelpful:y})}).catch(()=>{}))})}),(S=f.getElementById("chat-form"))==null||S.addEventListener("submit",c=>{var x;c.preventDefault();const d=f.getElementById("chat-input"),y=((x=d==null?void 0:d.value)==null?void 0:x.trim())||"";!y||P||(d&&(d.value=""),te(y))}),(w=f.getElementById("lead-form"))==null||w.addEventListener("submit",async c=>{var $,u,m,g,l,L,W,T;c.preventDefault();const d=(u=($=f.getElementById("lead-name"))==null?void 0:$.value)==null?void 0:u.trim(),y=(g=(m=f.getElementById("lead-phone"))==null?void 0:m.value)==null?void 0:g.trim(),x=(L=(l=f.getElementById("lead-email"))==null?void 0:l.value)==null?void 0:L.trim(),I=(T=(W=f.getElementById("lead-note"))==null?void 0:W.value)==null?void 0:T.trim();if(!d||!y&&!x)return;(await fetch(`${B}/api/widget/${encodeURIComponent(E)}/lead`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:K,visitorSessionId:R,name:d,email:x||null,phone:y||null,requirement:I||null,sourcePageUrl:window.location.href})})).ok&&(z=!1,v.push({role:"assistant",content:"Thank you! Our support team has received your details and will reach out shortly."}),A())})}async function te(a){var s;if(P)return;P=!0;const e=new Date().toISOString();v.push({role:"visitor",content:a,createdAt:e});const t={role:"assistant",content:"",citations:[],feedback:"None",createdAt:e};v.push(t),A();try{const S=await fetch(`${B}/api/widget/${encodeURIComponent(E)}/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorSessionId:R,message:a,sourcePageUrl:window.location.href})});if(!S.ok||!S.body){t.content=o!=null&&o.enableLeadCapture?"Sorry, I could not connect right now. Please leave your details below.":"Sorry, support chat is temporarily unavailable.",z=!!(o!=null&&o.enableLeadCapture);return}const w=S.body.getReader(),c=new TextDecoder;let d="";for(;;){const{value:y,done:x}=await w.read();if(x)break;d+=c.decode(y,{stream:!0});const I=d.split(`

`);d=I.pop()||"";for(const k of I){const $=k.trim();if($.startsWith("data:"))try{const u=JSON.parse($.slice(5).trim());if(u.conversationId&&(K=u.conversationId),u.eventType==="token"&&u.token){t.content+=u.token;const m=f.getElementById("messages-box"),g=m==null?void 0:m.querySelectorAll(".assistant .bubble-text");g&&g.length>0&&(g[g.length-1].innerHTML=Q(t.content),m&&(m.scrollTop=m.scrollHeight))}else u.eventType==="done"&&(t.id=u.messageId,t.citations=u.citations||[],u.suggestLeadCapture&&(z=!0))}catch{}}}}catch{t.content="Connection error. Please try again."}finally{P=!1,A(),(s=f.getElementById("chat-input"))==null||s.focus()}}async function ge(){try{const a=await fetch(`${B}/api/widget/${encodeURIComponent(E)}/config`);if(!a.ok)return;o=await a.json();const e=await fetch(`${B}/api/widget/${encodeURIComponent(E)}/history/${encodeURIComponent(R)}`);if(e.ok){const t=await e.json();Array.isArray(t)&&t.length>0&&(v=t.map(s=>({id:s.id,role:String(s.role||"assistant").toLowerCase(),content:s.content,citations:s.citations||[],feedback:s.feedback||"None",createdAt:s.createdAtUtc})))}v.length===0&&(o!=null&&o.welcomeMessage)&&v.push({role:"assistant",content:o.welcomeMessage,createdAt:new Date().toISOString()}),A()}catch(a){console.warn("[TexasAI Widget] Failed to initialize:",a)}}ge()})()})();
