
/* step-by-step back: every page change is a history entry; back (system or in-app) returns one step */
(()=>{
const H={k:0,ent:[],skip:0},BK=ic("back").trim();
const cur=()=>({v:S.view,u:S.view==="user"&&madaUserV?madaUserV.id:null,c:S.view==="chat"&&madaChat?{id:madaChat.id,p:madaChat.peerId}:null,y:scrollY});
const push=()=>{if(H.skip)return;try{H.ent[H.k]=cur();history.pushState({mn:++H.k},"")}catch(e){}};
try{history.replaceState({mn:0},"")}catch(e){}
const _go=go;go=function(v){if(v!==S.view)push();return _go.apply(this,arguments)};
const _ou=madaOpenUser;madaOpenUser=function(id){if(madaCurrentUser&&!(id===madaCurrentUser.id?S.view==="me":(S.view==="user"&&madaUserV&&madaUserV.id===id)))push();H.skip++;try{return _ou.apply(this,arguments)}finally{H.skip--}};
const _oc=madaOpenChat;madaOpenChat=function(cid,pid){if(!(S.view==="chat"&&madaChat&&madaChat.id===cid))push();H.skip++;try{return _oc.apply(this,arguments)}finally{H.skip--}};
addEventListener("popstate",e=>{const s=e.state;if(s&&s.mlb)return;const k=s&&s.mn!=null?s.mn:0;if(k===H.k)return;H.ent[H.k]=cur();H.k=k;const x=H.ent[k];if(!x)return;
 const sh=document.getElementById("sheet");sh&&sh.classList.remove("on");
 H.skip++;try{if(x.v==="user"&&x.u)madaOpenUser(x.u);else if(x.v==="chat"&&x.c)madaOpenChat(x.c.id,x.c.p);else{if(x.v==="home")S.load=false;S.view=x.v;render();if(x.v==="msgs"&&madaCurrentUser)madaLoadConvs()}}finally{H.skip--}
 let mv=0;const f=()=>{mv=1};addEventListener("touchstart",f,{once:true,passive:true});addEventListener("wheel",f,{once:true,passive:true});
 [0,300,800].forEach(ms=>setTimeout(()=>{if(!mv&&S.view===x.v)scrollTo({top:x.y||0,behavior:"instant"})},ms))});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("button");if(!b||H.k<=0)return;if(!(b.hasAttribute("data-cback")||(b.dataset.go!==undefined&&b.innerHTML.trim()===BK)))return;e.preventDefault();e.stopImmediatePropagation();history.back()},true);
})();
