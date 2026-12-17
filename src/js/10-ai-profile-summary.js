
(()=>{
const MIN=300,busy=new Set(),cache=new Map();
const msg=c=>madaAiChip.err(c);
async function ask(pid){
 let tk="";try{const r=await madaSb.auth.getSession();tk=(r.data&&r.data.session&&r.data.session.access_token)||""}catch(e){}
 if(!tk)throw{code:"unauthorized"};
 const r=await fetch("/api/ai/psum",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({post_id:pid})});
 let j={};try{j=await r.json()}catch(e){}
 if(!r.ok||typeof j.text!=="string")throw{code:j.error||""};
 return j.text;
}
function deco(root){
 root.querySelectorAll("article.post[data-pid]:not([data-psx])").forEach(a=>{
  a.dataset.psx="1";
  const p=a.querySelector(".pb");if(!p||(p.textContent||"").trim().length<=MIN)return;
  madaAiChip.add(a,madaAiChip.html("spark",L("تلخيص المنشور","Summarize post"),'data-psai role="menuitem"',"ai-psb"));
 });
}
const done=(box,sb,txt,err)=>{
 box.className="ai-psbox"+(err?" err":"");box.setAttribute("role",err?"alert":"note");box.removeAttribute("aria-label");
 const p=document.createElement("p");p.className="ai-pst";p.dir="auto";p.textContent=txt;
 const h=document.createElement("button");h.type="button";h.className="ai-psh";h.setAttribute("data-psh","");h.textContent=L("إخفاء","Hide");
 box.replaceChildren(p,h);
 sb.disabled=false;madaAiChip.set(sb,"idle",L("تلخيص المنشور","Summarize post"));
 if(err)setTimeout(()=>{if(box.isConnected&&box.classList.contains("err"))box.remove()},6000);
};
document.addEventListener("click",async e=>{
 const b=e.target.closest&&e.target.closest("[data-psai],[data-psh]");if(!b)return;
 e.preventDefault();e.stopPropagation();
 const a=b.closest("article.post"),pid=a&&a.dataset.pid,sb=a&&a.querySelector(".ai-psb");
 if(!pid||!sb)return;
 if(b.hasAttribute("data-psh")){const x=a.querySelector(".ai-psbox");if(x)x.remove();const mx=a.querySelector(".mx");if(mx)mx.focus();return}
 const p=a.querySelector(".pb"),w=p&&(p.nextElementSibling&&p.nextElementSibling.hasAttribute("data-more")?p.nextElementSibling:p);if(!w)return;
 if(busy.has(pid))return;
 const old=a.querySelector(".ai-psbox");if(old){old.remove();return}
 const box=document.createElement("div");box.className="ai-psbox";box.setAttribute("role","status");box.setAttribute("aria-label",L("جارٍ التلخيص…","Summarizing…"));
 box.innerHTML='<span class="ai-psl" aria-hidden="true"><i></i><i></i><i></i></span>';
 sb.disabled=true;madaAiChip.set(sb,"busy",L("جارٍ التلخيص…","Summarizing…"));
 w.insertAdjacentElement("afterend",box);
 busy.add(pid);
 try{const t=cache.get(pid)||await ask(pid);cache.set(pid,t);done(box,sb,t,false)}
 catch(x){done(box,sb,msg(x&&x.code),true)}
 busy.delete(pid);
},true);
const app=document.getElementById("app");
if(app){let q=0;const go=()=>{q=0;if(S.view==="ai")return;try{deco(app)}catch(e){}};new MutationObserver(ms=>{if(q||!madaHit(ms,"article.post[data-pid]"))return;q=requestAnimationFrame(go)}).observe(app,{childList:true,subtree:true});go()}
})();
