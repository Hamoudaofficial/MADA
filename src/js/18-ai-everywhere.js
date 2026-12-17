(()=>{
// MADA AI everywhere: explicit-click only, never auto-spends quota.
const ER={unauthorized:["سجّل الدخول لاستخدام الذكاء الاصطناعي.","Sign in to use AI."],quota_exceeded:["انتهت حصتك اليومية. جرّب غدًا.","Daily quota reached. Try again tomorrow."],rate_limited:["طلبات كثيرة بسرعة. انتظر قليلًا.","Too many requests. Wait a moment."],providers_busy:["الخدمة مشغولة حاليًا. حاول بعد قليل.","The service is busy. Try again shortly."],bad_request:["تعذر معالجة النص.","Couldn’t process the text."]};
const fail=x=>{const m=ER[(x&&x.code)||"providers_busy"]||ER.providers_busy;toast(L(m[0],m[1]))};
let ctrl=null;
async function call(mode,text){
 let tk="";try{const r=await madaSb.auth.getSession();tk=(r.data&&r.data.session&&r.data.session.access_token)||""}catch(e){}
 if(!tk)throw{code:"unauthorized"};
 ctrl=new AbortController();
 const r=await fetch("/api/ai/assist",{method:"POST",signal:ctrl.signal,headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({mode,text:text.slice(0,4000)})});
 let j={};try{j=await r.json()}catch(e){}
 if(!r.ok||typeof j.text!=="string")throw{code:j.error||"providers_busy"};
 return j.text;
}
const busyBtn=(b,on,label)=>{if(window.madaAiChip)window.madaAiChip.set(b,on?"busy":"idle",label);b.disabled=!!on};
// MADA AI entry integrated into the navigation structure (not floating over content):
// mobile = distinct capsule inside the bottom bar; desktop = distinct sidebar item above Create.
const fabOff=()=>{try{return localStorage.getItem("madaAiFab")==="0"}catch(e){return false}};
function fab(){
 if(document.getElementById("aiFab")||(typeof madaCurrentUser==="undefined"||!madaCurrentUser))return;
 const navEl=document.getElementById("nav");if(!navEl)return;
 const b=document.createElement("button");b.id="aiFab";b.type="button";
 b.setAttribute("aria-label",L("فتح MADA AI","Open MADA AI"));
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6-5.6-1.9 5.6-1.9z" fill="currentColor"/></svg><span class="ai-fab-s">AI</span><span class="ai-fab-l">MADA AI</span>';
 b.onclick=()=>{
  const ctx={home:L("أنا في الصفحة الرئيسية. ","I am on the home feed. "),explore:L("أنا في استكشف. ","I am in Explore. "),wallet:L("أنا في المحفظة. ","I am in the wallet. "),subs:L("أنا في الاشتراكات. ","I am in Subscriptions. "),me:L("أنا في ملفي الشخصي. ","I am on my profile. "),create:L("أنا أكتب منشورًا جديدًا. ","I am writing a new post. ")}[(typeof S!=="undefined"&&S.view)||""]||"";
  if(typeof go==="function")go("ai");
  setTimeout(()=>{const i=document.getElementById("aiIn");if(i&&ctx&&!i.value){i.value=ctx;i.dispatchEvent(new Event("input",{bubbles:true}));i.focus()}},350);
 };
 navEl.appendChild(b);
}
function syncFab(){const hide=fabOff()||(typeof madaCurrentUser==="undefined"||!madaCurrentUser)||(typeof S!=="undefined"&&(S.view==="ai"||S.view==="reels"))||document.documentElement.classList.contains("kb-on")||!!document.fullscreenElement;
 const b=document.getElementById("aiFab");if(b){b.hidden=hide;if(b.parentElement&&b.parentElement.id!=="nav"){const n=document.getElementById("nav");if(n)n.appendChild(b)}}else if(!hide)fab()}
window.madaAiFabSync=syncFab;
document.addEventListener("fullscreenchange",syncFab);
// Composer assistant (create post textarea #cx)
function decorateComposer(root){
 const ta=root.querySelector&&root.querySelector("#cx");
 if(!ta||ta.dataset.aiw)return;ta.dataset.aiw="1";
 const bar=document.createElement("div");bar.className="ai-comp-bar";
 bar.innerHTML=[["improve","spark",L("حسّن الصياغة","Improve")],["title_tags","tag",L("عنوان ووسوم","Title & tags")]].map(([m,icn,t])=>`<button type="button" class="ai-chip sm" data-aiw="${m}">${ic(icn)}${t}</button>`).join("")+`<small>${L("يستهلك من حصة AI اليومية عند الضغط فقط","Uses daily AI quota only when tapped")}</small>`;
 ta.insertAdjacentElement("afterend",bar);
}
// Explain button on long posts + profile summary chip
function decoratePosts(root){
 root.querySelectorAll&&root.querySelectorAll("article.post[data-pid]:not([data-aix])").forEach(a=>{
  a.dataset.aix="1";const p=a.querySelector(".pb");if(!p||(p.textContent||"").trim().length<200)return;
  const w=document.createElement("div");w.className="ai-ps";
  w.innerHTML=`<button type="button" class="ai-chip sm" data-aiexplain>${ic("bulb")}${L("اشرح بالذكاء الاصطناعي","Explain with AI")}</button>`;
  p.insertAdjacentElement("afterend",w);
 });
}
function decorateProfile(root){
 if(typeof S==="undefined"||S.view!=="user")return;
 const bio=root.querySelector&&root.querySelector(".pfc p");
 if(!bio||bio.dataset.aip||(bio.textContent||"").trim().length<20)return;bio.dataset.aip="1";
 const b=document.createElement("button");b.type="button";b.className="ai-chip sm";b.dataset.aiprofile="1";
 b.innerHTML=ic("spark")+L("لخّص هذا الحساب","Summarize this account");
 bio.insertAdjacentElement("afterend",b);
}
document.addEventListener("click",async e=>{
 const b=e.target.closest&&e.target.closest("[data-aiw],[data-aiexplain],[data-aiprofile]");
 if(!b||b.disabled)return;
 e.preventDefault();e.stopPropagation();
 const label=b.textContent;
 try{
  if(b.dataset.aiw){
   const ta=document.getElementById("cx"),idea=ta?ta.value.trim():"";
   if(!idea){toast(L("اكتب مسودة أو فكرة أولًا","Write a draft or idea first"));if(ta)ta.focus();return}
   busyBtn(b,true,L("جارٍ… اضغط للإلغاء","Working… tap to cancel"));
   const out=await call(b.dataset.aiw,idea);
   if(b.dataset.aiw==="improve"){ta.value=out.slice(0,500)}
   else{ta.value=(ta.value.trim()+"\n"+out).slice(0,500)}
   ta.dispatchEvent(new Event("input",{bubbles:true}));ta.focus();
   toast(L("راجع النص وعدّله ثم انشره","Review and edit, then post"));
  }else if(b.hasAttribute("data-aiexplain")){
   const a=b.closest("article.post"),p=a&&a.querySelector(".pb");
   let box=a.querySelector(".ai-sum");
   if(box){box.remove();return}
   busyBtn(b,true,L("جارٍ الشرح…","Explaining…"));
   const out=await call("explain",(p.textContent||"").trim());
   box=document.createElement("div");box.className="ai-sum";box.setAttribute("role","note");box.dir="auto";box.textContent=out;
   b.insertAdjacentElement("afterend",box);
  }else if(b.hasAttribute("data-aiprofile")){
   const bio=b.previousElementSibling;
   busyBtn(b,true,L("جارٍ التلخيص…","Summarizing…"));
   const out=await call("profile",(bio?bio.textContent:"").trim());
   const box=document.createElement("div");box.className="ai-sum";box.dir="auto";box.textContent=out;
   b.insertAdjacentElement("afterend",box);b.remove();return;
  }
 }catch(x){if(!(x&&x.name==="AbortError"))fail(x)}
 busyBtn(b,false,label);
},true);
const app=document.getElementById("app");
if(app){let q=0;const go2=()=>{q=0;try{syncFab();decorateComposer(app);decoratePosts(app);decorateProfile(app)}catch(e){}};
 new MutationObserver(()=>{if(!q)q=requestAnimationFrame(go2)}).observe(app,{childList:true,subtree:true});go2()}
setInterval(syncFab,4000);
})();
