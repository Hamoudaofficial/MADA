window.madaSubs=(()=>{
const st={tab:"creators",plans:[],packs:[],gifts:[],creators:[],mine:[],ai:null,defs:[],myLv:new Set(),pick:null,busy:0,fn:null,tried:0,loading:0,err:0,loaded:0,notice:null,src:{},has:{}};
const SRC=["plans","packs","gifts","defs","tiers","creators","mine","ai"];SRC.forEach(k=>st.src[k]={s:"idle"});
const setSrc=(k,v)=>{st.src[k]={s:v};st.err=SRC.some(x=>st.src[x].s==="error")?1:0};
const srcBox=(k,ar,en)=>{const x=st.src[k].s;if(x==="loading"&&!st.has[k])return`<div class="empty sb-state" role="status"><div class="sk" aria-hidden="true"></div><p>${L("جارٍ تحميل "+ar+"…","Loading "+en+"…")}</p></div>`;if(x==="error")return`<div class="empty sb-state sb-state-err" role="alert"><p><b>${L("تعذر تحميل "+ar,"Could not load "+en)}</b></p><p>${st.has[k]?L("نعرض آخر بيانات وصلتنا، وقد لا تكون محدثة.","Showing the last data received; it may be stale."):L("لم تصل بيانات هذا القسم، وبقية الأقسام لم تتأثر.","This section did not load; other sections are unaffected.")}</p><button class="btn sb-ok" data-sb="retry">${L("إعادة المحاولة","Retry")}</button></div>`;return""};
const E={cancel_locked:["لا يمكن إلغاء الاشتراك، وينتهي تلقائيًا بعد مدته","Subscriptions can't be cancelled; they end automatically after their term"],plan_active:["هذه الخطة فعّالة حتى نهاية مدتها","This plan is still active"],plan_cooldown:["لا يمكن تبديل الخطة الآن. انتظر انتهاء فترة الانتظار","Plan change is on cooldown"],insufficient_balance:["رصيدك غير كافٍ في المحفظة","Not enough wallet balance"],insufficient_ai_credits:["رصيد الذكاء الاصطناعي غير كافٍ","Not enough AI credit"],fair_use_exceeded:["بلغت حد الاستخدام العادل اليوم","Daily fair-use limit reached"],already_subscribed:["أنت مشترك بالفعل","Already subscribed"],rate_limited:["محاولات كثيرة، حاول لاحقًا","Too many attempts, try later"],wallet_frozen:["المحفظة مجمّدة","Wallet is frozen"],blocked:["غير متاح","Not available"],price_out_of_range:["السعر خارج الحدود المسموحة","Price is outside the allowed range"],tier_not_found:["لا يوجد اشتراك متاح لهذا المبدع","No tier available for this creator"],user_not_found:["المستخدم غير موجود","User not found"],self_subscribe:["لا يمكنك الاشتراك في نفسك","You can’t subscribe to yourself"],self_gift:["لا إهداء للنفس","You can’t gift yourself"],use_cancel:["للإلغاء استخدم اشتراكاتي","To cancel use My subscriptions"],confirm_required:["يلزم تأكيد الاشتراك أولًا","Confirm the subscription first"],renewal_locked:["لا يمكن إعادة تفعيل التجديد. اشترك من جديد بعد انتهاء المدة","Renewal can’t be re-enabled. Subscribe again after it ends"],resubscribe_cooldown:["لا يمكن إعادة هذا الاشتراك الآن. انتظر انتهاء المدة","You can’t re-subscribe yet"],downgrade_blocked_until_end:["لا يمكن النزول لمستوى أقل قبل انتهاء المدة","Downgrade is available after the current period ends"]};
const err=x=>{const c=String((x&&(x.message||x.code))||x),k=Object.keys(E).find(k=>c.includes(k));return k?L(E[k][0],E[k][1]):L("تعذّر التنفيذ","Action failed")};
const num=n=>Number(n||0).toLocaleString(S.lang==="ar"?"ar":"en");
const fd=d=>new Date(d).toLocaleDateString(S.lang==="ar"?"ar":"en",{day:"numeric",month:"short",year:"numeric"});
const rpc=async(n,a)=>{const r=await madaSb.rpc(n,a||{});if(r.error)throw r.error;return r.data};
const q=p=>p.then(r=>{if(r.error)throw r.error;return r.data});
const pts=L("نقطة MADA","MADA pts");const priceOk=v=>v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v));const warnSub=()=>`<p class="note sb-warn">${L("يُخصم كاملًا الآن من محفظة MADA ولا يُسترد · ينتهي تلقائيًا ولا يتجدد","Charged in full now from your MADA wallet, non-refundable · ends automatically, no renewal")}</p>`;
const FIC="rose:ورد|🌹;heart:قلب|❤;crown:تاج|👑;coin:عمل|🪙;spark:ماس|💎;infinity:غير محدود|بدون خصم;zap:وحد|رصيد|شحن;rocket:سرع|أولوية|صاروخ|🚀;brain:ذكاء|نموذج;film:فيديو|ريلز;msg:رسا|محادث;star:شارة|نخبة|تمي|نجم|⭐;gift:هدا|هدي;tag:خصم;help:دعم;shield:أمان|خصوص;users:متابع|مجتمع;chart:إحص|تحليل;eye:ظهور|انتشار|ترويج;bell:إشعار;palette:لون|مظهر|ثيم;camera:صور|كاميرا;note:محتوى|منشور".split(";").map(r=>r.split(":"));
const ftxt=f=>typeof f==="string"?f:(f&&(f.text||f.title_ar))||"";
const fic=(f,fb)=>{const raw=f&&f.icon,n={"⚡":"zap","♾":"infinity"}[raw]||raw;return n&&" zap infinity rose heart crown coin spark brain rocket film msg star gift tag help shield users chart ".includes(" "+n+" ")?n:(FIC.find(r=>r[1].split("|").some(k=>((raw||"")+" "+ftxt(f)).includes(k)))||[])[0]||fb};
const fli=(f,fb)=>`<li class="${f&&f.on===false?"off":""}"><span class="fi" aria-hidden="true">${ic(fic(f,fb))}</span><span class="ft">${esc(ftxt(f))}</span></li>`;
const gdisc=g=>{const t=fic({icon:g&&g.icon,text:(g&&(g.title_ar||g.title))||""},"gift");return `<span class="e gf-${t}" aria-hidden="true">${ic(t)}</span>`};
const ggrid=f=>`<div class="sb-g">${st.gifts.map(g=>`<button class="sb-card sb-gf" ${f(g)}>${gdisc(g)}<b>${esc(g.title_ar)}</b><span class="sb-s">${num(g.price)} ${pts}</span></button>`).join("")}</div>`;
const doneB=t=>`<button class="sb-cta done glass-press" disabled aria-disabled="true">${ic("check")}${t}</button>`;
const noPrice=()=>toast(L("السعر غير متاح","Price unavailable"));
function load(){if(st.loading)return st.loading;st.loading=load0().finally(()=>st.loading=0);return st.loading}
async function load0(){
 if(!madaCurrentUser)return;SRC.forEach(k=>setSrc(k,"loading"));if(S.view==="subs")render();
 const baseP=Promise.allSettled([q(madaSb.from("ai_plans").select("id,title_ar,price,unlimited,monthly_credits,refill_amount,refill_hours,features,sort").order("sort").limit(100)),q(madaSb.from("ai_topup_packs").select("id,credits,price,sort").order("sort").limit(100)),q(madaSb.from("gifts").select("id,icon,title_ar,price,sort").order("sort").limit(100)),q(madaSb.from("creator_tier_defs").select("level,title_ar,price,perks,active").order("level").limit(100)),q(madaSb.from("creator_tiers").select("creator_id,level").eq("active",true).limit(500))]);
 const mineP=Promise.allSettled([rpc("subs_my"),rpc("ai_my_state")]);
 const [br,mr]=await Promise.all([baseP,mineP]);
 const apply=(k,r,fn)=>{if(r.status==="fulfilled"){fn(r.value);st.has[k]=1;setSrc(k,"ready")}else setSrc(k,"error")};
 apply("plans",br[0],v=>st.plans=v||[]);apply("packs",br[1],v=>st.packs=v||[]);apply("gifts",br[2],v=>st.gifts=v||[]);apply("defs",br[3],v=>st.defs=v||[]);
 apply("mine",mr[0],v=>st.mine=normMine(v));apply("ai",mr[1],v=>st.ai=normAi(v));
 if(br[4].status==="fulfilled"){
  setSrc("tiers","ready");st.has.tiers=1;const me=madaCurrentUser.id,by={};st.myLv=new Set();
  (br[4].value||[]).forEach(r=>{if(r.creator_id===me)st.myLv.add(r.level);else(by[r.creator_id]=by[r.creator_id]||[]).push(r.level)});
  const ids=Object.keys(by).slice(0,40);
  if(!ids.length){st.creators=[];st.has.creators=1;setSrc("creators","ready")}
  else{try{const prof=await q(madaSb.from("profiles").select("id,username").in("id",ids)),un={};(prof||[]).forEach(x=>un[x.id]=x.username);st.creators=ids.filter(i=>un[i]).map(i=>({id:i,username:un[i],levels:by[i]}));st.has.creators=1;setSrc("creators","ready")}catch(e){setSrc("creators","error")}}
 }else{setSrc("tiers","error");setSrc("creators","error")}
 st.loaded=1;st.at=Date.now();
 if(S.view==="subs")render();else paint();
}
const normMine=v=>{const a=Array.isArray(v)?v:v?.items||v?.data||v?.subscriptions||[];return a.map(s=>({...s,kind:s.kind||s.type||(s.creator_id?"creator":s.plan_id?"ai":""),target:s.target||s.target_id||s.creator_id||s.plan_id,title:s.title||s.title_ar||s.plan_title||(s.creator_username?"@"+s.creator_username:"")||(s.username?"@"+s.username:""),price:s.price??s.amount??0,renews_at:s.renews_at||s.ends_at||s.expires_at||s.current_period_end,tier:s.tier??s.level??0}))};
const normAi=v=>Array.isArray(v)?v[0]||null:v?.state||v?.data||v||null;
const pc={};
async function pinfo(id){if(pc[id])return;pc[id]={levels:[],tier:0,loading:1};try{await pinfo0(id)}catch(e){delete pc[id]}}
async function pinfo0(id){
 const [d,t,m]=await Promise.allSettled([st.has.defs?Promise.resolve(st.defs):q(madaSb.from("creator_tier_defs").select("level,title_ar,price,perks,active").order("level").limit(100)),q(madaSb.from("creator_tiers").select("level").eq("creator_id",id).eq("active",true).limit(100)),rpc("subs_my")]);
 if(d.status!=="fulfilled"||t.status!=="fulfilled")throw new Error("creator_tiers_unavailable");
 st.defs=d.value||[];st.has.defs=1;setSrc("defs","ready");
 const mine=m.status==="fulfilled"?normMine(m.value):[],sub=mine.find(x=>x.kind==="creator"&&x.target===id);
 if(m.status==="fulfilled"){st.mine=mine;st.has.mine=1;setSrc("mine","ready")}else setSrc("mine","error");
 pc[id]={levels:(t.value||[]).map(x=>x.level),tier:sub?sub.tier:0,mineError:m.status!=="fulfilled"};
 if(S.view==="user"&&madaUserV&&madaUserV.p&&madaUserV.p.id===id)render();
}
function pbtn(id){if(!madaCurrentUser||id===madaCurrentUser.id)return"";const x=pc[id];if(!x){pinfo(id);return""}if(!x.levels.length)return"";return x.tier?`<button class="pf-btn pf-sub done glass-press" disabled aria-disabled="true">${ic("check")}${L("مشترك","Subscribed")}</button>`:`<button class="pf-btn pf-sub glass-press" data-sb="pf:${esc(id)}">${L("اشترك","Subscribe")}</button>`}
function pick(id){const x=pc[id];if(!x)return;const on=st.defs.filter(d=>d.active&&x.levels.includes(d.level));ov(`<h3>${L("اختر مستوى الاشتراك","Choose a tier")}</h3><div class="sb-list">${on.map(d=>`<button class="sb-it" data-sb="sc:${esc(id)}:${d.level}"><b>${ic("star")}${esc(d.title_ar)}</b><span>${num(d.price)} ${pts} / ${L("شهر","mo")}</span></button>`).join("")}</div>`)}
async function refresh(){setSrc("ai","loading");try{st.ai=normAi(await rpc("ai_my_state"));st.has.ai=1;setSrc("ai","ready")}catch(e){setSrc("ai","error")}paint();if(S.view==="subs")render()}
function mbtn(){
 const lbl=esc(L("رصيد الذكاء الاصطناعي","AI credit")),a=st.ai,q=window.__aiQ||null;
 const unit=L("وحدة ذكاء","AI units");
 const cost=q?(q.credits_deduction?L("الرسالة القادمة: ","Next message: ")+num(Math.max(1,Math.ceil(Number(q.msg_cost)||1)))+" "+unit:L("خصم الوحدات غير مفعّل بعد","Unit deduction not enabled yet")):L("حالة الخصم تُحمّل…","Loading deduction status…");
 if(!a)return`<button id="aiMeter" class="sb-meter" data-sb="balinfo" aria-label="${lbl}"><span class="sb-ic">${ic("spark")}</span><span class="sb-tx"><small>${L("رصيد الذكاء","AI balance")}</small><b><bdi class="sb-num">${st.src.ai.s==="error"?L("غير متاح","Unavailable"):"…"}</bdi><span class="sb-unit">${unit}</span></b><span class="sb-cost">${esc(cost)}</span></span></button>`;
 const un=a.unlimited,cr=Math.floor(a.credits||0),cap=Math.max(1,a.cap||1),pc=un?100:Math.max(0,Math.min(100,Math.round(a.credits*100/cap))),cl=un?"":cr<=0?"lo empty":pc<=15?"lo":pc<=40?"mid":"",C=2*Math.PI*16,off=C*(1-pc/100);
 const val=un?"∞":`<bdi class="sb-num">${num(cr)}</bdi><span class="sb-unit">${unit}</span>`;
 const state=un?L("غير محدود","Unlimited"):cr<=0?L("نفد الرصيد","Out of credit"):pc<=15?L("رصيد منخفض","Low balance"):L("رصيد الذكاء","AI balance");
 return`<button id="aiMeter" class="sb-meter ${cl}" data-sb="balinfo" aria-label="${lbl}: ${un?L("غير محدود","unlimited"):num(cr)+" "+unit}. ${esc(cost)} — ${L("اضغط للتفاصيل والشحن","tap for details and top-up")}"><span class="sb-ring" role="progressbar" aria-label="${lbl}" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" class="t"/><circle cx="20" cy="20" r="16" class="v" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/><path class="sp" d="M20 13l1.8 4.6 4.7 1.9-4.7 1.9L20 26l-1.8-4.6-4.7-1.9 4.7-1.9z"/></svg></span><span class="sb-tx"><small>${state}</small><b>${val}</b><span class="sb-cost">${esc(cost)}</span></span>${!un&&pc<=40?`<span class="sb-plus">${ic("plus")} ${L("اشحن","Top up")}</span>`:""}</button>`}
function balinfo(){
 const a=st.ai,q=window.__aiQ||null,ded=!!(q&&q.credits_deduction);
 const quota=q&&q.limit!=null?Math.max(0,(q.limit||0)-(q.used||0)):null;
 const rows=[
  [L("رصيد وحدات AI","AI unit balance"),a?(a.unlimited?L("غير محدود","Unlimited"):`<bdi>${num(Math.floor(a.credits||0))}</bdi> ${L("وحدة ذكاء","AI units")}`):L("جارٍ التحميل…","Loading…")],
  [L("الخطة الحالية","Current plan"),a?esc(a.plan_title||"—"):L("غير متاحة بعد","Not loaded yet")],
  [L("حصة رسائل اليوم","Daily messages"),q&&q.paid?L("مشترك · بلا حصة مجانية يومية","Subscribed · no free daily cap"):quota===null?L("غير متاحة — افتح MADA AI لتحميلها","Unavailable — open MADA AI to load it"):`<bdi>${num(quota)}</bdi> ${L("رسالة متبقية","messages left")}`],
  [L("تكلفة الرسالة القادمة","Next message cost"),q?(ded?`<bdi>${num(Math.max(1,Math.ceil(Number(q.msg_cost)||1)))}</bdi> ${L("وحدة ذكاء","AI units")}`:L("لا تُخصم وحدات حاليًا","No units deducted currently")):L("غير متاحة — افتح MADA AI لتحميلها","Unavailable — open MADA AI to load it")],
  [L("خصم الوحدات","Unit deduction"),ded?L("مفعّل: تُخصم وحدات خطتك مع كل رسالة ويتحدث الرصيد بعد الرد","On: plan units are deducted per message and the balance updates after the reply"):L("غير مفعّل؛ تُستهلك حصة اليوم فقط","Not enabled; only daily quota is used")]
 ];
 ov(`<h3>${L("رصيد الذكاء الاصطناعي","AI credit")}</h3><p class="sb-s">${L("وحدات الرصيد منفصلة عن حصة رسائل اليوم التي تتجدد يوميًا.","Unit balance is separate from the daily message quota.")}</p><div class="sb-rows">${rows.map(r=>`<div class="sb-row2"><span>${r[0]}</span><b>${r[1]}</b></div>`).join("")}</div><div class="sb-acts">${a&&!a.unlimited?`<button class="btn sb-ok" data-sb="topup">${L("اشحن الرصيد","Top up credit")}</button>`:""}<button class="btn sb-cancel" data-sb="plans">${L("خطط MADA AI","MADA AI plans")}</button></div>`)}
const meter=()=>{if(madaCurrentUser&&!st.ai&&st.src.ai.s==="idle")refresh();return madaCurrentUser?`<div class="sb-mw">${mbtn()}</div>`:""};
function paint(){const el=document.getElementById("aiMeter");if(!el)return;const prev=st.prevCr,next=st.ai&&!st.ai.unlimited?Math.floor(st.ai.credits||0):null;el.outerHTML=mbtn();st.prevCr=next;if(prev===null||prev===undefined||next===null||prev===next)return;const m=document.getElementById("aiMeter");if(!m)return;m.classList.add("bump");const n=m.querySelector(".sb-num");if(n&&!matchMedia("(prefers-reduced-motion: reduce)").matches){const t0=performance.now(),dur=450,step=t=>{const k=Math.min(1,(t-t0)/dur);n.textContent=num(Math.round(prev+(next-prev)*k));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}}
const close=()=>{const d=document.getElementById("sbOv");d&&d.remove()};
function ov(h){close();const d=document.createElement("div");d.id="sbOv";d.className="sb-ov";d.innerHTML=`<div class="sb-bd" data-sb="close"></div><div class="sb-sh" role="dialog" aria-modal="true" aria-label="${L("الاشتراكات","Subscriptions")}"><div class="sb-gr"></div><button type="button" class="sb-x" data-sb="close" aria-label="${L("إغلاق","Close")}">×</button>${h}</div>`;document.body.appendChild(d);const x=d.querySelector(".sb-x");x&&x.focus()}
addEventListener("keydown",e=>{if(e.key==="Escape")close()});
function goSubs(t){st.tab=t;const b=document.createElement("button");b.dataset.go="subs";b.hidden=true;document.body.appendChild(b);b.click();b.remove()}
function topup(again){
 if(!madaCurrentUser){toast(L("سجّل الدخول أولًا","Sign in first"));return}
 if(!st.packs.length){ov(`<h3>${L("اشحن رصيد الذكاء الاصطناعي","Top up AI credit")}</h3><div class="empty" role="${st.src.packs.s==="error"?"alert":"status"}"><p>${st.src.packs.s==="error"?L("تعذر تحميل باقات الشحن.","Could not load top-up packs."):st.has.packs?L("لا توجد باقات شحن متاحة حاليًا.","No top-up packs are available right now."):L("جارٍ تحميل الباقات…","Loading packs…")}</p>${st.src.packs.s==="error"||st.has.packs?`<button class="btn sb-ok" data-sb="retrytopup">${L("إعادة المحاولة","Retry")}</button>`:""}</div>`);if(!st.tried&&st.src.packs.s==="idle"){st.tried=1;load().then(()=>{st.tried=0;topup()})}return}
 if(!again||!st.pick)st.pick=st.packs[0].id;
 const p=st.packs.find(x=>x.id===st.pick)||st.packs[0];
 ov(`<h3>${L("اشحن رصيد الذكاء الاصطناعي","Top up AI credit")}</h3><p class="sb-s">${L("رصيد محفظة MADA الحالي: ","Current MADA wallet: ")}<b>${num(madaWalletBalance||0)} ${pts}</b></p><div class="sb-list" role="radiogroup" aria-label="${L("باقات الشحن","Top-up packs")}">${st.packs.map(x=>`<button class="sb-it${x.id===p.id?" on":""}" role="radio" aria-checked="${x.id===p.id}" data-sb="pick:${esc(x.id)}"><b>${ic("zap")}${num(x.credits)} ${L("وحدة","units")}</b><span>${num(x.price)} ${pts}</span></button>`).join("")}</div><button class="btn sb-ok" data-sb="buy">${L("تأكيد الشراء","Confirm")} · ${num(p.price)} ${pts}</button>`)}
const ambiguous=x=>/fetch|network|timeout|timed out|abort|connection|load failed/i.test(String((x&&(x.message||x.code))||x));
async function act(fn,ok){
 if(st.busy)return;st.busy=1;st.notice=null;const y0=document.querySelector("#sbOv .sb-ok"),t0=y0?y0.textContent:"";
 if(y0){y0.disabled=true;y0.setAttribute("aria-busy","true");y0.textContent=L("جارٍ المعالجة…","Processing…")}
 try{await fn()}catch(x){
  st.busy=0;
  if(ambiguous(x)){
   st.notice={kind:"unresolved",msg:L("النتيجة غير محسومة: انقطع الاتصال أثناء التنفيذ، وقد تكون العملية تمت. حدّثنا البيانات للتحقق؛ لا تعيد العملية قبل مراجعة المحفظة واشتراكاتي.","Outcome unresolved: the connection dropped during execution and it may have completed. We refreshed the data to check; do not repeat it before reviewing your wallet and subscriptions.")};
   ov(`<h3>${L("النتيجة غير محسومة","Outcome unresolved")}</h3><p class="sb-s" role="alert">${esc(st.notice.msg)}</p><div class="sb-actions"><button class="btn sb-cancel" data-sb="close">${L("إغلاق","Close")}</button><button class="btn sb-ok" data-sb="checkop">${L("التحقق الآن","Check now")}</button></div>`);
   Object.keys(pc).forEach(k=>delete pc[k]);load();typeof loadMadaWallet==="function"&&loadMadaWallet();return;
  }
  toast(err(x));if(y0&&y0.isConnected){y0.disabled=false;y0.removeAttribute("aria-busy");y0.textContent=t0}return;
 }
 close();st.notice={kind:"success",msg:ok};toast(ok);st.busy=0;Object.keys(pc).forEach(k=>delete pc[k]);await load();if(S.view==="user"||S.view==="subs")render();typeof loadMadaWallet==="function"&&loadMadaWallet()}
function confirmOp(o){
 st.fn=()=>act(o.fn,o.ok);
 const rows=(o.rows||[]).filter(Boolean).map(r=>`<div class="sb-crow"><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("");
 ov(`<div class="sb-confirm"><p class="sb-kicker">${L("MADA PREMIUM · تأكيد العملية","MADA PREMIUM · CONFIRM")}</p><h3>${esc(o.title)}</h3>${o.sub?`<p class="sb-s">${esc(o.sub)}</p>`:""}<dl class="sb-crows">${rows}</dl>${o.note?`<p class="note sb-warn">${esc(o.note)}</p>`:""}<div class="sb-actions"><button class="btn sb-cancel" data-sb="close">${L("إلغاء","Cancel")}</button><button class="btn sb-cta sb-ok" data-sb="yes">${esc(o.cta||L("تأكيد","Confirm"))}</button></div></div>`)}
const balRow=price=>[L("رصيد المحفظة","Wallet balance"),num(madaWalletBalance||0)+" "+pts+(priceOk(price)?" · "+L("بعد الخصم","after charge")+" "+num(Math.max(0,(madaWalletBalance||0)-Number(price)))+" "+pts:"")];
const buy=()=>{const p=st.packs.find(x=>x.id===st.pick);if(!p||!priceOk(p.price)){noPrice();return}
 confirmOp({title:L("تأكيد شحن رصيد AI","Confirm AI top-up"),
 rows:[[L("الباقة","Pack"),num(p.credits)+" "+L("وحدة","units")],[L("المبلغ","Amount"),num(p.price)+" "+pts],balRow(p.price),[L("التنفيذ","Timing"),L("فوري بعد التأكيد","Immediate after confirmation")],[L("التجديد","Renewal"),L("لا يوجد تجديد لهذه الباقة","No renewal for this pack")],[L("الاسترداد","Refund"),L("لا توجد سياسة استرداد معروضة لهذه العملية هنا","No refund policy is shown for this operation here")]],
 cta:L("ادفع "+num(p.price)+" نقطة MADA","Pay "+num(p.price)+" MADA pts"),fn:()=>rpc("ai_buy_pack",{p_pack:st.pick}),ok:L("تم شحن الرصيد","Credit added")})};
async function confirmSub(kind,target,lv,name,ok,call){
 if(st.busy)return;st.busy=1;
 let c;try{c=await rpc("subs_confirm_start",{p_kind:kind,p_target:String(target),p_level:lv||0})}catch(x){st.busy=0;toast(ambiguous(x)?L("تعذر بدء التأكيد بسبب الاتصال؛ لم نبدأ الخصم من الواجهة. حدّث وحاول مجددًا.","Confirmation could not start due to the connection; no charge was started from the UI. Refresh and try again."):err(x));return}
 st.busy=0;if(!c||!c.token||!priceOk(c.price)||!c.renews_at||isNaN(Date.parse(c.renews_at))){toast(L("تعذر بدء التأكيد، حاول مجددًا","Could not start confirmation, try again"));return}
 confirmOp({title:L("تأكيد الاشتراك","Confirm subscription"),sub:name,
 rows:[[L("المبلغ","Amount"),num(c.price)+" "+pts],balRow(c.price),[L("ينتهي في","Ends on"),fd(c.renews_at)],[L("التجديد","Renewal"),L("لا يتجدد تلقائيًا","No auto-renewal")],[L("الإلغاء والاسترداد","Cancellation & refund"),L("يُخصم كاملًا الآن، ولا يُسترد، ولا يمكن إلغاؤه قبل انتهائه","Charged in full now, non-refundable, and cannot be cancelled before it ends")]],
 cta:L("اشترك وادفع "+num(c.price)+" نقطة MADA","Subscribe · "+num(c.price)+" MADA pts"),fn:()=>call(c.token),ok})}
function askPlan(id){const p=st.plans.find(x=>x.id===id);if(!p){toast(L("تعذّر تحميل الخطة، حدّث الصفحة","Plan not loaded, refresh the page"));return}confirmSub("ai",id,0,L("خطة "+p.title_ar,"Plan "+p.title_ar),L("تم تفعيل الخطة","Plan activated"),t=>rpc("ai_subscribe_plan",{p_plan:id,p_token:t}))}
function askCreator(id,lv){const c=st.creators.find(x=>x.id===id)||(typeof madaUserV!=="undefined"&&madaUserV&&madaUserV.p&&madaUserV.p.id===id?{id,username:madaUserV.p.username}:null),d=st.defs.find(x=>x.level===lv);if(!c||!d)return;confirmSub("creator",id,lv,"@"+c.username+" ("+d.title_ar+")",L("تم الاشتراك","Subscribed"),t=>rpc("subs_subscribe_creator",{p_creator:id,p_level:lv,p_token:t}))}
function askGift(id){const g=st.gifts.find(x=>x.id===id);if(!g)return;
 ov(`<h3>${gdisc(g)}${esc(g.title_ar)} · ${num(g.price)} ${pts}</h3><input id="sbTo" autocomplete="off" autocapitalize="none" maxlength="40" placeholder="@${L("اسم المستخدم","username")}" dir="ltr"><button class="btn sb-ok" data-sb="sendgift:${esc(id)}">${L("مراجعة الإرسال","Review gift")}</button>`)}
async function sendGift(id){
 const g=st.gifts.find(x=>x.id===id),u=((document.getElementById("sbTo")||{}).value||"").trim().replace(/^@/,"");
 if(!g||!priceOk(g.price)){noPrice();return}
 if(!/^[^\s%\\]{2,40}$/.test(u)){toast(L("أدخل اسم مستخدم صحيحًا","Enter a valid username"));return}
 confirmOp({title:L("تأكيد إرسال الهدية","Confirm gift"),sub:g.title_ar,
 rows:[[L("المستلم","Recipient"),"@"+u],[L("المبلغ","Amount"),num(g.price)+" "+pts],balRow(g.price),[L("التنفيذ","Timing"),L("فوري بعد التأكيد","Immediate after confirmation")],[L("التجديد","Renewal"),L("لا ينطبق","Not applicable")],[L("الاسترداد","Refund"),L("لا توجد سياسة استرداد معروضة لهذه العملية هنا","No refund policy is shown for this operation here")]],
 cta:L("أرسل وادفع "+num(g.price)+" نقطة MADA","Send · "+num(g.price)+" MADA pts"),
 fn:async()=>{const r=await madaSb.from("profiles").select("id").ilike("username",u.replace(/_/g,"\\_")).limit(1);if(r.error)throw r.error;const t=r.data&&r.data[0];if(!t)throw{message:"user_not_found"};await rpc("gift_send",{p_receiver:t.id,p_gift:id})},
 ok:L("وصلت الهدية","Gift sent")})}
function toggleLv(l){if(st.myLv.has(l))return;const s=new Set(st.myLv);s.add(l);const d=st.defs.find(x=>x.level===l),nm=d?d.title_ar:"";
 confirmOp({title:L("تفعيل مستوى الاشتراك","Activate subscription tier"),sub:nm,
 rows:[[L("سعر المستوى للمتابعين","Follower price"),d?num(d.price)+" "+pts+" / "+L("شهر","mo"):L("غير متاح","Unavailable")],[L("الظهور","Visibility"),L("سيظهر لمتابعيك ليشتركوا فيه","Visible to followers so they can subscribe")],[L("الإيقاف","Turning off"),L("لا يمكن إيقافه بعد التفعيل","It cannot be turned off once activated")]],
 cta:L("نعم، فعّل المستوى","Yes, activate"),fn:()=>rpc("creator_set_levels",{p_levels:[...s]}),ok:L("تم تفعيل المستوى","Tier activated")})}
function body(){
 const n=st.notice?`<div class="empty sb-state ${st.notice.kind==="success"?"sb-state-ok":"sb-state-err"}" role="${st.notice.kind==="success"?"status":"alert"}"><p><b>${st.notice.kind==="success"?L("تم بنجاح","Success"):L("النتيجة غير محسومة","Outcome unresolved")}</b></p><p>${esc(st.notice.msg)}</p><button class="btn" data-sb="dismissnotice">${L("حسنًا","OK")}</button></div>`:"";
 return n+body0()}
function body0(){
 const t=st.tab;
 if(t==="creators"){
  const on=st.defs.filter(d=>d.active),subd={};st.mine.filter(s=>s.kind==="creator").forEach(s=>subd[s.target]=s.tier);
  const tc=(d,act,cur)=>`<div class="sb-pl l${d.level}${cur?" on":""}"><div class="sb-pn"><b>${esc(d.title_ar)}</b>${cur?`<span class="sb-tag">${L("اشتراكك","Subscribed")}</span>`:""}</div><div class="sb-pr"><strong>${num(d.price)}</strong><span>${pts} / ${L("شهر","month")}</span></div><ul class="sb-ft">${(Array.isArray(d.perks)?d.perks:[]).map(f=>fli(f,"check")).join("")}</ul>${act&&act.btn?act.btn:""}</div>`;
  const hero=`<div class="sb-hero"><div class="sb-row"><div><small>${L("حسابي كمبدع","YOUR CREATOR ACCOUNT")}</small><h3>${L("مستويات اشتراك حسابي","My subscription tiers")}</h3></div><span class="sb-bdg">${st.myLv.size} / ${on.length}</span></div><p class="sb-s">${L("اختر المستويات التي تعرضها لمتابعيك","Choose the tiers you offer to followers")}</p></div>`;
  const mine=on.length?on.map(d=>{const o=st.myLv.has(d.level);return tc(d,{btn:o?doneB(L("مفعّل","Active")):`<button class="sb-cta glass-press" data-sb="lv:${d.level}">${L("تفعيل هذا المستوى","Offer this tier")}</button>`},o)}).join(""):(st.has.defs?`<div class="empty sb-state"><p>${L("لا توجد مستويات اشتراك مفعّلة حاليًا.","No subscription tiers are active right now.")}</p></div>`:"");
  const others=srcBox("creators","المبدعين","creators")+(st.creators.length?st.creators.map(c=>`<div class="sb-cr"><span class="sb-av">${esc(([...c.username][0]||"?").toUpperCase())}</span><div><b><bdi class="un" dir="ltr">@${esc(c.username)}</bdi></b><small>${L("اشترك في أحد المستويات","Choose a tier to subscribe")}</small></div></div>`+on.filter(d=>c.levels.includes(d.level)).map(d=>{const cur=subd[c.id]===d.level;return tc(d,{btn:cur?doneB(L("مشترك","Subscribed")):`<button class="sb-cta glass-press" data-sb="sc:${esc(c.id)}:${d.level}">${subd[c.id]?L("تغيير إلى هذا المستوى","Switch to this tier"):L("اشترك الآن","Subscribe")}</button>`},cur)}).join("")).join(""):(st.has.creators?`<div class="empty sb-state"><p>${L("لا يوجد مبدعون بخطط اشتراك بعد.","No creators with tiers yet.")}</p></div>`:""));
  return `<div class="sb-hero"><small>${L("استراتيجية التميز","DISTINCTION")}</small><p class="sb-s">${L("رموز نخبة · وحدات AI · مستويات مبدعين · هدايا باسم الداعم. تأكيد خادم وانتهاء تلقائي.","Elite symbols · AI credit · creator tiers · supporter gifts.")}</p></div>`+hero+srcBox("defs","مستويات الاشتراك","subscription tiers")+srcBox("tiers","حالة مستوياتي","my tier state")+srcBox("mine","اشتراكاتي","my subscriptions")+`<div class="sb-sec">${L("مستوياتي","MY TIERS")}</div>`+mine+`<div class="sb-sec">${L("اشترك في مبدع","SUBSCRIBE TO A CREATOR")}</div>`+others}
 if(t==="gifts")return srcBox("gifts","الهدايا","gifts")+`<p class="sb-s sb-context">${L("اختر هدية وأرسلها لأي مستخدم؛ يُخصم سعرها من محفظة MADA عند الإرسال بعد التأكيد.","Pick a gift for any user; its price is deducted from your MADA wallet after confirmation.")}</p>`+(st.gifts.length?ggrid(g=>`data-sb="gift:${esc(g.id)}"`):(st.has.gifts?`<div class="empty sb-state"><p>${L("لا توجد هدايا متاحة حاليًا.","No gifts available right now.")}</p></div>`:""));
 if(t==="mine"){
  const list=[...st.mine],a2=st.ai,pl=a2&&st.plans.find(x=>String(x.id)===String(a2.plan_id)||x.title_ar===a2.plan_title),end=a2&&(a2.renews_at||a2.ends_at||a2.expires_at),paid=a2&&(a2.unlimited||Date.parse(end)>Date.now()||Number(pl?.price)>0||Number(a2.credits)>Number(a2.cap||0));
  if(paid&&!list.some(s=>s.kind==="ai"))list.unshift({kind:"ai",title:pl?.title_ar||a2.plan_title||L("خطة MADA AI","MADA AI plan"),price:pl?.price||a2.price||0,renews_at:end,note:a2.unlimited?L("غير محدود · فعّال","Unlimited · active"):L("رصيدك ","Balance ")+num(Math.floor(a2.credits||0))+" "+L("وحدة ذكاء","AI units")});
  Object.entries(pc).forEach(([id,x])=>{if(x.tier&&!list.some(s=>s.kind==="creator"&&String(s.target)===id)){const c=st.creators.find(y=>y.id===id),d=st.defs.find(y=>y.level===x.tier);list.push({kind:"creator",target:id,title:(c?"@"+c.username:L("اشتراك مبدع","Creator subscription"))+(d?" · "+d.title_ar:""),price:d?.price||0})}});
  st.myLv.forEach(l=>{const d=st.defs.find(y=>y.level===l);list.push({title:L("مستوى مبدع مفعّل: ","Creator tier on: ")+(d?.title_ar||l),price:d?.price||0,note:L("للمتابعين بهذا السعر","For followers")})});
  const wait=!list.length&&["mine","ai","plans","tiers"].some(k=>st.src[k].s==="loading"||!st.has[k]&&st.src[k].s!=="error");
  return srcBox("mine","اشتراكاتي","my subscriptions")+srcBox("ai","خطة الذكاء","AI plan")+(list.length?list.map(s=>`<div class="sb-card"><div class="sb-row"><b>${esc(s.title||L("اشتراك","Subscription"))}</b>${Number(s.price)>0?`<span>${num(s.price)} ${pts}/${L("شهر","mo")}</span>`:""}</div><p class="sb-s">${s.renews_at?L("ينتهي في ","Ends ")+fd(s.renews_at)+" · "+Math.max(0,Math.ceil((Date.parse(s.renews_at)-Date.now())/864e5))+" "+L("يوم متبقٍ · لا تجديد تلقائي","days left · no auto-renew"):""}${s.note?(s.renews_at?" · ":"")+esc(s.note):s.renews_at?"":L("فعّال","Active")}</p></div>`).join(""):wait?`<div class="empty sb-state" role="status"><div class="sk" aria-hidden="true"></div><p>${L("جارٍ التحميل…","Loading…")}</p></div>`:st.has.mine&&st.has.ai?`<div class="empty sb-state"><p><b>${L("لا توجد اشتراكات بعد","No subscriptions yet")}</b></p><p>${L("تصفح المبدعين أو خطط MADA AI للبدء.","Browse creators or MADA AI plans to get started.")}</p><div class="sb-actions"><button class="btn" data-sb="tab:creators">${L("تصفح المبدعين","Browse creators")}</button><button class="btn sb-ok" data-sb="tab:ai">${L("خطط MADA AI","MADA AI plans")}</button></div></div>`:"");}
 const a=st.ai;
 const pc=a&&!a.unlimited?Math.max(0,Math.min(100,Math.round(a.credits*100/Math.max(1,a.cap||1)))):100;
 const hero=a?`<div class="sb-hero"><div class="sb-row"><div><small>${L("خطتك الحالية","YOUR CURRENT PLAN")}</small><h3>${esc(a.plan_title)}</h3></div><span class="sb-bdg">${a.unlimited?"∞":num(Math.floor(a.credits))+" "+L("وحدة ذكاء","AI units")}</span></div>${a.unlimited?`<p class="sb-s">${L("استخدام غير محدود ضمن الاستخدام العادل","Unlimited use within fair use")}</p>`:`<div class="sb-bar" role="progressbar" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pc}%"></i></div><p class="sb-s">${L("المتبقي من رصيد خطة الذكاء الاصطناعي","AI plan credit remaining")}</p><p class="sb-s">${L("بلا حصة يومية؛ الحد الوحدات.","No daily cap; units limit.")}</p>`}${a.renews_at?`<p class="sb-s">${L("ينتهي في: ","Ends: ")+fd(a.renews_at)}</p>`:""}${a.unlimited?"":`<p class="sb-s">${L("قد يختلف رصيدك عن المنحة الشهرية بالاستخدام والشحن.","Balance may differ from the monthly grant.")}</p><button class="btn sb-ok" data-sb="topup">${L("اشحن الآن","Top up")}</button>`}</div>`:"";
 return (a?hero:srcBox("ai","حالة خطة الذكاء الاصطناعي","AI plan state"))+srcBox("plans","خطط الذكاء الاصطناعي","AI plans")+`<div class="sb-sec">${L("اختر خطتك","CHOOSE YOUR PLAN")}</div>`+(st.has.plans&&!st.plans.length?`<div class="empty sb-state"><p>${L("لا توجد خطط ذكاء اصطناعي متاحة حاليًا.","No AI plans are available right now.")}</p></div>`:"")+
 st.plans.map((p,i)=>{const cur=a&&a.plan_id===p.id,t=Math.min(i,3),feats=[p.unlimited?L("بدون خصم رصيد (استخدام عادل)","No credit deduction (fair use)"):num(p.monthly_credits)+" "+L("وحدة شهريًا","units / month")+(Number(p.refill_amount)>0&&Number(p.refill_hours)>0?" · "+L("شحن +","refill +")+num(p.refill_amount)+L(" كل "," every ")+num(p.refill_hours)+L(" ساعة","h"):"")].concat(Array.isArray(p.features)?p.features:[]);const mi=cur?st.mine.find(s=>s.kind==="ai"):null;
 return`<div class="sb-pl p${t}${cur?" on":""}"><div class="sb-pn"><b>${esc(p.title_ar)}</b>${cur?`<span class="sb-tag">${L("خطتك الحالية","Current")}</span>`:p.unlimited?`<span class="sb-tag">${L("غير محدود","Unlimited")}</span>`:""}</div><div class="sb-pr"><strong>${!priceOk(p.price)?L("غير متاح","Unavailable"):Number(p.price)>0?num(p.price):L("مجانية","Free")}</strong>${priceOk(p.price)&&Number(p.price)>0?`<span>${pts} / ${L("شهر","month")}</span>`:""}</div><ul class="sb-ft">${feats.map(f=>fli(f,"spark")).join("")}</ul>${cur?doneB(L("مشترك","Subscribed"))+(mi?`<p class="sb-s">${L("تنتهي في ","Ends on ")+fd(mi.renews_at)}</p>`:""):priceOk(p.price)&&Number(p.price)>0?`<button class="sb-cta glass-press" data-sb="plan:${esc(p.id)}">${L("اشترك","Subscribe")}</button>${warnSub()}`:!priceOk(p.price)?`<button class="sb-cta" disabled aria-disabled="true">${L("السعر غير متاح","Price unavailable")}</button>`:""}</div>`}).join("")}
function view(){
 if(madaCurrentUser&&(SRC.every(k=>st.src[k].s==="idle")||(st.loaded&&Date.now()-(st.at||0)>30000)))load();
 const H=typeof hd==="function"?hd("subs"):"";
 if(!madaCurrentUser)return H+`<p class="sb-s" style="padding:16px">${L("سجّل الدخول لإدارة اشتراكاتك.","Sign in to manage subscriptions.")}</p>`;
 return H+`<div class="sb-tabs" role="tablist">${[["creators","المبدعون","Creators"],["gifts","الهدايا","Gifts"],["mine","اشتراكاتي","My subscriptions"],["ai","MADA AI","MADA AI"]].map(t=>`<button role="tab" aria-selected="${st.tab===t[0]}" data-sb="tab:${t[0]}">${L(t[1],t[2])}</button>`).join("")}</div><div class="sb-body">${body()}</div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-sb]");if(!b)return;const [k,v,w]=b.dataset.sb.split(":");
 if(k==="close")close();else if(k==="checkop"){close();load();typeof loadMadaWallet==="function"&&loadMadaWallet()}else if(k==="dismissnotice"){st.notice=null;render()}else if(k==="retry"){load()}else if(k==="retrytopup"){st.tried=0;load().then(()=>topup())}else if(k==="balinfo")balinfo();else if(k==="topup")topup();else if(k==="plans")goSubs("ai");else if(k==="tab"){st.tab=v;render()}else if(k==="pick"){st.pick=v;topup(1)}else if(k==="buy")buy();else if(k==="plan")askPlan(v);else if(k==="pf")pick(v);else if(k==="sc")askCreator(v,Number(w));else if(k==="lv")toggleLv(Number(v));else if(k==="gift")askGift(v);else if(k==="sendgift")sendGift(v);else if(k==="yes"){const f=st.fn;st.fn=null;f&&f()}});

const gmiss=e=>/PGRST202|42883|does not exist|schema cache/i.test(String((e&&(e.code+" "+e.message))||e));
async function giftTo(to,post){
 if(!madaCurrentUser)return toast(L("سجّل الدخول أولًا","Sign in"));
 if(to===madaCurrentUser.id)return toast(L("لا إهداء للنفس","No self-gift"));
 if(!st.has.gifts)await load();
 if(!st.gifts.length)return toast(L("لا هدايا متاحة حاليًا","No gifts"));
 ov(`<h3>${ic("gift")} ${post?L("إهداء المنشور","Gift"):L("إهداء الحساب","Gift")}</h3><p class="sb-s">${L("تظهر مع اسمك كداعم. يُخصم السعر بعد التأكيد ولا يُسترد.","With your name. No refund.")}</p>${ggrid(g=>`data-gto="${esc(to)}" data-gpost="${esc(post||"")}" data-gid="${esc(g.id)}"`)}`)}
function giftPick(to,post,id){const g=st.gifts.find(x=>String(x.id)===String(id));if(!g||!priceOk(g.price))return;
 confirmOp({title:L("تأكيد الإهداء","Confirm"),sub:g.title_ar,
 rows:[[L("المبلغ","Amount"),num(g.price)+" "+pts],balRow(g.price),[L("الظهور","Shows"),post?L("على المنشور باسمك كداعم","On post"):L("على الملف باسمك كداعم","On profile")],[L("الاسترداد","Refund"),L("لا يُسترد بعد الإرسال","No refund")]],
 cta:L("أرسل وادفع ","Send · ")+num(g.price)+" "+pts,
 fn:async()=>{if(post){try{await rpc("gift_send_post",{p_post:post,p_gift:id})}catch(e){if(!gmiss(e))throw e;await rpc("gift_send",{p_receiver:to,p_gift:id})}}
  else await rpc("gift_send",{p_receiver:to,p_gift:id});
  document.dispatchEvent(new Event("mada:gift"))},
 ok:L("وصلت الهدية، شكرًا لدعمك","Gift sent")})}
async function giftSell(id,btn){if(st.busy)return;st.busy=1;if(btn)btn.disabled=true;
 try{const r=await rpc("gift_sell",{p_gift_id:id});toast(L("بيعت وأُضيفت قيمتها لمحفظتك","Sold")+(r&&r.amount?" · +"+num(r.amount):""));
  document.dispatchEvent(new Event("mada:gift"));typeof loadMadaWallet==="function"&&loadMadaWallet()}
 catch(e){if(btn)btn.disabled=false;toast(gmiss(e)?L("البيع غير مفعّل على الخادم بعد","Selling off"):err(e))}
 st.busy=0}
async function giftShelf(kind,key,own){let r=null;
 try{r=kind==="p"?await rpc("gifts_for_post",{p_post:key}):await rpc("gifts_received",{p_user:key})}catch(e){return""}
 if(!r||!r.length)return"";
 return`<div class="gf-shelf">${r.slice(0,12).map(x=>`<span class="gf-it">${gdisc(x)}<b>${esc(x.title_ar||x.title||L("هدية","Gift"))}</b><small>${x.sender_username?`<bdi dir="ltr">@${esc(x.sender_username)}</bdi>`:esc(x.sender_name||"")}</small>${own&&x.id&&x.sellable!==false?`<button class="gf-sell" data-gsell="${esc(x.id)}">${L("بيع","Sell")}</button>`:""}</span>`).join("")}</div>`}
document.addEventListener("click",e=>{
 const p=e.target.closest("[data-gid]");if(p){giftPick(p.dataset.gto,p.dataset.gpost||null,p.dataset.gid);return}
 const s2=e.target.closest("[data-gsell]");if(s2)giftSell(s2.dataset.gsell,s2)});
return{view,meter,load,refresh,topup,paint,pbtn,giftTo,giftShelf}})();
