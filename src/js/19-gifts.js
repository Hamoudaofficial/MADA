/*Gift entry points; logic in madaSubs.*/
(function(){
const me=()=>madaCurrentUser&&madaCurrentUser.id,seen=new Map();
function shelf(kind,key,own,host,after){const k=kind+key;
 if(!seen.has(k))seen.set(k,madaSubs.giftShelf(kind,key,own));
 seen.get(k).then(h=>{if(h&&host.isConnected&&!host.querySelector(".gf-shelf"))after.insertAdjacentHTML("afterend",h)})}
function paint(){
 if(!me()||!window.madaSubs)return;
 document.querySelectorAll("article.post[data-pid]:not([data-gf-btn])").forEach(a=>{
  const ac=a.querySelector(".acts"),au=a.querySelector("[data-user]");
  if(!ac||!au)return;a.dataset.gfBtn="1";if(au.dataset.user===me())return;
  if(!ac.querySelector("[data-gf-post]")){const b=document.createElement("button");b.className="pill";b.dataset.gfPost=a.dataset.pid;b.dataset.gfTo=au.dataset.user;b.title=L("إهداء","Gift");b.innerHTML=ic("gift");ac.appendChild(b)}
  if(!a.dataset.gfDone){a.dataset.gfDone=1;shelf("p",a.dataset.pid,0,a,ac)}});
 const pa=document.querySelector(".pf-actions");
 if(pa&&madaUserV&&madaUserV.p&&!pa.querySelector("[data-gf-to]")){
  const b=document.createElement("button");b.className="pf-btn pf-sec";b.dataset.gfTo=madaUserV.p.id;b.innerHTML=ic("gift")+L("إهداء","Gift");pa.appendChild(b)}
 const pf=document.querySelector(".pfc");
 if(pf&&!pf.dataset.gfDone){const own=S.view==="me",uid=own?me():(madaUserV&&madaUserV.p&&madaUserV.p.id);
  if(uid){pf.dataset.gfDone=1;shelf("u",uid,own,pf,pf.lastElementChild||pf)}}}
let raf=0;const q=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint()})};
new MutationObserver(ms=>{if(madaHit(ms,"article.post,.acts,.pf-actions,.pfc"))q()}).observe(document.body,{childList:true,subtree:true});q();
document.addEventListener("mada:gift",()=>{seen.clear();document.querySelectorAll("[data-gf-done]").forEach(e=>delete e.dataset.gfDone);document.querySelectorAll(".gf-shelf").forEach(e=>e.remove());q()});
document.addEventListener("click",e=>{
 const p=e.target.closest("[data-gf-post]");if(p){e.preventDefault();return madaSubs.giftTo(p.dataset.gfTo,p.dataset.gfPost)}
 const t=e.target.closest("[data-gf-to]");if(t){e.preventDefault();madaSubs.giftTo(t.dataset.gfTo,null)}});
})();
