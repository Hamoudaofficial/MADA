
(()=>{
const MIN=300,MAXC=500;
const ER={unauthorized:["سجّل الدخول لاستخدام الذكاء الاصطناعي.","Sign in to use AI."],quota_exceeded:["انتهت حصتك اليومية. جرّب غدًا.","Daily quota reached. Try again tomorrow."],rate_limited:["طلبات كثيرة بسرعة. انتظر قليلًا.","Too many requests. Wait a moment."],providers_busy:["كل النماذج مشغولة أو بلغت حد اليوم. حاول لاحقًا أو غدًا.","All models are busy or at today’s limit. Try later or tomorrow."],region_restricted:["هذه الميزة غير متاحة في منطقتك.","Not available in your region."],bad_request:["تعذر معالجة النص.","Couldn’t process the text."]};
const SP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6-5.6-1.9 5.6-1.9z" fill="currentColor"/></svg>';
const canTTS="speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;
const sums=new WeakMap();let playing=null;
async function call(mode,text){
 let tk="";try{const r=await madaSb.auth.getSession();tk=(r.data&&r.data.session&&r.data.session.access_token)||""}catch(e){}
 if(!tk)throw{code:"unauthorized"};
 const r=await fetch("/api/ai/assist",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({mode,text})});
 let j={};try{j=await r.json()}catch(e){}
 if(!r.ok||typeof j.text!=="string")throw{code:j.error||"providers_busy"};
 return j.text;
}
const fail=x=>{const m=ER[(x&&x.code)||"providers_busy"]||ER.providers_busy;toast(L(m[0],m[1]))};
const lang=t=>/[\u0600-\u06FF]/.test(t)?"ar":/[\u0400-\u04FF]/.test(t)?"ru":/[\u3040-\u30FF]/.test(t)?"ja":/[\uAC00-\uD7AF]/.test(t)?"ko":/[\u4E00-\u9FFF]/.test(t)?"zh":/[\u0900-\u097F]/.test(t)?"hi":/[\u0590-\u05FF]/.test(t)?"he":(document.documentElement.lang||navigator.language||"en").slice(0,2);
const stop=()=>{if(canTTS)speechSynthesis.cancel();if(playing){madaAiChip.set(playing,"idle",playing.dataset.l);playing=null}};
function decorate(){
 const sh=document.getElementById("sheet");if(!sh)return;
 sh.querySelectorAll(".row[data-user]").forEach(r=>{
  const g=r.querySelector(".g"),sm=g&&g.querySelector("small");if(!sm||g.querySelector(".ai-cmx"))return;
  const txt=(sm.textContent||"").trim();if(!txt)return;
  const w=document.createElement("div");w.className="ai-cmx";
  let h="";
  if(txt.length>MIN)h+=madaAiChip.html("sum",L("تلخيص","Summarize"),`data-cmai="sum" data-l="${L("تلخيص","Summarize")}"`);
  if(canTTS)h+=madaAiChip.html("listen",L("استمع","Listen"),`data-cmai="tts" data-l="${L("استمع","Listen")}" aria-pressed="false"`);
  if(!h)return;w.innerHTML=h;g.appendChild(w);
 });
 const lb=sh.querySelector("label.sr");
 if(lb&&!sh.querySelector(".ai-cmw")){const b=document.createElement("button");b.type="button";b.className="ai-chip sm ai-cmw";b.setAttribute("data-k","write");b.setAttribute("data-cmai","write");b.setAttribute("data-l",L("اكتب بالذكاء الاصطناعي","Write with AI"));madaAiChip.set(b,"idle",L("اكتب بالذكاء الاصطناعي","Write with AI"));lb.insertAdjacentElement("beforebegin",b)}
}
const mc=window.madaComments;
if(typeof mc==="function")window.madaComments=madaComments=async function(){stop();const r=await mc.apply(this,arguments);try{decorate()}catch(e){}return r};
document.addEventListener("click",async e=>{
 const b=e.target.closest&&e.target.closest("[data-cmai]");if(!b)return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 if(b.getAttribute("aria-busy")==="true")return;
 const C=window.madaAiChip,k=b.dataset.cmai;
 if(k==="write"){
  const inp=document.getElementById("xci"),idea=inp?inp.value.trim():"";
  if(!inp)return;
  if(!idea){toast(L("اكتب فكرتك بكلمات قليلة أولًا","Type your idea in a few words first"));inp.focus();return}
  C.set(b,"busy",L("جارٍ الكتابة…","Writing…"));
  try{const t=await call("compose",idea.slice(0,300));inp.value=t.slice(0,MAXC);inp.dispatchEvent(new Event("input",{bubbles:true}));inp.focus();toast(L("راجع التعليق وعدّله ثم انشره","Review and edit, then post"))}
  catch(x){fail(x)}
  C.set(b,"idle",b.dataset.l);
 }else if(k==="sum"){
  const g=b.closest(".g"),sm=g.querySelector("small");let box=g.querySelector(".ai-sum");
  if(box){box.remove();C.set(b,"idle",b.dataset.l);return}
  const cached=sums.get(g);
  const show=t=>{box=document.createElement("div");box.className="ai-sum";box.setAttribute("role","note");box.textContent=t;box.dir="auto";g.querySelector(".ai-cmx").insertAdjacentElement("afterend",box);C.set(b,"idle",L("إخفاء الملخص","Hide summary"))};
  if(cached){show(cached);return}
  C.set(b,"busy",L("جارٍ التلخيص…","Summarizing…"));
  try{const t=await call("summarize",(sm.textContent||"").trim().slice(0,1000));sums.set(g,t);show(t)}
  catch(x){C.set(b,"idle",b.dataset.l);fail(x)}
 }else if(k==="tts"){
  if(!canTTS)return;
  if(playing===b){stop();return}
  stop();
  const sm=b.closest(".g").querySelector("small"),t=(sm.textContent||"").trim();if(!t)return;
  const u=new SpeechSynthesisUtterance(t);u.lang=lang(t);
  const done=()=>{if(playing===b){C.set(b,"idle",b.dataset.l);playing=null}};
  u.onend=done;u.onerror=done;
  playing=b;C.set(b,"on",L("إيقاف","Stop"));
  speechSynthesis.speak(u);
 }
},true);
addEventListener("pagehide",stop);
})();
