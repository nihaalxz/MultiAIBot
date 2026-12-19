(function(){"use strict";(()=>{const f=document.currentScript,m=(f==null?void 0:f.getAttribute("data-key"))||window.__TEXAS_AI_BOT_KEY__||"";if(!m){console.warn("[TexasAI Widget] Missing data-key attribute.");return}let u=(f==null?void 0:f.getAttribute("data-api"))||window.__TEXAS_AI_API_URL__||"";if(!u&&(f!=null&&f.src))try{u=new URL(f.src).origin}catch{u=window.location.origin}u=u.replace(/\/+$/,"");const S=`texas_ai_session_${m}`;let k=localStorage.getItem(S)||"";k||(k=(crypto.randomUUID?crypto.randomUUID():`${Date.now()}_${Math.random().toString(36).slice(2)}`).replace(/-/g,""),localStorage.setItem(S,k));let e=null,T=null,$=!1,I=!1,w=!1,h=[];const C=document.createElement("div");C.id="texas-ai-chatbot-root",document.body.appendChild(C);const i=C.attachShadow({mode:"open"}),j=/[\u0600-\u06FF]/;function l(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function _(a){let o=l(a);return o=o.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>"),o=o.replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">$1</a>'),o.replace(/\n/g,"<br>")}function x(){var y;const a=(e==null?void 0:e.primaryColor)||"#2563eb",d=(e==null?void 0:e.widgetPosition)==="bottom-left"?"left: 20px;":"right: 20px;";i.innerHTML=`
      <style>
        :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        * { box-sizing: border-box; }
        .launcher {
          position: fixed; bottom: 20px; ${d} z-index: 2147483000;
          width: 58px; height: 58px; border-radius: 999px; border: none;
          background: ${a}; color: #fff; cursor: pointer;
          box-shadow: 0 10px 25px rgba(15,23,42,0.28);
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .launcher:hover { transform: translateY(-2px) scale(1.04); }
        .panel {
          position: fixed; bottom: 90px; ${d} z-index: 2147483000;
          width: min(390px, calc(100vw - 24px)); height: min(580px, calc(100vh - 115px));
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px;
          box-shadow: 0 20px 50px rgba(15,23,42,0.22);
          display: ${$?"flex":"none"}; flex-direction: column; overflow: hidden;
        }
        .header {
          background: ${a}; color: #fff; padding: 14px 16px;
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
        .visitor .bubble { background: ${a}; color: #fff; border-bottom-right-radius: 4px; }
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
        .fb-btn.active { border-color: ${a}; color: ${a}; background: #eff6ff; }
        .starters { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
        .starter-btn {
          background: #fff; border: 1px solid #cbd5e1; border-radius: 999px; padding: 6px 11px;
          font-size: 11px; color: #1e293b; cursor: pointer; text-align: left;
        }
        .starter-btn:hover { border-color: ${a}; color: ${a}; }
        .lead-card {
          background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px;
          display: flex; flex-direction: column; gap: 8px; margin-top: 4px;
        }
        .lead-card h4 { margin: 0; font-size: 12px; color: #0f172a; }
        .lead-input {
          width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 12px; outline: none;
        }
        .lead-submit {
          background: ${a}; color: #fff; border: none; border-radius: 8px; padding: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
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
        .chat-input:focus { border-color: ${a}; background: #fff; }
        .send-btn {
          background: ${a}; color: #fff; border: none; border-radius: 12px;
          padding: 10px 14px; font-size: 13px; font-weight: 600; cursor: pointer;
        }
        .send-btn:disabled { opacity: 0.55; cursor: not-allowed; }
        .powered { font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; align-items: center; }
        .wa-link { color: #16a34a; text-decoration: none; font-weight: 600; }
      </style>

      <button class="launcher" id="launcher-btn" aria-label="Open support chat">
        ${$?'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 6 6 18M6 6l12 12"/></svg>':'<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'}
      </button>

      <div class="panel" role="dialog" aria-label="Customer support chat">
        <div class="header">
          <div class="header-left">
            <div class="avatar">
              ${e!=null&&e.logoUrl?`<img src="${l(e.logoUrl)}" alt="Logo" />`:l(((e==null?void 0:e.companyName)||"AI").slice(0,2).toUpperCase())}
            </div>
            <div style="min-width:0">
              <div class="title">${l((e==null?void 0:e.botName)||"Support Assistant")}</div>
              <div class="subtitle"><span class="dot"></span> ${l((e==null?void 0:e.companyName)||"Online")}</div>
            </div>
          </div>
          <div class="header-actions">
            ${e!=null&&e.enableLeadCapture?'<button class="icon-btn" id="lead-toggle-btn">Contact Team</button>':""}
            <button class="icon-btn" id="close-btn">✕</button>
          </div>
        </div>

        <div class="body" id="messages-box">
          ${h.map((t,n)=>{const s=(e==null?void 0:e.supportRtlAuto)&&j.test(t.content)?'dir="rtl"':"",E=t.citations&&t.citations.length>0?`<div class="citations">${t.citations.map(b=>b.url?`<a class="cite-chip" href="${l(b.url)}" target="_blank" rel="noopener noreferrer">${l(b.title)}</a>`:`<span class="cite-chip">${l(b.title)}</span>`).join("")}</div>`:"",A=t.role==="assistant"&&t.id?`<div class="feedback-bar">
                    <button class="fb-btn ${t.feedback==="ThumbsUp"?"active":""}" data-fb-idx="${n}" data-val="true">👍</button>
                    <button class="fb-btn ${t.feedback==="ThumbsDown"?"active":""}" data-fb-idx="${n}" data-val="false">👎</button>
                  </div>`:"";return`<div class="msg-row ${t.role}" ${s}>
                ${t.role==="humanagent"?'<div class="human-tag">Support Agent</div>':""}
                <div class="bubble">${t.content?_(t.content):"<em>Thinking...</em>"}</div>
                ${E}
                ${A}
              </div>`}).join("")}

          ${h.length<=1&&(((y=e==null?void 0:e.starterQuestions)==null?void 0:y.length)||0)>0?`<div class="starters">${e.starterQuestions.map(t=>`<button class="starter-btn" data-starter="${l(t)}">${l(t)}</button>`).join("")}</div>`:""}

          ${w?`
            <form class="lead-card" id="lead-form">
              <h4>Connect with ${l((e==null?void 0:e.companyName)||"our team")}</h4>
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
            <input class="chat-input" id="chat-input" placeholder="Ask a question..." ${I?"disabled":""} autocomplete="off" />
            <button class="send-btn" type="submit" ${I?"disabled":""}>Send</button>
          </div>
          <div class="powered">
            <span>AI Support Assistant</span>
            ${e!=null&&e.whatsAppNumber?`<a class="wa-link" href="https://wa.me/${l(e.whatsAppNumber.replace(/[^0-9]/g,""))}" target="_blank" rel="noopener noreferrer">WhatsApp Support ↗</a>`:""}
          </div>
        </form>
      </div>
    `,M();const r=i.getElementById("messages-box");r&&(r.scrollTop=r.scrollHeight)}function M(){var a,o,d,r,y;(a=i.getElementById("launcher-btn"))==null||a.addEventListener("click",()=>{var t;$=!$,x(),$&&((t=i.getElementById("chat-input"))==null||t.focus())}),(o=i.getElementById("close-btn"))==null||o.addEventListener("click",()=>{$=!1,x()}),(d=i.getElementById("lead-toggle-btn"))==null||d.addEventListener("click",()=>{w=!w,x()}),i.querySelectorAll("[data-starter]").forEach(t=>{t.addEventListener("click",()=>{const n=t.getAttribute("data-starter")||"";n&&B(n)})}),i.querySelectorAll("[data-fb-idx]").forEach(t=>{t.addEventListener("click",async()=>{const n=Number(t.getAttribute("data-fb-idx")),c=t.getAttribute("data-val")==="true",s=h[n];s!=null&&s.id&&(s.feedback=c?"ThumbsUp":"ThumbsDown",!c&&(e!=null&&e.enableLeadCapture)&&(w=!0),x(),await fetch(`${u}/api/widget/${encodeURIComponent(m)}/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messageId:s.id,isHelpful:c})}).catch(()=>{}))})}),(r=i.getElementById("chat-form"))==null||r.addEventListener("submit",t=>{var s;t.preventDefault();const n=i.getElementById("chat-input"),c=((s=n==null?void 0:n.value)==null?void 0:s.trim())||"";!c||I||(n&&(n.value=""),B(c))}),(y=i.getElementById("lead-form"))==null||y.addEventListener("submit",async t=>{var b,p,g,v,L,z,U,R;t.preventDefault();const n=(p=(b=i.getElementById("lead-name"))==null?void 0:b.value)==null?void 0:p.trim(),c=(v=(g=i.getElementById("lead-phone"))==null?void 0:g.value)==null?void 0:v.trim(),s=(z=(L=i.getElementById("lead-email"))==null?void 0:L.value)==null?void 0:z.trim(),E=(R=(U=i.getElementById("lead-note"))==null?void 0:U.value)==null?void 0:R.trim();if(!n||!c&&!s)return;(await fetch(`${u}/api/widget/${encodeURIComponent(m)}/lead`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({conversationId:T,visitorSessionId:k,name:n,email:s||null,phone:c||null,requirement:E||null,sourcePageUrl:window.location.href})})).ok&&(w=!1,h.push({role:"assistant",content:"Thank you! Our support team has received your details and will reach out shortly."}),x())})}async function B(a){var d;if(I)return;I=!0,h.push({role:"visitor",content:a});const o={role:"assistant",content:"",citations:[],feedback:"None"};h.push(o),x();try{const r=await fetch(`${u}/api/widget/${encodeURIComponent(m)}/chat`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorSessionId:k,message:a,sourcePageUrl:window.location.href})});if(!r.ok||!r.body){o.content=e!=null&&e.enableLeadCapture?"Sorry, I could not connect right now. Please leave your details below.":"Sorry, support chat is temporarily unavailable.",w=!!(e!=null&&e.enableLeadCapture);return}const y=r.body.getReader(),t=new TextDecoder;let n="";for(;;){const{value:c,done:s}=await y.read();if(s)break;n+=t.decode(c,{stream:!0});const E=n.split(`

`);n=E.pop()||"";for(const A of E){const b=A.trim();if(b.startsWith("data:"))try{const p=JSON.parse(b.slice(5).trim());if(p.conversationId&&(T=p.conversationId),p.eventType==="token"&&p.token){o.content+=p.token;const g=i.getElementById("messages-box"),v=g==null?void 0:g.querySelectorAll(".assistant .bubble");v&&v.length>0&&(v[v.length-1].innerHTML=_(o.content),g&&(g.scrollTop=g.scrollHeight))}else p.eventType==="done"&&(o.id=p.messageId,o.citations=p.citations||[],p.suggestLeadCapture&&(w=!0))}catch{}}}}catch{o.content="Connection error. Please try again."}finally{I=!1,x(),(d=i.getElementById("chat-input"))==null||d.focus()}}async function N(){try{const a=await fetch(`${u}/api/widget/${encodeURIComponent(m)}/config`);if(!a.ok)return;e=await a.json();const o=await fetch(`${u}/api/widget/${encodeURIComponent(m)}/history/${encodeURIComponent(k)}`);if(o.ok){const d=await o.json();Array.isArray(d)&&d.length>0&&(h=d.map(r=>({id:r.id,role:String(r.role||"assistant").toLowerCase(),content:r.content,citations:r.citations||[],feedback:r.feedback||"None"})))}h.length===0&&(e!=null&&e.welcomeMessage)&&h.push({role:"assistant",content:e.welcomeMessage}),x()}catch(a){console.warn("[TexasAI Widget] Failed to initialize:",a)}}N()})()})();
