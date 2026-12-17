
(function(){
const VAPID="BJYigs2dQ9Pk-zgRhh7t-AX8FgXJRDTJxRZcMrQna4MJJXM8oTkGYaz4alm5yW2kR-tiBfnlCCfYLzQsxHdn4aA",
ua=navigator.userAgent,
iOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),
standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true,
sup=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window,
P=window.madaPush={on:false,reg:null},
ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null},
b64=s=>{const r=(s+"=".repeat((4-s.length%4)%4)).replace(/-/g,"+").replace(/_/g,"/"),a=atob(r);return Uint8Array.from(a,c=>c.charCodeAt(0))},
prefs=()=>({msg:madaPrefs.pmsg!==false,react:madaPrefs.preact!==false,follow:madaPrefs.pfol!==false}),
rr=()=>{if(S.view==="settings")render()};
window.madaPushDis=()=>(iOS&&!standalone)||!sup()||Notification.permission==="denied";
window.madaPushHint=()=>{
 if(iOS&&!standalone)return L("أضف المنصة إلى الشاشة الرئيسية أولًا","Add MADA to your Home Screen first");
 if(!sup())return L("هذا المتصفح لا يدعم إشعارات الجوال.","This browser doesn’t support push notifications.");
 if(Notification.permission==="denied")return L("فعّل الإشعارات من إعدادات المتصفح ثم أعد المحاولة","Enable notifications in your browser settings, then try again");
 return L("تصلك الرسائل والتفاعلات على جهازك حتى لو كانت المنصة مغلقة.","Get messages and activity on your device even when MADA is closed.")};
async function getReg(){if(!P.reg){await navigator.serviceWorker.register("/sw.js");P.reg=await navigator.serviceWorker.ready}return P.reg}
async function save(sub){const j=sub.toJSON();return madaSb.rpc("push_subscribe",{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth,p_device:ua.slice(0,120),p_prefs:prefs()})}
async function subscribe(){const reg=await getReg();let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(VAPID)});const r=await save(sub);if(r.error)throw r.error;P.on=true}
P.toggle=async v=>{
 if(!madaCurrentUser){toast(L("سجّل الدخول أولًا","Sign in first"));return false}
 if(!sup())return false;
 try{
  if(v){
   if(Notification.permission==="denied")return false;
   if(Notification.permission!=="granted"&&await Notification.requestPermission()!=="granted"){rr();return false}
   await subscribe();ls("mada_push_off",null);rr();return true}
  const reg=await getReg(),sub=await reg.pushManager.getSubscription();
  if(sub){const {error}=await madaSb.from("push_subscriptions").delete().eq("endpoint",sub.endpoint);if(error)return false;await sub.unsubscribe()}
  ls("mada_push_off","1");return true
 }catch(e){return false}};
P.syncPrefs=async()=>{if(!madaCurrentUser)return true;const {error}=await madaSb.from("push_subscriptions").update({prefs:prefs()}).eq("user_id",madaCurrentUser.id);return !error};
async function resync(){
 if(!sup()||!madaCurrentUser)return;
 try{const reg=await getReg(),sub=await reg.pushManager.getSubscription();
  if(Notification.permission==="granted"&&!ls("mada_push_off")){await subscribe()}
  else P.on=false;
  rr()}catch(e){}}
/* permission card */
let inter=false,card=null;
function css(){if(document.getElementById("mpc-css"))return;const s=document.createElement("style");s.id="mpc-css";s.textContent=".mpc{position:fixed;inset-inline:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 78px);z-index:9998;max-width:420px;margin-inline:auto;padding:14px 16px;border-radius:20px;border:1px solid var(--line,#1c242c);background:rgba(16,21,27,.72);background:color-mix(in srgb,var(--card2,#10151b) 74%,transparent);-webkit-backdrop-filter:blur(20px) saturate(1.5);backdrop-filter:blur(20px) saturate(1.5);color:var(--tx,#f2f6f8);box-shadow:0 10px 36px rgba(0,0,0,.35);animation:mpcin .35s ease both}.mpc b{display:block;font-size:15px;margin-bottom:4px}.mpc p{margin:0 0 12px;font-size:13px;line-height:1.6;color:var(--mut,#8a97a3)}.mpc .mpb{display:flex;gap:8px}.mpc button{flex:1;border:0;border-radius:14px;padding:10px 12px;font:inherit;font-weight:600;cursor:pointer;background:transparent;color:var(--tx,#f2f6f8)}.mpc button.go{background:var(--gold,#6fe0ee);color:var(--ink,#04121a)}@keyframes mpcin{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.mpc{animation:none}}";document.head.appendChild(s)}
function close(){if(card){card.remove();card=null}}
function show(ios){
 css();close();card=document.createElement("div");card.className="mpc";card.setAttribute("role","dialog");
 card.innerHTML=ios?`<b>${L("فعّل الإشعارات على iPhone","Enable notifications on iPhone")}</b><p>${L("اضغط «مشاركة» ثم «إضافة إلى الشاشة الرئيسية»، وافتح المنصة منها لتصلك الإشعارات.","Tap Share, then Add to Home Screen, and open MADA from there.")}</p><div class="mpb"><button class="go" data-a="ok">${L("حسنًا","OK")}</button></div>`
 :`<b>${L("فعّل الإشعارات","Turn on notifications")}</b><p>${L("فعّل الإشعارات لتصلك الرسائل فورًا.","Turn on notifications to get messages instantly.")}</p><div class="mpb"><button class="go" data-a="on">${L("تفعيل","Enable")}</button><button data-a="later">${L("لاحقًا","Later")}</button></div>`;
 card.addEventListener("click",async e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;
  if(a==="ok"){ls("mada_push_ios","1");close()}
  else if(a==="later"){ls("mada_push_later",String(Date.now()));close()}
  else if(a==="on"){close();if(await P.toggle(true))toast(L("تم تفعيل الإشعارات","Notifications enabled"))}});
 document.body.appendChild(card)}
function maybe(){
 if(!inter||card||!madaCurrentUser)return;
 if(iOS&&!standalone){if(!ls("mada_push_ios"))show(true);return}
 if(!sup()||Notification.permission!=="default")return;
 const t=+ls("mada_push_later")||0;if(t&&Date.now()-t<3*864e5)return;
 show(false)}
const first=()=>{removeEventListener("pointerdown",first,true);removeEventListener("keydown",first,true);inter=true;setTimeout(maybe,1500)};
addEventListener("pointerdown",first,true);addEventListener("keydown",first,true);
/* deep links */
async function open(dt){
 for(let i=0;i<34&&!madaCurrentUser;i++)await new Promise(r=>setTimeout(r,300));
 if(!madaCurrentUser)return;
 try{if(dt.type==="chat"&&dt.cid)madaOpenChat(dt.cid,dt.peer);else if(dt.type==="profile"&&dt.uid)madaOpenUser(dt.uid);else go("notif")}catch(e){}}
if("serviceWorker" in navigator){
 navigator.serviceWorker.addEventListener("message",e=>{if(e.data&&e.data.t==="mada-open")open(e.data.dt||{})});
 const o=new URLSearchParams(location.search).get("o");
 if(o){const a=o.split(".");history.replaceState(null,"",location.pathname);open(a[0]==="chat"?{type:"chat",cid:a[1],peer:a[2]}:a[0]==="profile"?{type:"profile",uid:a[1]}:{type:"notif"})}
 /* report open chat to the SW so it can skip duplicate alerts */
 let lv;setInterval(()=>{const c=(S.view==="chat"&&madaChat&&madaChat.id)||null;if(c===lv)return;lv=c;navigator.serviceWorker.ready.then(r=>r.active&&r.active.postMessage({t:"mada-view",chat:c})).catch(()=>{})},1200);
 addEventListener("load",()=>{getReg().catch(()=>{})})}
madaSb.auth.onAuthStateChange((ev,s)=>{
 if(s&&(ev==="SIGNED_IN"||ev==="INITIAL_SESSION")){setTimeout(resync,1500);setTimeout(maybe,2500)}
 if(ev==="SIGNED_OUT"&&sup()&&P.reg){P.on=false;P.reg.pushManager.getSubscription().then(x=>x&&x.unsubscribe()).catch(()=>{})}});
})();
