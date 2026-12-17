(function(){
const KW=new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(" ")),
BI=new Set("print len range int float str bool list dict set tuple type input open sum min max abs sorted reversed enumerate zip map filter any all isinstance super self cls round pow divmod repr id iter next".split(" ")),
E=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RE=/(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[rRbBfFuU]{0,2}"(?:\\.|[^"\\\n])*"|[rRbBfFuU]{0,2}'(?:\\.|[^'\\\n])*')|(@[A-Za-z_][\w.]*)|(\b0[xX][0-9a-fA-F_]+\b|\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?j?\b)|([A-Za-z_]\w*)/g;
function hl(code){let o="",i=0,m,pv="";RE.lastIndex=0;while((m=RE.exec(code))){o+=E(code.slice(i,m.index));const t=m[0],id=m[5];
  o+=m[1]?`<span class="c">${E(t)}</span>`:m[2]?`<span class="s">${E(t)}</span>`:m[3]?`<span class="d">${E(t)}</span>`:m[4]?`<span class="n">${E(t)}</span>`
   :KW.has(t)?`<span class="k">${t}</span>`:(pv==="def"||pv==="class"||BI.has(t)||code[m.index+t.length]==="(")?`<span class="b">${t}</span>`:E(t);
  if(id)pv=t;i=m.index+t.length}return o+E(code.slice(i))}
const isPy=(lg,code)=>/^(py|py3|python|python3)$/.test(lg)||(!lg&&/(^|\n)[ \t]*(def |class |import |from [\w.]+ import|if .+:[ \t]*$|elif .+:[ \t]*$|for .+ in .+:|while .+:|print\(|return\b)/m.test(code));
/* One shared code block (posts + AI): LTR inside, copy + Python run,
   exact lines/indentation preserved by <pre>; Python incl. untagged. */
window.madaCodeBlock=(code,lg)=>{lg=String(lg||"").toLowerCase();const py=isPy(lg,code);
 return `<div class="pcode" dir="ltr" data-lang="${E(lg)}"><div class="pcode-h"><span>${py?"Python":E(lg||"code")}</span><span>${py?`<button type="button" class="pcode-c" data-runcode>${L("تشغيل","Run")}</button>`:""}<button type="button" class="pcode-c" data-copycode>${L("نسخ","Copy")}</button></span></div><pre><code>${py?hl(code):E(code)}</code></pre>${py?`<pre class="pcode-out" hidden></pre>`:""}</div>`};
const mb0=madaBody;
madaBody=function(t,cls){const b=String(t||"");if(b.indexOf("```")<0)return mb0(t,cls);
 const re=/```([A-Za-z0-9_+#-]{0,20})[ \t]*\r?\n?([\s\S]*?)(?:```|$)/g;let o="",i=0,m;
 while((m=re.exec(b))){if(m.index>i)o+=`<span class="pt">${madaTagify(b.slice(i,m.index))}</span>`;
  o+=madaCodeBlock(m[2].replace(/\n$/,""),m[1]);i=m.index+m[0].length;if(!m[0])break}
 if(i<b.length)o+=`<span class="pt">${madaTagify(b.slice(i))}</span>`;
 return `<div class="pb ${cls||""}" dir="auto">${o}</div>`};
/* Run: lazy Pyodide, sandboxed frame; 45s/10s timeouts. */
let pyF,pyBusy=0;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-copycode],[data-runcode]");if(!b)return;e.preventDefault();e.stopPropagation();
const box=b.closest(".pcode"),txt=box.querySelector("pre").textContent;
if(b.hasAttribute("data-copycode")){const done=()=>toast(L("تم النسخ","Copied")),fb=()=>{const ta=document.createElement("textarea");ta.value=txt;ta.style.cssText="position:fixed;opacity:0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy");done()}catch(x){}ta.remove()};navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(txt).then(done,fb):fb();return}
if(pyBusy)return;pyBusy=1;b.disabled=true;
const out=box.querySelector(".pcode-out");out.hidden=false;out.textContent=L("جارٍ تحميل بايثون…","Loading Python…");
if(!pyF){pyF=document.createElement("iframe");pyF.sandbox="allow-scripts";pyF.src="/py-run.html";pyF.style.display="none";document.body.appendChild(pyF);
pyF.onload=()=>pyF.contentWindow.postMessage({code:txt},"*")}else pyF.contentWindow.postMessage({code:txt},"*");
let tm=setTimeout(()=>end(L("انتهت مهلة التحميل","Load timed out")),45000);
const end=t=>{clearTimeout(tm);removeEventListener("message",on);out.textContent=t||L("(لا ناتج)","(no output)");b.disabled=false;pyBusy=0};
const on=ev=>{if(!pyF||ev.source!==pyF.contentWindow)return;const d=ev.data||{};
if(d.t==="ready"){out.textContent=L("جارٍ التشغيل…","Running…");clearTimeout(tm);
tm=setTimeout(()=>{pyF.remove();pyF=null;end(L("انتهت مهلة التشغيل (10 ثوانٍ)","Run timed out (10s)"))},10000)}
else if(d.t==="done")end(String(d.out||"").slice(0,20000))};
addEventListener("message",on)},true);
})();
