
async function madaDelDM(cid){
 if(!cid||!madaCurrentUser||madaDelDM.busy)return;
 if(!await madaAsk(L("حذف المحادثة كاملة؟","Delete the entire chat?"),L("ستُحذف كل رسائلها وتختفي من قائمتك. لا يمكن التراجع عن هذا الإجراء.","All its messages will be deleted and it will disappear from your list. This can’t be undone.")))return;
 madaDelDM.busy=true;const fail=()=>toast(L("تعذّر حذف المحادثة","Couldn’t delete the chat"));
 try{
  const a=await madaSb.from("messages").delete().eq("conversation_id",cid).select("id");
  if(a.error)return fail();
  const b=await madaSb.from("conversation_members").delete().eq("conversation_id",cid).eq("user_id",madaCurrentUser.id).select("user_id");
  if(b.error||!(b.data&&b.data.length))return fail();
  madaConvs=madaConvs.filter(c=>c.id!==cid);
  if(madaChat&&madaChat.id===cid){clearInterval(madaChatT);madaChat=null;madaChatMsgs=[];S.view="msgs"}
  render();toast(L("تم حذف المحادثة","Chat deleted"));madaLoadConvs();
 }catch(e){fail()}finally{madaDelDM.busy=false}
}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-cdelconv],[data-cdelchat]");if(!t)return;e.preventDefault();e.stopPropagation();madaDelDM(t.hasAttribute("data-cdelchat")?(madaChat&&madaChat.id):t.dataset.cdelconv)},true);
