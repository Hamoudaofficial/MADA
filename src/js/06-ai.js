
(()=>{
const A={msgs:[],conv:null,busy:false,draft:"",ctrl:null,list:null,quota:null,quotaState:"idle",engine:"",mode:(()=>{try{return localStorage.getItem("madaAiMode")==="deep"?"deep":"fast"}catch(e){return"fast"}})(),infoX:(()=>{try{return localStorage.getItem("madaAiInfoX")==="1"}catch(e){return false}})(),fb:{}};
const gt=async()=>{try{const r=await madaSb.auth.getSession();return(r.data&&r.data.session&&r.data.session.access_token)||""}catch(e){return""}};
const IL='<svg class="ai-s" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',IT='<svg class="ai-s" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
const listHtml=()=>{const l=A.list;if(!l)return"";const it=l.items;return `<div class="ai-list" role="dialog" aria-label="${L("المحادثات","Chats")}"><div class="ai-lh"><h3>${L("المحادثات","Chats")}</h3><span class="ai-lha">${A.conv?`<button class="ai-chip sm" data-ai-del="${esc(A.conv)}">${IT}${L("حذف الحالية","Delete current")}</button>`:""}<button class="ai-chip sm" data-ai-new>${ic("plus")}${L("محادثة جديدة","New chat")}</button></span></div><div class="ai-lg">${l.loading?think():it&&it.length?it.map(c=>`<div class="ai-li${c.id===A.conv?" on":""}"><button class="o" data-ai-open="${esc(c.id)}"><b dir="auto">${esc(c.title||L("محادثة","Chat"))}</b><small>${esc(new Date(c.updated_at).toLocaleString(S.lang==="ar"?"ar":"en",{dateStyle:"medium",timeStyle:"short"}))}</small></button><button class="x" data-ai-del="${esc(c.id)}" aria-label="${L("حذف المحادثة","Delete chat")}">${IT}</button></div>`).join(""):`<p class="ai-note">${L("لا توجد محادثات محفوظة.","No saved chats.")}</p>`}</div><button class="ai-chip" data-ai-listx>${L("إغلاق","Close")}</button></div>`};
const ERR={insufficient_ai_credits:["انتهى رصيدك من الذكاء الاصطناعي. اشحن للمتابعة.","Your AI credit has run out. Top up to continue."],fair_use_exceeded:["بلغت حد الاستخدام العادل لليوم.","You reached today’s fair-use limit."],unauthorized:["سجّل الدخول لاستخدام MADA AI.","Sign in to use MADA AI."],quota_exceeded:["انتهت حصتك اليومية. جرّب غدًا.","Daily quota reached. Try again tomorrow."],providers_busy:["الخدمة مشغولة حاليًا. حاول بعد قليل.","The service is busy. Try again shortly."],region_restricted:["هذه الميزة غير متاحة في منطقتك.","Not available in your region."],bad_request:["تعذر إرسال الرسالة.","Couldn’t send the message."],rate_limited:["طلبات كثيرة بسرعة. انتظر قليلًا.","Too many requests. Wait a moment."],not_found:["المحادثة غير موجودة.","Conversation not found."]};
const SUG=[["اكتب لي منشورًا جذابًا عن فكرتي، وسأخبرك بها","Help me write an engaging post about my idea","note"],["لخّص لي نصًا سألصقه في نقاط واضحة","Summarize a text I will paste, in clear points","spark"],["اشرح لي فكرة صعبة بمثال من الحياة اليومية","Explain a hard idea with a real-life example","bulb"],["راجع خطتي وقل لي أقوى نقاطها وأخطر ثغراتها","Review my plan: strengths and biggest risks","chart"],["عندي مشكلة في المنصة، ساعدني أحلها خطوة بخطوة","I have a problem on the platform, help me fix it step by step","help"],["اشرح لي أقسام MADA وكيف أستخدم المحفظة والنقاط","Explain MADA sections and how the wallet and points work","grid"]];
const AILOGO=c=>`<span class="ai-logo ${c||""}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6-5.6-1.9 5.6-1.9z" fill="#fff"/><path d="M18.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="#fff" opacity=".9"/></svg></span>`;
const AITAG=()=>`<span class="ai-tag">${L("ذكاء اصطناعي","AI")}</span>`;
const fmt=x=>{
 const blocks=[];
 let h=esc(x).replace(/```(?:[a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g,(m,c)=>{blocks.push(`<pre dir="ltr"><code>${c.replace(/\n$/,"")}</code></pre>`);return "\u0001"+(blocks.length-1)+"\u0001"});
 const inline=t=>t.replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/(^|\s)\*([^\s*][^*\n]*?)\*/g,"$1<i>$2</i>");
 const out=[];let list=null;
 const close=()=>{if(list){out.push(list==="ul"?"</ul>":"</ol>");list=null}};
 for(const raw of h.split("\n")){
  const ln=raw.trim();
  const ph=ln.match(/^\u0001(\d+)\u0001$/);
  if(ph){close();out.push(blocks[+ph[1]]);continue}
  if(!ln){close();continue}
  let m;
  if(m=ln.match(/^#{1,3}\s+(.+)$/)){close();out.push(`<h4>${inline(m[1])}</h4>`)}
  else if(/^(-{3,}|\*{3,})$/.test(ln)){close();out.push("<hr>")}
  else if(m=ln.match(/^&gt;\s?(.*)$/)){close();out.push(`<blockquote>${inline(m[1])}</blockquote>`)}
  else if(m=ln.match(/^[-*•]\s+(.+)$/)){if(list!=="ul"){close();out.push("<ul>");list="ul"}out.push(`<li>${inline(m[1])}</li>`)}
  else if(m=ln.match(/^\d+[.)]\s+(.+)$/)){if(list!=="ol"){close();out.push("<ol>");list="ol"}out.push(`<li>${inline(m[1])}</li>`)}
  else{close();out.push(`<p>${inline(ln)}</p>`)}
 }
 close();return out.join("");
};
const think=()=>`<span class="ai-think" role="status"><span class="ai-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ai-tl">${L("يفكّر…","Thinking…")}</span></span>`;
const msgHtml=(m,i)=>m.role==="user"
 ?`<div class="ai-rm ai-u"><div class="ai-m ai-user" id="${m.id}">${fmt(m.text)}</div></div>`
 :`<div class="ai-rm ai-a">${AILOGO("sm")}<div class="ai-col"><div class="ai-m ai-assistant${m.err?" ai-err":""}${m.live&&m.text?" ai-live":""}" id="${m.id}">${m.text?fmt(m.text):think()}</div>${!m.live&&m.text?`<span class="ai-acts"><button class="ai-cp" data-ai-copy="${i}">${L("نسخ","Copy")}</button>${m.err?`<button class="ai-cp" data-ai-retry>${L("إعادة المحاولة","Retry")}</button>`:`<button class="ai-cp" data-ai-fb="up:${i}" aria-pressed="${A.fb[i]==="up"}" aria-label="${L("رد مفيد","Helpful reply")}">${ic("thumb-up")}</button><button class="ai-cp" data-ai-fb="down:${i}" aria-pressed="${A.fb[i]==="down"}" aria-label="${L("رد غير مفيد","Unhelpful reply")}">${ic("thumb-down")}</button>`}</span>`:""}</div></div>`;
const hero=()=>`<div class="ai-hero"><div class="ai-orb-big" aria-hidden="true"><i></i><i></i>${AILOGO("xl")}</div><h2>${L("كيف أقدر أساعدك؟","How can I help?")}</h2><div class="ai-chips">${SUG.map(s=>`<button class="ai-chip ai-sug" data-ai-chip="${esc(L(s[0],s[1]))}"><span class="ai-sug-ic" aria-hidden="true">${ic(s[2]||"spark")}</span><span>${esc(L(s[0],s[1]))}</span></button>`).join("")}</div></div>`;
let seq=0;
async function loadQuota(){if(A.quotaState==="loading"||!madaCurrentUser)return;A.quotaState="loading";try{A.quota=await aiCall("/api/ai/quota");window.__aiQ=A.quota;A.quotaState="ready"}catch(e){A.quotaState="error"}draw()}
const quotaShort=()=>{const q=A.quota;
 const t=A.quotaState==="loading"?L("الحصة: جارٍ التحميل…","Quota: loading…")
 :A.quotaState==="error"?L("الحصة اليومية غير متاحة","Daily quota unavailable")
 :q?L("حصة اليوم "+q.used+"/"+q.limit,"Today "+q.used+"/"+q.limit):"";
 const full=q?L("حصة الرسائل اليومية من الخادم: استخدمت "+q.used+" من "+q.limit,"Daily message quota from the server: "+q.used+" of "+q.limit+" used")+(q.resets_at?L(" · تتجدد "," · resets ")+new Date(q.resets_at).toLocaleString(S.lang==="ar"?"ar":"en",{dateStyle:"medium",timeStyle:"short"}):"")+(A.engine?L(" · آخر محرك رد: "," · Last reply engine: ")+A.engine:""):"";
 return t?`<small class="ai-hq" role="status" title="${esc(full)}">${esc(t)}</small>`:""};
const infoHtml=()=>{const err=A.quotaState==="error";
 if(A.infoX&&!err)return"";if(A.msgs.length&&!err)return"";
 const q=A.quota,ded=q&&q.credits_deduction?L("تُخصم وحدات خطة AI من رصيدك مع كل رسالة ويتحدث الرصيد بعد الرد.","AI plan units are deducted with each message; balance updates after the reply."):L("خصم وحدات خطة AI غير مفعّل بعد على الخادم؛ المستهلك حاليًا حصة الرسائل اليومية فقط ورصيد خطتك لا ينقص بالمحادثة.","AI plan-unit deduction is not enabled on the server yet; only the daily message quota is consumed and your plan balance does not decrease from chatting.");
 return `<div class="ai-info" role="note"><p>${esc(L("قد يمر ردّك عبر مزوّدين خارجيين للذكاء الاصطناعي. لا ترسل بيانات حساسة.","Replies may pass through external AI providers. Don’t send sensitive data."))} ${esc(ded)}${err?" "+esc(L("تعذر تحميل حصة الرسائل اليومية؛ رصيد خطة AI مصدره حساب الاشتراكات.","Could not load the daily message quota; the AI plan balance comes from your subscription account.")):""}</p>${err?`<button class="ai-chip sm" data-ai-quota>${L("إعادة تحميل الحصة","Reload quota")}</button>`:""}<button class="ai-infox" data-ai-infox aria-label="${L("إخفاء هذه الملاحظة","Hide this note")}">${ic("x")}</button></div>`};
V.ai=()=>{if(madaCurrentUser&&A.quotaState==="idle")loadQuota();
 const hd=`<header class="ai-h"><button class="ib" data-go="msgs" aria-label="${L("رجوع إلى الرسائل","Back to messages")}">${ic("back")}</button>${AILOGO("sm")}<div class="ai-ht"><h1>MADA AI ${AITAG()}</h1>${quotaShort()}</div>${madaCurrentUser&&window.madaSubs?madaSubs.meter():""}${madaCurrentUser&&window.madaAiVoice?madaAiVoice.row():""}${madaCurrentUser&&!A.busy?`<button class="ib" data-ai-list aria-label="${L("المحادثات","Chats")}">${IL}</button>`:""}</header>`;
 if(!madaCurrentUser){A.msgs=[];A.conv=null;A.list=null;A.quota=null;A.quotaState="idle";A.engine="";window.__aiQ=null;return hd+`<div class="empty">${ic("star")}<p>${L("سجّل الدخول لاستخدام MADA AI.","Sign in to use MADA AI.")}</p></div>`}
 const aur=`<div class="ai-aurora" aria-hidden="true"><i></i><i></i><i></i></div>`;
 const body=A.msgs.length?A.msgs.map(msgHtml).join(""):hero();
 const btn=A.busy?`<button class="ai-btn" data-ai-stop aria-label="${L("إيقاف","Stop")}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg></button>`:`<button class="ai-btn" data-ai-send ${A.draft&&A.draft.trim()?"":"disabled"} aria-label="${L("إرسال","Send")}">${ic("send")}</button>`;
 const ctxChip=window.__aiCtx?`<span class="ai-ctx">${ic("spark")}<span>${esc(String(window.__aiCtx).trim())}</span><button type="button" data-ai-ctx-x aria-label="${L("إزالة سياق الصفحة","Remove page context")}">${ic("x")}</button></span>`:"";
 const modes=`<div class="ai-modes" role="group" aria-label="${L("وضع الرد","Reply mode")}">${ctxChip}<button class="ai-mode" data-ai-mode="fast" aria-pressed="${A.mode==="fast"}" aria-label="${L("سريع: أسرع أول كلمة للأسئلة اليومية","Fast: fastest first word for everyday questions")}">${ic("zap")}${L("سريع","Fast")}</button><button class="ai-mode" data-ai-mode="deep" aria-pressed="${A.mode==="deep"}" aria-label="${L("عميق: تحليل أعمق للأسئلة المعقدة","Deep: deeper analysis for complex questions")}">${ic("brain")}${L("عميق","Deep")}</button></div>`;
 return aur+`<div class="ai-page">${hd}${infoHtml()}<div id="aiLog" class="ai-log" role="log" aria-live="polite">${body}</div><div class="ai-comp">${modes}<div class="ai-crow"><textarea id="aiIn" rows="1" maxlength="8000" aria-label="${L("اكتب رسالتك","Type your message")}" placeholder="${L("اسأل MADA AI…","Ask MADA AI…")}">${esc(A.draft)}</textarea>${window.madaAiVoice?madaAiVoice.mic():""}${btn}</div></div>${listHtml()}</div>`;
};
const rmq=matchMedia("(prefers-reduced-motion:reduce)");
const fx=(()=>{const AC=window.AudioContext||window.webkitAudioContext;let cx=null,ok=false;
const unlock=()=>{ok=true;if(!AC)return;try{cx=cx||new AC();if(cx.state==="suspended")cx.resume()}catch(e){}};
["pointerdown","keydown","touchend"].forEach(n=>addEventListener(n,unlock,{capture:true,passive:true}));
const tone=(f,s,d,g,f2,ty)=>{const o=cx.createOscillator(),v=cx.createGain(),t=cx.currentTime+s;o.type=ty||"sine";o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+.015);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v);v.connect(cx.destination);o.start(t);o.stop(t+d+.03)};
const K={s:()=>tone(620,0,.09,.09,900),r:()=>{tone(660,0,.12,.1);tone(880,.09,.18,.09)},e:()=>{tone(220,0,.16,.1,160,"triangle");tone(160,.13,.2,.09,110,"triangle")}};
const play=k=>{if(!ok||!cx||!S.snd||madaPrefs.aimute)return;try{if(cx.state==="suspended")cx.resume();K[k]()}catch(e){}};
return{send:()=>play("s"),recv:()=>play("r"),err:()=>play("e"),buzz:()=>{try{if(navigator.vibrate&&document.visibilityState==="visible")navigator.vibrate(12)}catch(e){}}}})();
const FADE=260;
const fade=(el,b)=>{if(rmq.matches)return;const now=performance.now(),tot=(el.textContent||"").length,from=Math.min(b._n||0,tot);b._n=tot;
const sg=b._sg=(b._sg||[]).filter(g=>now-g.t<FADE);if(tot>from)sg.push({s:from,e:tot,t:now});if(!sg.length)return;
const ns=[],tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let pos=0;
for(let n=tw.nextNode();n;n=tw.nextNode()){ns.push([n,pos]);pos+=n.nodeValue.length}
for(const [n,p] of ns){const v=n.nodeValue,end=p+v.length,cuts=[];
for(const g of sg){const a=Math.max(g.s,p),z=Math.min(g.e,end);if(z>a)cuts.push([a-p,z-p,now-g.t])}
if(!cuts.length)continue;cuts.sort((x,y)=>x[0]-y[0]);
const fr=document.createDocumentFragment();let i=0;
for(const [a,z,age] of cuts){if(a<i)continue;if(a>i)fr.appendChild(document.createTextNode(v.slice(i,a)));const sp=document.createElement("span");sp.className="ai-w";sp.style.animationDelay="-"+Math.round(age)+"ms";sp.textContent=v.slice(a,z);fr.appendChild(sp);i=z}
if(i<v.length)fr.appendChild(document.createTextNode(v.slice(i)));n.parentNode.replaceChild(fr,n)}};
const upd=b=>{const el=document.getElementById(b.id);if(!el)return;const lg=document.getElementById("aiLog"),near=lg?lg.scrollHeight-lg.scrollTop-lg.clientHeight<90:false;el.classList.add("ai-live");el.innerHTML=fmt(b.text);fade(el,b);if(lg&&near)lg.scrollTop=lg.scrollHeight};
const draw=()=>{if(S.view!=="ai")return;render();const lg=document.getElementById("aiLog");if(lg)lg.scrollTop=lg.scrollHeight;if(!A.busy&&matchMedia("(hover:hover)").matches){const i=document.getElementById("aiIn");if(i)i.focus()}};
async function send(pre){
 const inp=document.getElementById("aiIn"),raw=pre!=null?pre:(inp?inp.value:A.draft),text=String(raw||"").trim();
 if(!text||A.busy)return;
 // Visible page-context chip attaches only to a message the user typed.
 const ctx=pre==null?(window.__aiCtx||""):"";if(ctx)window.__aiCtx="";
 const wire=ctx?ctx+text:text;
 let tok="";try{const r=await madaSb.auth.getSession();tok=(r.data&&r.data.session&&r.data.session.access_token)||""}catch(e){}
 if(!tok){toast(L(ERR.unauthorized[0],ERR.unauthorized[1]));return}
 A.draft="";A.busy=true;fx.send();
 A.msgs.push({role:"user",text,id:"aiU"+(++seq)});
 const bot={role:"assistant",text:"",id:"aiB"+(++seq),live:true};A.msgs.push(bot);
 draw();
 const ctrl=A.ctrl=new AbortController();
 try{
  const r=await fetch("/api/ai/chat",{method:"POST",signal:ctrl.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},body:JSON.stringify({message:wire,mode:A.mode,conversation_id:A.conv||undefined})});
  if(!r.ok||!r.body){let c="providers_busy";try{c=(await r.json()).error||c}catch(e){}throw {code:c}}
  const rd=r.body.getReader(),dec=new TextDecoder();let buf="";
  for(;;){
   const {done,value}=await rd.read();if(done)break;
   buf+=dec.decode(value,{stream:true});
   const parts=buf.split("\n\n");buf=parts.pop();
   for(const p of parts){
    let e="",d="";
    for(const ln of p.split("\n")){if(ln.startsWith("event: "))e=ln.slice(7);else if(ln.startsWith("data: "))d+=ln.slice(6)}
    if(!d)continue;
    let j;try{j=JSON.parse(d)}catch(x){continue}
    if(e==="meta"){if(j.conversation_id)A.conv=j.conversation_id;if(j.engine)A.engine=String(j.engine)}
    else if(e==="done"){if(j.engine)A.engine=String(j.engine);if(j.quota){A.quota=j.quota;A.quotaState="ready";window.__aiQ=j.quota}window.madaSubs&&madaSubs.refresh()}
    else if(e==="delta"){if(!bot._g){bot._g=1;fx.recv();fx.buzz()}bot.text+=j.text;upd(bot);window.madaAiVoice&&madaAiVoice.delta(bot)}
    else if(e==="error")throw {code:j.code};
   }
  }
 }catch(x){
  if(!(x&&x.name==="AbortError")){const c=(x&&x.code)||"providers_busy",m=ERR[c]||ERR.providers_busy;fx.err();if(c==="insufficient_ai_credits"&&window.madaSubs)setTimeout(madaSubs.topup,400);if(!bot.text){bot.text=L(m[0],m[1]);bot.err=1}}
 }
 if(!bot.text)bot.text=L("(بلا رد)","(no reply)");
 bot.live=false;A.busy=false;A.ctrl=null;window.madaAiVoice&&madaAiVoice.done(bot);
 const le=document.getElementById(bot.id);
 if(le&&!rmq.matches&&le.classList.contains("ai-live")){le.classList.add("ai-end");setTimeout(()=>{if(!A.busy)draw()},300)}else draw();
}
async function aiCall(path,opt){const tk=await gt();if(!tk)throw{code:"unauthorized"};const r=await fetch(path,{...opt,headers:{...(opt&&opt.headers),Authorization:"Bearer "+tk}});let j={};try{j=await r.json()}catch(e){}if(!r.ok)throw{code:j.error||"providers_busy"};return j}
const aiErr=x=>{const m=ERR[(x&&x.code)||"providers_busy"]||ERR.providers_busy;toast(L(m[0],m[1]))};
async function openList(){A.list={loading:true,items:null};draw();try{const j=await aiCall("/api/ai/conversations");A.list={loading:false,items:j.items||[]}}catch(x){A.list=null;aiErr(x)}draw()}
async function openConv(id){if(A.busy)return;try{const j=await aiCall("/api/ai/conversation?id="+encodeURIComponent(id));A.msgs=(j.messages||[]).map(m=>({role:m.role==="user"?"user":"assistant",text:String(m.content||""),id:(m.role==="user"?"aiU":"aiB")+(++seq)}));A.conv=id;A.list=null;draw()}catch(x){aiErr(x)}}
async function delConv(id){if(A.busy||!id)return;if(!confirm(L("حذف هذه المحادثة ورسائلها نهائيًا؟","Delete this chat and its messages permanently?")))return;try{await aiCall("/api/ai/conversation?id="+encodeURIComponent(id),{method:"DELETE"});if(A.conv===id){A.msgs=[];A.conv=null}if(A.list&&A.list.items)A.list.items=A.list.items.filter(c=>c.id!==id);toast(L("تم حذف المحادثة","Chat deleted"));draw()}catch(x){aiErr(x)}}
/* الصف المميز داخل الرسائل */
const m0=V.msgs;
V.msgs=()=>{
 const h=m0();
 const row=`<button class="ai-row" data-go="ai" aria-label="MADA AI">${AILOGO()}<div class="g"><b>MADA AI ${AITAG()}</b><small>${L("مساعدك الذكي · اسأل أي شيء","Your AI assistant · ask anything")}</small></div></button>`;
 if(h.includes('<div class="ml">'))return h.replace('<div class="ml">',()=>row+'<div class="ml">');
 return h.replace('<div class="empty">',()=>row+'<div class="empty">');
};
/* ملء الشاشة: لا قسم تنقل نشط مضلل داخل AI؛ زر AI نفسه يُبرز كنشط */
const n0=nav;
nav=function(){n0.apply(this,arguments);const on=S.view==="ai";document.documentElement.classList.toggle("ai-on",on);if(!on&&window.madaAiVoice)madaAiVoice.end()};
const setVh=()=>{const vv=window.visualViewport,h=Math.round(vv?vv.height:innerHeight),top=Math.round(vv?vv.offsetTop:0),kb=Math.max(0,innerHeight-h-top),root=document.documentElement;root.style.setProperty("--ai-vh",h+"px");root.style.setProperty("--ai-top",top+"px");root.style.setProperty("--kb",kb+"px");root.classList.toggle("kb-on",kb>120)};
setVh();addEventListener("resize",setVh);if(window.visualViewport){visualViewport.addEventListener("resize",setVh);visualViewport.addEventListener("scroll",setVh)}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.hasAttribute("data-ai-ctx-x")){window.__aiCtx="";draw()}
 else if(b.hasAttribute("data-ai-send"))send();
 else if(b.hasAttribute("data-ai-stop")){if(A.ctrl)A.ctrl.abort()}
 else if(b.hasAttribute("data-ai-new")&&!A.busy){A.msgs=[];A.conv=null;A.list=null;draw()}
 else if(b.hasAttribute("data-ai-infox")){A.infoX=true;try{localStorage.setItem("madaAiInfoX","1")}catch(e){}draw()}
 else if(b.hasAttribute("data-ai-quota")){A.quotaState="idle";loadQuota()}
 else if(b.hasAttribute("data-ai-list"))openList();
 else if(b.hasAttribute("data-ai-listx")){A.list=null;draw()}
 else if(b.hasAttribute("data-ai-open"))openConv(b.dataset.aiOpen);
 else if(b.hasAttribute("data-ai-del"))delConv(b.dataset.aiDel);
 else if(b.hasAttribute("data-ai-chip"))send(b.dataset.aiChip);
 else if(b.hasAttribute("data-ai-mode")){A.mode=b.dataset.aiMode==="deep"?"deep":"fast";try{localStorage.setItem("madaAiMode",A.mode)}catch(e){}draw()}
 else if(b.hasAttribute("data-ai-retry")&&!A.busy){const u=[...A.msgs].reverse().find(m=>m.role==="user");if(u){A.msgs=A.msgs.filter(m=>!m.err);send(u.text)}}
 else if(b.hasAttribute("data-ai-fb")){const[k,i]=b.dataset.aiFb.split(":");A.fb[i]=A.fb[i]===k?null:k;try{localStorage.setItem("madaAiFb",JSON.stringify(A.fb))}catch(e){}toast(L("شكرًا، حفظنا تقييمك على هذا الجهاز","Thanks, feedback saved on this device"));draw()}
 else if(b.hasAttribute("data-ai-copy")){const m=A.msgs[+b.dataset.aiCopy];if(m&&navigator.clipboard)navigator.clipboard.writeText(m.text).then(()=>toast(L("تم النسخ","Copied"))).catch(()=>toast(L("تعذر النسخ","Couldn’t copy")))}
});
document.addEventListener("input",e=>{const t=e.target;if(t&&t.id==="aiIn"){A.draft=t.value;const sb=document.querySelector("[data-ai-send]");if(sb)sb.disabled=!t.value.trim();t.style.height="auto";t.style.height=Math.min(t.scrollHeight,140)+"px"}});
document.addEventListener("keydown",e=>{if(e.target&&e.target.id==="aiIn"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}});
window.madaAiSend=send;window.madaAiCtl={busy:()=>A.busy,abort:()=>{if(A.ctrl)A.ctrl.abort()},input:()=>document.getElementById("aiIn")};
})();
