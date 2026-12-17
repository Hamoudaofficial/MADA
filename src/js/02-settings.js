
(()=>{
const str=v=>typeof v==="function"?v():L(v[0],v[1]),mq=matchMedia("(prefers-color-scheme: dark)"),R=document.documentElement;
let pg=null,ini="";
const settingsConfig={
sections:[{id:"account",ic:"user",t:["الحساب","Account"],rows:[
{type:"sheet",set:"acct",ic:"user",tone:"blue",t:()=>t().s[0][1],d:()=>t().s[0][2]},
{type:"action",set:"out",ic:"lock",tone:"red",t:["تسجيل الخروج","Sign out"],auth:1}]},
{id:"appearance",ic:"palette",t:["المظهر","Appearance"],rows:[
{type:"seg",key:"theme",ic:"palette",tone:"purple",t:()=>t().theme,opts:[["light","فاتح","Light"],["dark","داكن","Dark"],["auto","تلقائي","Auto"]]},
{type:"switch",key:"glass",ic:"eye",tone:"teal",t:["الزجاج السائل","Liquid Glass"]},
{type:"page",page:"display",ic:"sliders",tone:"indigo",t:["حجم النص واللغة والصوت","Text size, language and sound"]}]},
{id:"mada-ai",ic:"spark",t:["الذكاء الاصطناعي","Artificial intelligence"],rows:[
{type:"link",go:"ai",ic:"star",tone:"purple",auth:1,t:["مساعد MADA AI","MADA AI assistant"]},
{type:"switch",key:"aifab",ic:"spark",tone:"purple",t:["إظهار زر MADA AI","Show MADA AI button"],d:["كبسولة MADA AI في الشريط العلوي على الهاتف والشريط الجانبي على سطح المكتب. يُحفظ على هذا الجهاز ويُطبق فورًا.","The MADA AI capsule in the top header on mobile and the sidebar on desktop. Saved on this device and applied instantly."]},
{type:"switch",key:"aimute",ic:"vol-off",tone:"orange",auth:1,t:["كتم أصوات MADA AI","Mute MADA AI sounds"],d:["يكتم أصوات الإرسال والاستلام والخطأ في الدردشة.","Mutes send, receive and error sounds in the chat."]},
{type:"page",page:"aiset",ic:"shield",tone:"green",auth:1,t:["الذاكرة والحصة","Memory and quota"]}]},
{id:"notifications",ic:"bell",t:["الإشعارات","Notifications"],rows:[
{type:"sheet",set:"ntf",ic:"bell",tone:"red",t:()=>t().s[2][1],d:()=>t().s[2][2]},
{type:"switch",key:"push",ic:"bell",tone:"red",auth:1,t:["إشعارات الجوال","Mobile notifications"],d:()=>window.madaPushHint?madaPushHint():"",dis:()=>window.madaPushDis?madaPushDis():false},
{type:"switch",key:"pmsg",show:()=>!!(window.madaPush&&madaPush.on),ic:"msg",tone:"blue",auth:1,t:["إشعارات الرسائل","Message notifications"]},
{type:"switch",key:"preact",show:()=>!!(window.madaPush&&madaPush.on),ic:"heart",tone:"red",auth:1,t:["إشعارات التفاعلات","Reaction notifications"]},
{type:"switch",key:"pfol",show:()=>!!(window.madaPush&&madaPush.on),ic:"users",tone:"green",auth:1,t:["إشعارات المتابعات","Follow notifications"]}]},
{id:"privacy",ic:"shield",t:["الخصوصية والأمان","Privacy and security"],rows:[
{type:"sheet",set:"sec",ic:"shield",tone:"green",t:()=>t().s[1][1],d:()=>t().s[1][2]},
{type:"sheet",set:"cnt",ic:"sliders",tone:"orange",t:()=>t().s[3][1],d:()=>t().s[3][2]},{type:"page",page:"interact",ic:"lock",tone:"purple",t:["الخصوصية والتفاعل","Privacy and interactions"]}]},
{id:"wallet",ic:"wallet",t:["المحفظة والنقاط","Wallet and points"],rows:[
{type:"link",go:"wallet",ic:"wallet",tone:"teal",auth:1,t:["المحفظة","Wallet"]},
{type:"link",go:"subs",ic:"star",tone:"orange",auth:1,t:["الاشتراكات والنقاط","Subscriptions and points"]}]},
{id:"about",ic:"help",t:["المساعدة وحول المنصة","Help and about"],rows:[
{type:"link",go:"help",ic:"help",tone:"blue",t:["مركز المساعدة","Help center"]},
{type:"link",go:"verify",ic:"star",tone:"orange",t:["التوثيق والشارات","Verification and badges"]},
{type:"page",page:"about",ic:"note",tone:"gray",t:["عن MADA","About MADA"]}]}],
pages:{
aiset:{t:["الذاكرة والحصة","Memory and quota"],sections:[{id:"aiset",rows:[
{type:"switch",key:"aimem",ic:"star",tone:"purple",auth:1,t:["ذاكرة MADA AI","MADA AI memory"],d:["يتذكّر ما تطلب منه تذكّره فقط (مثال: «تذكّر أني أفضّل الإيجاز»).","Remembers only what you ask it to (e.g. “Remember I prefer short answers”)."]},
{type:"info",ic:"sliders",tone:"blue",t:["الحصة اليومية","Daily quota"],d:()=>window.__aiQ?L("استخدمت "+window.__aiQ.used+" من "+window.__aiQ.limit+" رسالة اليوم","Used "+window.__aiQ.used+" of "+window.__aiQ.limit+" messages today"):L("افتح MADA AI لتحميلها من الخادم.","Open MADA AI to load it from the server.")},
{type:"action",set:"aiclr",ic:"lock",tone:"red",auth:1,t:["مسح الذاكرة","Clear memory"]}]}]},
display:{t:["حجم النص واللغة والصوت","Text size, language and sound"],sections:[{id:"disp",rows:[
{type:"seg",key:"fs",ic:"eye",tone:"blue",t:()=>t().fsz,opts:[["14","صغير","Small"],["16","متوسط","Medium"],["19","كبير","Large"]]},
{type:"seg",key:"lang",ic:"globe",tone:"green",t:()=>t().lang,opts:[["ar","العربية","العربية"],["en","English","English"]]},
{type:"switch",key:"snd",ic:"vol-on",tone:"red",t:["التأثيرات الصوتية","Sound effects"]},
{type:"switch",key:"vsound",ic:"film",tone:"orange",t:["تشغيل صوت الفيديو تلقائيًا","Autoplay video with sound"],d:["قد يمنع المتصفح الصوت التلقائي حتى تتفاعل مع الصفحة.","Your browser may block autoplay sound until you interact with the page."]}]}]},
interact:{t:["الخصوصية والتفاعل","Privacy and interactions"],sections:[{id:"itr",rows:[
{type:"switch",key:"pvrp",ic:"repost",tone:"green",t:["السماح بإعادة النشر","Allow reposts"],d:["عند الإيقاف لا يستطيع أحد إعادة نشر فيديوهاتك.","When off, nobody can repost your videos."]},
{type:"switch",key:"pvlk",ic:"heart",tone:"red",t:["السماح بالإعجابات","Allow likes"],d:["عند الإيقاف لا يمكن الإعجاب بمنشوراتك الجديدة.","When off, nobody can like your posts."]},
{type:"switch",key:"pvcm",ic:"comment",tone:"blue",t:["السماح بالتعليقات","Allow comments"],d:["عند الإيقاف لا يمكن التعليق على منشوراتك.","When off, nobody can comment on your posts."]},
{type:"switch",key:"pvsv",ic:"save",tone:"orange",t:["السماح بالحفظ","Allow saving"],d:["عند الإيقاف لا يمكن حفظ منشوراتك.","When off, nobody can save your posts."]},
{type:"switch",key:"pvhl",ic:"heart",tone:"red",auth:1,t:["إخفاء إعجاباتي عن الآخرين","Hide my likes from others"],d:["يختفي تبويب الإعجاب من ملفك عند الآخرين، وتبقى تراه أنت.","Others won’t see the Likes tab on your profile; you still will."]},
{type:"switch",key:"pvhf",ic:"users",tone:"green",auth:1,t:["إخفاء قوائم المتابِعين والمتابَعين","Hide follower/following lists"],d:["لا يستطيع الآخرون فتح قائمتي متابِعيك ومن تتابعهم.","Others can’t open your follower and following lists."]},
{type:"switch",key:"pvct",ic:"eye",tone:"blue",auth:1,t:["إخفاء أعداد الإعجاب والمشاهدات عني","Hide like and view counts from me"],d:["تختفي الأعداد من المنشورات والفيديوهات القصيرة عندك فقط.","Counts disappear from posts and reels for you only."]}]}]},
about:{t:["عن MADA","About MADA"],sections:[{id:"abt",rows:[
{type:"info",ic:"star",tone:"orange",t:()=>t().pio,d:()=>t().pioInfo},
{type:"info",ic:"note",tone:"gray",t:["نسخة تجريبية","Demo"],d:()=>t().demo}]}]}}};
const aiTok=async()=>{try{const r=await madaSb.auth.getSession();return(r.data&&r.data.session&&r.data.session.access_token)||""}catch(e){return""}};
const H={
aimem:{get:()=>{if(window.__aiMem===undefined&&madaCurrentUser){window.__aiMem=true;aiTok().then(t=>t&&fetch("/api/ai/settings",{headers:{Authorization:"Bearer "+t}}).then(r=>r.json()).then(j=>{if(typeof j.memory_enabled==="boolean"){window.__aiMem=j.memory_enabled;sync()}}).catch(()=>{}))}return window.__aiMem!==false},apply:v=>{window.__aiMem=!!v},save:async v=>{const t=await aiTok();if(!t)return false;try{const r=await fetch("/api/ai/settings",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({memory_enabled:!!v})});return r.ok}catch(e){return false}}},
aifab:{get:()=>{try{return localStorage.getItem("madaAiFab")!=="0"}catch(e){return true}},apply:v=>{try{v?localStorage.removeItem("madaAiFab"):localStorage.setItem("madaAiFab","0")}catch(e){}if(window.madaAiFabSync)madaAiFabSync()},save:()=>true},
aimute:{get:()=>!!madaPrefs.aimute,apply:v=>{madaPrefs={...madaPrefs,aimute:!!v}},save:()=>pSave()},
theme:{get:()=>S.tmode==="auto"?"auto":S.theme,apply:v=>{S.tmode=v==="auto"?"auto":"manual";S.theme=v==="auto"?(mq.matches?"dark":"light"):v;R.dataset.theme=S.theme}},
fs:{get:()=>String(S.fs),apply:v=>{S.fs=+v;R.style.setProperty("--fs",S.fs+"px")}},
lang:{get:()=>S.lang,apply:v=>{S.lang=v},re:1},
snd:{get:()=>!!S.snd,apply:v=>{S.snd=v}},
glass:{get:()=>R.dataset.glass!=="off",apply:v=>{const g=v?"on":"off";try{localStorage.setItem("mada_glass",g)}catch(e){}R.dataset.glass=g;madaPrefs={...madaPrefs,glass:g}},
save:()=>pSave()},
vsound:{get:()=>!!madaPrefs.vsound,apply:v=>{madaPrefs={...madaPrefs,vsound:!!v}},save:()=>pSave()},
push:{re:1,get:()=>!!(window.madaPush&&madaPush.on),apply:v=>{if(window.madaPush)madaPush.on=!!v},save:v=>window.madaPush?madaPush.toggle(v):false},
pmsg:{get:()=>madaPrefs.pmsg!==false,apply:v=>{madaPrefs={...madaPrefs,pmsg:!!v}},save:async()=>(await pSave())&&window.madaPush?madaPush.syncPrefs():false},
preact:{get:()=>madaPrefs.preact!==false,apply:v=>{madaPrefs={...madaPrefs,preact:!!v}},save:async()=>(await pSave())&&window.madaPush?madaPush.syncPrefs():false},
pfol:{get:()=>madaPrefs.pfol!==false,apply:v=>{madaPrefs={...madaPrefs,pfol:!!v}},save:async()=>(await pSave())&&window.madaPush?madaPush.syncPrefs():false},
pvrp:{get:()=>!madaPv.block_repost,apply:v=>{madaPv={...madaPv,block_repost:!v}},save:()=>madaPvSave()},
pvlk:{get:()=>!madaPv.block_likes,apply:v=>{madaPv={...madaPv,block_likes:!v}},save:()=>madaPvSave()},
pvcm:{get:()=>!madaPv.block_comments,apply:v=>{madaPv={...madaPv,block_comments:!v}},save:()=>madaPvSave()},
pvsv:{get:()=>!madaPv.block_saves,apply:v=>{madaPv={...madaPv,block_saves:!v}},save:()=>madaPvSave()},
pvhl:{get:()=>!!madaPv.hide_likes,apply:v=>{madaPv={...madaPv,hide_likes:!!v}},save:()=>madaPv._ok?madaPvSave():false},
pvhf:{get:()=>!!madaPv.hide_follows,apply:v=>{madaPv={...madaPv,hide_follows:!!v}},save:()=>madaPv._ok?madaPvSave():false},
pvct:{get:()=>!!madaPrefs.hct,apply:v=>{madaPrefs={...madaPrefs,hct:!!v}},save:()=>pSave()}};
async function pSave(){if(!madaCurrentUser)return true;try{const {error}=await madaSb.auth.updateUser({data:{prefs:madaPrefs}});return !error}catch(e){return false}}
const ok=()=>{try{localStorage.setItem("mada_local_v1",JSON.stringify(S));return true}catch(e){return false}};
function sync(){$$("[data-stsw]").forEach(b=>b.setAttribute("aria-checked",String(!!H[b.dataset.stk].get())));
$$(".st-seg").forEach(g=>{const v=String(H[g.dataset.sk].get());let i=0;g.querySelectorAll("button").forEach((b,j)=>{const on=b.dataset.stv===v;b.setAttribute("aria-checked",on);if(on)i=j});g.style.setProperty("--i",i)})}
async function change(k,val,el){const h=H[k],old=h.get();if(String(val)===String(old))return;if(el&&"stsw" in el.dataset)el.setAttribute("aria-checked",String(!!val));h.apply(val);sync();if(h.re)render();
let good=ok();if(good&&h.save)good=await h.save(val);
if(!good){h.apply(old);ok();sync();if(h.re)render();toast(L("تعذر الحفظ، تم التراجع عن التغيير","Couldn’t save. Change reverted."))}else{sync();toast(L("تم الحفظ","Saved"))}}
const row=r=>{if(r.auth&&!madaCurrentUser||r.show&&!r.show())return"";const T=esc(str(r.t)),d=r.d?str(r.d):"",ico=`<span class="st-ic" data-tone="${r.tone}" aria-hidden="true">${ic(r.ic)}</span>`,tx=`<span class="st-t"><b>${T}</b>${d?`<small>${esc(d)}</small>`:""}</span>`,ch=`<span class="st-ch" aria-hidden="true">${ic("chevron")}</span>`;
if(r.type==="switch")return `<button class="st-row" role="switch" aria-checked="${!!H[r.key].get()}" aria-label="${T}"${r.dis&&r.dis()?" disabled aria-disabled=\"true\"":""} data-stsw data-stk="${r.key}">${ico}${tx}<span class="st-sw" aria-hidden="true"><i></i></span></button>`;
if(r.type==="seg"){const cur=String(H[r.key].get()),ix=Math.max(0,r.opts.findIndex(o=>o[0]===cur));return `<div class="st-segrow"><div class="st-top">${ico}${tx}</div><div class="st-seg" role="radiogroup" aria-label="${T}" data-sk="${r.key}" style="--n:${r.opts.length};--i:${ix}">${r.opts.map(o=>`<button role="radio" aria-checked="${o[0]===cur}" data-stk="${r.key}" data-stv="${o[0]}">${L(o[1],o[2])}</button>`).join("")}</div></div>`}
if(r.type==="info")return `<div class="st-row">${ico}${tx}</div>`;
const at=r.type==="page"?`data-stp="${r.page}"`:r.type==="link"?`data-go="${r.go}"`:`data-set="${r.set}"`;
return `<button class="st-row${r.type==="action"?" st-danger":""}" ${at}>${ico}${tx}${r.type==="action"?"":ch}</button>`};
const sec=s=>{const h=s.rows.map(row).join("");return h?`<section class="st-sec" data-sec="${s.id}"${s.t?` aria-labelledby="sth-${s.id}"`:""}>${s.t?`<h2 class="st-sh" id="sth-${s.id}">${s.ic?`<span class="st-shi" aria-hidden="true">${ic(s.ic)}</span>`:""}${str(s.t)}</h2>`:""}<div class="st-card">${h}</div></section>`:""};
const prof=()=>{const u=madaCurrentUser,x=U[0],un=madaProfile&&madaProfile.username;return `<div class="st-prof">${u?`<button class="st-prof-b" data-set="acct" aria-label="${L("تعديل الملف الشخصي","Edit profile")}"></button>`:""}${av(x)}<span class="st-t"><b class="st-nm">${esc(nm(x))} ${bd(x)}</b><small style="direction:ltr;text-align:start">${esc(un?"@"+un:(u&&u.email)||"")}</small></span>${u?`<span class="st-ch" aria-hidden="true">${ic("chevron")}</span>`:""}</div>`};
const main=()=>{ini=prof()+settingsConfig.sections.map(sec).join("");return `<div class="st-search">${ic("search")}<input id="stq" type="search" enterkeyhint="search" autocomplete="off" aria-label="${L("بحث في الإعدادات","Search settings")}" placeholder="${L("ابحث في الإعدادات","Search settings")}"></div><div id="stList">${ini}</div>`};
const sub=p=>`<div class="st-hd"><button class="st-back" data-stb aria-label="${L("رجوع إلى الإعدادات","Back to settings")}">${ic("back")}<span>${t().settings}</span></button></div><h1 class="st-title" tabindex="-1">${str(settingsConfig.pages[p].t)}</h1>`+settingsConfig.pages[p].sections.map(sec).join("");
const body=()=>pg?sub(pg):head(t().settings,1)+main();
V.settings=()=>{if(!settingsConfig.pages[pg])pg=null;return `<div id="stRoot" class="st-root">${body()}</div>`};
{const r0=render;render=function(){if(S.view!=="settings")pg=null;return r0.apply(this,arguments)}}
function show(p,dir){pg=p;const r=$("#stRoot");if(!r)return;r.dataset.dir=dir;r.classList.remove("st-go");r.innerHTML=body();void r.offsetWidth;r.classList.add("st-go");scrollTo(0,0);const h=r.querySelector(".st-title");if(h)h.focus({preventScroll:true})}
const nz=s=>String(s).toLowerCase().replace(/[\u064B-\u065F\u0670]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
document.addEventListener("input",e=>{if(e.target.id!=="stq")return;const q=nz(e.target.value.trim()),l=$("#stList");if(!q){l.innerHTML=ini;return}
const all=[...settingsConfig.sections,...Object.values(settingsConfig.pages).flatMap(p=>p.sections)].flatMap(s=>s.rows).filter(r=>r.type!=="info"&&!(r.auth&&!madaCurrentUser)&&nz(str(r.t)+" "+(r.d?str(r.d):"")).includes(q));
l.innerHTML=all.length?`<div class="st-card">${all.map(row).join("")}</div>`:`<p class="st-empty" role="status">${t().noRes}</p>`});
document.addEventListener("click",e=>{if(S.view!=="settings")return;const b=e.target.closest("[data-stp],[data-stb],[data-stk]");if(!b)return;const d=b.dataset;
if(d.stp)show(d.stp,"fwd");else if("stb" in d)show(null,"back");else if("stsw" in d)change(d.stk,!H[d.stk].get(),b);else change(d.stk,d.stv)});
const auto=()=>{if(S.tmode==="auto"){S.theme=mq.matches?"dark":"light";R.dataset.theme=S.theme;ok()}};auto();mq.addEventListener("change",auto);
})();
