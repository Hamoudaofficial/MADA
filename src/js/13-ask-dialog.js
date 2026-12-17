
window.madaAsk=function(msg,sub,okLabel){
 return new Promise(res=>{
  const prev=document.activeElement,d=document.createElement("div");d.className="cm-dlg";
  d.innerHTML='<div class="cm-dlg-b" role="alertdialog" aria-modal="true" aria-labelledby="madt"><div class="cm-dlg-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></div><h4 id="madt"></h4>'+(sub?'<p></p>':'')+'<div class="cm-dlg-a"><button type="button" data-no></button><button type="button" data-ok></button></div></div>';
  d.querySelector("h4").textContent=msg;if(sub)d.querySelector("p").textContent=sub;
  const no=d.querySelector("[data-no]"),ok=d.querySelector("[data-ok]");no.textContent=L("إلغاء","Cancel");ok.textContent=okLabel||L("حذف","Delete");
  const end=v=>{document.removeEventListener("keydown",kd,true);d.remove();if(prev&&prev.isConnected&&prev.focus)try{prev.focus()}catch(e){}res(v)};
  const kd=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();end(false)}else if(e.key==="Tab"){e.preventDefault();(document.activeElement===no?ok:no).focus()}};
  d.addEventListener("click",e=>{e.stopPropagation();if(e.target===d||e.target===no)end(false);else if(e.target===ok)end(true)});
  document.addEventListener("keydown",kd,true);document.body.appendChild(d);no.focus();
 });
};
