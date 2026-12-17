(()=>{
// AI everywhere: explicit-click only.
const fail=x=>toast(madaAiChip.err(x&&x.code));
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
const busyBtn=(b,on,label)=>{if(window.madaAiChip)window.madaAiChip.set(b,on?"busy":"idle",label);b.disabled=false;b.dataset.busy=on?"1":""};
// AI entry: mobile header icon in the wallet slot (wallet shifts beside search); desktop sidebar above Create.
const fabOff=()=>{try{return localStorage.getItem("madaAiFab")==="0"}catch(e){return false}};
const fabMq=matchMedia("(min-width:900px)");
function placeFab(b){
 if(fabMq.matches){const n=document.getElementById("nav");if(!n)return false;
  if(b.parentElement!==n)n.appendChild(b);return true}
 const s=document.querySelector('#app header [data-go="wallet"]')||document.querySelector('#app header [data-go="search"]');
 if(!s)return false;
 if(b.parentElement!==s.parentElement||b.nextElementSibling!==s)s.parentElement.insertBefore(b,s);
 return true;
}
function fab(){
 if(document.getElementById("aiFab")||(typeof madaCurrentUser==="undefined"||!madaCurrentUser))return;
 const b=document.createElement("button");b.id="aiFab";b.type="button";
 b.setAttribute("aria-label",L("فتح MADA AI","Open MADA AI"));
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6-5.6-1.9 5.6-1.9z" fill="currentColor"/></svg><span class="ai-fab-s">AI</span><span class="ai-fab-l">MADA AI</span>';
 b.onclick=()=>{
  const ctx={home:L("أنا في الصفحة الرئيسية. ","I am on the home feed. "),explore:L("أنا في استكشف. ","I am in Explore. "),wallet:L("أنا في المحفظة. ","I am in the wallet. "),subs:L("أنا في الاشتراكات. ","I am in Subscriptions. "),me:L("أنا في ملفي الشخصي. ","I am on my profile. "),create:L("أنا أكتب منشورًا جديدًا. ","I am writing a new post. ")}[(typeof S!=="undefined"&&S.view)||""]||"";
  // Page context: visible removable chip, attached only on send.
  window.__aiCtx=ctx;
  if(typeof go==="function")go("ai");
  setTimeout(()=>{const i=document.getElementById("aiIn");if(i&&matchMedia("(hover:hover)").matches)i.focus()},350);
 };
 if(!placeFab(b))b.remove();
}
function syncFab(){
 const view=(typeof S!=="undefined"&&S.view)||"";
 const hide=fabOff()||(typeof madaCurrentUser==="undefined"||!madaCurrentUser)||view==="reels"||!!document.fullscreenElement;
 let b=document.getElementById("aiFab");
 if(hide){if(b)b.remove();return}
 if(!b){fab();b=document.getElementById("aiFab");if(!b)return}
 if(!placeFab(b)){b.remove();return}
 b.hidden=false;
 if(view==="ai")b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
}
window.madaAiFabSync=syncFab;
document.addEventListener("fullscreenchange",syncFab);
if(fabMq.addEventListener)fabMq.addEventListener("change",syncFab);
// Composer assistant
function decorateComposer(root){
 const ta=root.querySelector&&root.querySelector("#cx");
 if(!ta||ta.dataset.aiw)return;ta.dataset.aiw="1";
 const bar=document.createElement("div");bar.className="ai-comp-bar";bar.setAttribute("role","group");bar.setAttribute("aria-label",L("مساعد الذكاء الاصطناعي","AI assistant"));
 bar.innerHTML=`<span class="ai-comp-lab">${ic("spark")}${L("مساعد الذكاء","AI assistant")}</span>`+[["improve","spark",L("تحسين الصياغة","Improve wording")],["title_tags","tag",L("عنوان ووسوم","Title & tags")]].map(([m,icn,t])=>`<button type="button" class="ai-chip sm" data-k="${icn}" data-aiw="${m}" aria-describedby="aiCompNote">${ic(icn)}<span class="t">${t}</span></button>`).join("")+`<small id="aiCompNote">${L("يُستهلك من حصة اليوم عند الضغط فقط","Uses today’s quota only when tapped")}</small>`;
 const card=ta.closest(".cp-card"),cnt=card&&card.querySelector(".cp-cnt");
 if(cnt)cnt.insertAdjacentElement("beforebegin",bar);else ta.insertAdjacentElement("afterend",bar);
}
// Explain + profile summary
function decoratePosts(root){
 root.querySelectorAll&&root.querySelectorAll("article.post[data-pid]:not([data-aix])").forEach(a=>{
  a.dataset.aix="1";const p=a.querySelector(".pb");if(!p||(p.textContent||"").trim().length<200)return;
  madaAiChip.add(a,madaAiChip.html("spark",L("شرح المنشور","Explain post"),'data-aiexplain role="menuitem"',"ai-exb"));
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
 if(!b)return;if(b.dataset.busy){ctrl&&ctrl.abort();return}
 e.preventDefault();e.stopPropagation();
 const label=b.textContent;
 try{
  if(b.dataset.aiw){
   const ta=document.getElementById("cx"),idea=ta?ta.value.trim():"";
   if(!idea){toast(L("اكتب مسودة أو فكرة أولًا","Write a draft or idea first"));if(ta)ta.focus();return}
   busyBtn(b,true,L("جارٍ… اضغط للإلغاء","Working… tap to cancel"));
   const out=await call(b.dataset.aiw,idea);
   if(b.dataset.aiw==="improve"){ta.value=out.slice(0,500)}
   else{let add=out;if(b.dataset.aiw==="title_tags"&&!/#\S/.test(add)){const w=[...new Set(idea.split(/\s+/).map(x=>x.replace(/[^\p{L}\p{N}_]/gu,"")).filter(x=>x.length>3))].slice(0,3);if(w.length)add+="\n"+w.map(x=>"#"+x).join(" ")}ta.value=(ta.value.trim()+"\n"+add).slice(0,500)}
   ta.dispatchEvent(new Event("input",{bubbles:true}));ta.focus();
   toast(L("راجع النص وعدّله ثم انشره","Review and edit, then post"));
  }else if(b.hasAttribute("data-aiexplain")){
   const a=b.closest("article.post"),p=a&&a.querySelector(".pb");
   let box=a.querySelector(".ai-sum");
   if(box){box.remove();return}
   busyBtn(b,true,L("جارٍ الشرح…","Explaining…"));
   box=document.createElement("div");box.className="ai-sum";box.setAttribute("role","status");box.dir="auto";box.textContent=L("جارٍ شرح المنشور…","Explaining the post…");
   (p.nextElementSibling&&p.nextElementSibling.hasAttribute("data-more")?p.nextElementSibling:p).insertAdjacentElement("afterend",box);
   const out=await call("explain",(p.textContent||"").trim());
   box.setAttribute("role","note");box.textContent=out;
  }else if(b.hasAttribute("data-aiprofile")){
   const bio=b.previousElementSibling;
   busyBtn(b,true,L("جارٍ التلخيص…","Summarizing…"));
   const out=await call("profile",(bio?bio.textContent:"").trim());
   const box=document.createElement("div");box.className="ai-sum";box.dir="auto";box.textContent=out;
   b.insertAdjacentElement("afterend",box);b.remove();return;
  }
 }catch(x){if(b.hasAttribute("data-aiexplain")){const a=b.closest("article.post"),box=a&&a.querySelector(".ai-sum");if(box)box.remove()}const cx=document.getElementById("cx");if(!(x&&x.name==="AbortError")&&!(cx&&!cx.value.trim()))fail(x)}
 busyBtn(b,false,label);
},true);
const app=document.getElementById("app");
if(app){let q=0;const go2=()=>{q=0;try{syncFab();decorateComposer(app);decoratePosts(app);decorateProfile(app)}catch(e){}};
 new MutationObserver(ms=>{if(q||!madaHit(ms,"article.post[data-pid],#cx,.pfc"))return;q=requestAnimationFrame(go2)}).observe(app,{childList:true,subtree:true});go2()}
setInterval(()=>{if(!document.hidden)syncFab()},15000);
})();
