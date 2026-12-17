
(()=>{
const DOT='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
const TRASH='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
const owners=new Map();let adm=null;
const curPid=()=>{const x=document.querySelector("#sheet [data-xsend]");return x?x.dataset.xsend:""};
async function ownerOf(pid){
 if(owners.has(pid))return owners.get(pid);
 try{const {data}=await madaSb.from("posts").select("author_id").eq("id",pid).maybeSingle();const o=(data&&data.author_id)||"";owners.set(pid,o);return o}catch(e){return ""}
}
async function isAdm(u){
 if(adm&&adm.u===u)return adm.v;
 try{const {data}=await madaSb.rpc("my_admin_role");adm={u,v:!!data};return adm.v}catch(e){return false}
}
async function decorate(pid){
 const u=madaCurrentUser&&madaCurrentUser.id;if(!u||!pid)return;
 const [ow,ad]=await Promise.all([ownerOf(pid),isAdm(u)]);
 if(curPid()!==String(pid))return;
 document.querySelectorAll("#sheet .row[data-cid]").forEach(r=>{
  if(r.querySelector(".cm-more"))return;
  if(r.dataset.user!==u&&ow!==u&&!ad)return;
  const b=document.createElement("button");b.type="button";b.className="cm-more";b.dataset.cdm="menu";
  b.setAttribute("aria-haspopup","menu");b.setAttribute("aria-expanded","false");b.setAttribute("aria-label",L("خيارات التعليق","Comment options"));
  b.innerHTML=DOT;r.appendChild(b);
 });
}
const closeMenu=()=>{document.querySelectorAll(".cm-menu").forEach(m=>{const b=m.parentElement&&m.parentElement.querySelector(".cm-more");if(b)b.setAttribute("aria-expanded","false");m.remove()})};
function openMenu(btn){
 const row=btn.closest(".row[data-cid]");if(!row)return;
 const had=row.querySelector(".cm-menu");closeMenu();if(had)return;
 const m=document.createElement("div");m.className="cm-menu";m.setAttribute("role","menu");
 m.innerHTML='<button type="button" role="menuitem" data-cdm="del">'+TRASH+'<span>'+L("حذف","Delete")+'</span></button>';
 row.appendChild(m);btn.setAttribute("aria-expanded","true");m.querySelector("button").focus();
}
function ask(msg,sub){
 return new Promise(res=>{
  const prev=document.activeElement,d=document.createElement("div");d.className="cm-dlg";
  d.innerHTML='<div class="cm-dlg-b" role="alertdialog" aria-modal="true" aria-labelledby="cmdt"><div class="cm-dlg-i">'+TRASH+'</div><h4 id="cmdt"></h4>'+(sub?'<p></p>':'')+'<div class="cm-dlg-a"><button type="button" data-no></button><button type="button" data-ok></button></div></div>';
  d.querySelector("h4").textContent=msg;if(sub)d.querySelector("p").textContent=sub;
  const no=d.querySelector("[data-no]"),ok=d.querySelector("[data-ok]");no.textContent=L("إلغاء","Cancel");ok.textContent=L("حذف","Delete");
  const end=v=>{document.removeEventListener("keydown",kd,true);d.remove();if(prev&&prev.isConnected&&prev.focus)try{prev.focus()}catch(e){}res(v)};
  const kd=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();end(false)}else if(e.key==="Tab"){e.preventDefault();(document.activeElement===no?ok:no).focus()}};
  d.addEventListener("click",e=>{e.stopPropagation();if(e.target===d||e.target===no)end(false);else if(e.target===ok)end(true)});
  document.addEventListener("keydown",kd,true);document.body.appendChild(d);no.focus();
 });
}
async function del(row){
 const id=row.dataset.cid,pid=curPid(),sh=document.getElementById("sheet");if(!id||!pid||!sh)return;
 const rows=[...sh.querySelectorAll(".row[data-cid]")],kill=new Set([id]);
 for(let ch=true;ch;){ch=false;rows.forEach(r=>{if(!kill.has(r.dataset.cid)&&r.dataset.par&&kill.has(r.dataset.par)){kill.add(r.dataset.cid);ch=true}})}
 const gone=rows.filter(r=>kill.has(r.dataset.cid));
 closeMenu();if(!await ask(L("حذف هذا التعليق؟","Delete this comment?"),gone.length>1?L("سيُحذف معه الردود عليه أيضًا.","Its replies will be deleted too."):""))return;
 if(!row.isConnected)return;
 const snap=gone.map(r=>({n:r,p:r.parentNode,x:r.nextSibling})),prev=MM.cm[pid]||0,h3=sh.querySelector("h3");
 const paint=n=>{MM.cm[pid]=n;if(h3)h3.textContent=L("التعليقات","Comments")+" "+n;madaPatchPost(pid)};
 gone.forEach(r=>r.remove());closeMenu();paint(Math.max(0,prev-gone.length));
 let tmp=null;if(!sh.querySelector(".row[data-cid]")){tmp=document.createElement("div");tmp.className="empty";tmp.textContent=L("لا توجد تعليقات بعد. كن أول من يعلّق.","No comments yet. Be the first.");const lb=sh.querySelector("label.sr");if(lb)lb.insertAdjacentElement("beforebegin",tmp)}
 try{
  const {data,error}=await madaSb.from("comments").delete().eq("id",id).select("id");
  if(error||!data||!data.length)throw error||new Error("denied");
  const page=window.madaCmPage;
  if(page&&page.pid===String(pid)){
   page.offset=Math.max(0,page.offset-gone.length);
   page.total=Math.max(0,page.total-gone.length);
  }
  toast(L("تم حذف التعليق","Comment deleted"));
 }catch(x){
  if(tmp)tmp.remove();
  for(let i=snap.length-1;i>=0;i--){const s=snap[i];if(s.p&&s.p.isConnected)s.p.insertBefore(s.n,s.x&&s.x.parentNode===s.p?s.x:null)}
  if(curPid()===String(pid))paint(prev);else{MM.cm[pid]=prev;madaPatchPost(pid)}
  toast(L("تعذّر حذف التعليق","Couldn’t delete the comment"));
 }
}
document.addEventListener("click",e=>{
 const t=e.target,m=t.closest&&t.closest("[data-cdm]");
 if(!m){if(document.querySelector(".cm-menu")&&!(t.closest&&t.closest(".cm-menu"))){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();closeMenu()}return}
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 if(m.dataset.cdm==="menu")openMenu(m);
 else if(m.dataset.cdm==="del"){const row=m.closest(".row[data-cid]");closeMenu();if(row)del(row)}
},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.querySelector(".cm-menu")){e.stopPropagation();const b=document.querySelector(".cm-menu").parentElement.querySelector(".cm-more");closeMenu();if(b)b.focus()}},true);
document.addEventListener("mada:comments-appended",e=>{
 const pid=e.detail&&e.detail.pid;
 if(pid)decorate(pid).catch(()=>{});
});
const mc=window.madaComments;
if(typeof mc==="function")window.madaComments=madaComments=async function(pid){const r=await mc.apply(this,arguments);try{decorate(pid)}catch(e){}return r};
})();
