/* ===== long-press on comments: 3 quick reactions with effects ===== */
(()=>{const SEL='[data-cm],[data-xc],[data-ra="comment"]',FX={laugh:{e:"😂",n:16,an:"lpl",du:1.5,s:"r1",c:"255,200,60"},love:{e:"😍",n:14,an:"lpv",du:1.7,s:"r2",c:"255,80,140"},fire:{e:"🔥",n:18,an:"lpf",du:1.2,s:"r3",c:"255,120,40"}};
let t=0,sx=0,sy=0,sw=0,pk=null,pt=0;
async function save(b,em){try{const u=madaCurrentUser&&madaCurrentUser.id;
if(b.dataset.xc!==undefined){if(!u)return;const pid=b.dataset.xc,{error}=await madaSb.from("comments").insert({post_id:pid,author_id:u,body:em});if(error)throw error;MM.cm[pid]=(MM.cm[pid]||0)+1;madaPatchPost(pid)}
else if(b.dataset.ra==="comment"){if(!u)return;const s=b.closest(".rl"),r=s&&madaRLIt(s);if(!r)return;const {error}=await madaSb.from("comments").insert({post_id:r.post_id,author_id:u,body:em});if(error)throw error;r.comment_count=(r.comment_count|0)+1;madaRLPaint(s,r);madaRLSave()}
else if(b.dataset.cm!==undefined){const k=b.dataset.cm;(S.cm[k]=S.cm[k]||[]).push(em);render()}}catch(e){toast(L("تعذر إضافة التعليق","Couldn't add the comment"))}}
const close=()=>{clearTimeout(pt);if(pk){pk.remove();pk=null}};
function burst(k,b){const f=FX[k],r=b.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;snd(f.s);try{navigator.vibrate&&navigator.vibrate(14)}catch(e){}
const g=document.createElement("i");g.className="lp-ring";g.style.cssText="left:"+cx+"px;top:"+cy+"px;--c:"+f.c;document.body.appendChild(g);setTimeout(()=>g.remove(),700);
for(let i=0;i<f.n;i++){const e=document.createElement("span");e.className="lp-fx";e.textContent=f.e;const sd=Math.random()-.5;e.style.cssText="left:"+cx+"px;top:"+cy+"px;--an:"+f.an+";--du:"+(f.du+Math.random()*.5)+"s;--dl:"+(i*.045)+"s;--dx:"+Math.round(sd*220)+"px;--dy:"+(-(160+Math.random()*190))+"px;--r:"+Math.round(sd*80)+"deg;--sz:"+(22+Math.round(Math.random()*18))+"px";document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}}
function open(b){sw=1;close();snd("pop");try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}const r=b.getBoundingClientRect(),d=document.createElement("div");d.className="lp-pk";d.setAttribute("role","menu");
d.innerHTML=Object.keys(FX).map(k=>'<button type="button" role="menuitem" data-lpe="'+k+'" aria-label="'+FX[k].e+'">'+FX[k].e+'</button>').join("");document.body.appendChild(d);
const w=d.offsetWidth;d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+"px";d.style.top=Math.max(8,r.top-d.offsetHeight-10)+"px";pk=d;
d.addEventListener("click",e=>{e.stopPropagation();const x=e.target.closest("[data-lpe]");if(!x)return;burst(x.dataset.lpe,x);save(b,FX[x.dataset.lpe].e);close()});pt=setTimeout(close,4500)}
document.addEventListener("pointerdown",e=>{if(pk&&!e.target.closest(".lp-pk"))close();const b=e.target.closest(SEL);if(!b)return;sx=e.clientX;sy=e.clientY;clearTimeout(t);t=setTimeout(()=>{t=0;open(b)},480)},{passive:true});
document.addEventListener("pointermove",e=>{if(t&&Math.hypot(e.clientX-sx,e.clientY-sy)>10){clearTimeout(t);t=0}},{passive:true});
["pointerup","pointercancel"].forEach(n=>document.addEventListener(n,()=>{clearTimeout(t);t=0;if(sw)setTimeout(()=>{sw=0},400)}));
addEventListener("click",e=>{if(sw&&e.target.closest(SEL)){e.stopPropagation();e.preventDefault();sw=0}},true);
document.addEventListener("contextmenu",e=>{if(e.target.closest(SEL))e.preventDefault()});
document.addEventListener("click",e=>{const b=e.target.closest("#nav button");b&&snd("tap")});
})();
