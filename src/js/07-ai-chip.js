
(()=>{
const I=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const IC={spark:I('<path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6-5.6-1.9 5.6-1.9z" fill="currentColor" stroke="none"/>'),sum:I('<path d="M4 6h16M4 12h10M4 18h13"/>'),listen:I('<path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),write:I('<path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>'),stop:I('<rect x="7" y="7" width="10" height="10" rx="2"/>'),voice:I('<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>')};
const inner=(k,st,label)=>{
 const t=label?'<span class="t">'+esc(label)+'</span>':"";
 if(st==="busy")return '<span class="ai-cd" aria-hidden="true"><i></i><i></i><i></i></span>'+t;
 if(st==="on")return '<span class="ai-wv" aria-hidden="true"><i></i><i></i><i></i></span><span class="ic">'+IC.stop+'</span>'+t;
 return '<span class="ic">'+(IC[k]||IC.sum)+'</span>'+t};
window.madaAiChip={IC,
 // One shared AI actions row per post card, placed after the post text and
 // its "read more" toggle; summarize/explain decorators both append here so
 // the chips sit side by side instead of stacking around "read more".
 row:(a,p)=>{let r=a.querySelector(":scope > .ai-post-row, .ai-post-row");
  if(!r){r=document.createElement("div");r.className="ai-ps ai-post-row";
   const n=p.nextElementSibling;(n&&n.hasAttribute("data-more")?n:p).insertAdjacentElement("afterend",r)}
  return r},
 html:(k,label,attrs,cls)=>'<button type="button" class="ai-chip sm'+(cls?" "+cls:"")+'" data-k="'+k+'" '+(attrs||"")+'>'+inner(k,"idle",label)+'</button>',
 set:(b,st,label)=>{b.innerHTML=inner(b.dataset.k||"sum",st,label);
  if(st==="busy")b.setAttribute("aria-busy","true");else b.removeAttribute("aria-busy");
  if(b.hasAttribute("aria-pressed"))b.setAttribute("aria-pressed",st==="on"?"true":"false")}};
})();
