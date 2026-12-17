
(function(){
var el=document.getElementById("madaMaint");if(!el||typeof madaSb==="undefined")return;
var g=function(i){return document.getElementById(i)},FLAG="mada_maint_adm";
var M={enabled:false,message_ar:"",message_en:"",eta:null},isAdmin=false,known=false,hasSess=false,adminLogin=false,tm=0,busy=false;
try{adminLogin=sessionStorage.getItem(FLAG)==="1"}catch(e){}
var X={ar:{t:"المنصة تحت الصيانة",p:"نعمل على تحسين التجربة وسنعود قريبًا.",b:"إعادة المحاولة",chk:"جارٍ التحقق…",still:"الصيانة لا تزال مفعّلة",soon:"على وشك الانتهاء…",adm:"دخول الإدارة",d:"يوم",h:"ساعة",m:"دقيقة",s:"ثانية"},en:{t:"We’re under maintenance",p:"We’re improving the experience and will be back soon.",b:"Try again",chk:"Checking…",still:"Maintenance is still on",soon:"Almost done…",adm:"Admin sign in",d:"days",h:"hours",m:"min",s:"sec"}};
function lg(){return (document.documentElement.lang||"ar").slice(0,2)==="en"?"en":"ar"}
function pad(n){return n<10?"0"+n:""+n}
function tick(){var c=g("mmC"),e=g("mmE"),t=M.eta?Date.parse(M.eta):NaN,x=X[lg()];
 if(!t||isNaN(t)){c.hidden=true;e.hidden=true;return}
 var l=t-Date.now();
 if(l<=0){c.hidden=true;e.hidden=false;e.textContent=x.soon;return}
 e.hidden=true;c.hidden=false;var s=Math.floor(l/1000);
 g("mmD").textContent=Math.floor(s/86400);g("mmH").textContent=pad(Math.floor(s%86400/3600));g("mmM").textContent=pad(Math.floor(s%3600/60));g("mmSe").textContent=pad(s%60)}
function render(){
 var x=X[lg()],on=!!M.enabled&&!isAdmin&&!adminLogin&&(known||!hasSess);
 var h=document.documentElement;h.classList.toggle("maint-on",on);
 ["app","madaAuthModal"].forEach(function(i){var n=g(i);if(n){if(on)n.setAttribute("inert","");else n.removeAttribute("inert")}});
 var nv=document.querySelector("nav");if(nv){if(on)nv.setAttribute("inert","");else nv.removeAttribute("inert")}
 clearInterval(tm);
 if(el.hidden===on)el.hidden=!on;
 if(!on)return;
 el.setAttribute("dir",lg()==="ar"?"rtl":"ltr");
 var L=g("mmL");if(!L.firstChild&&window.MLOGO)L.innerHTML=window.MLOGO("run");
 g("mmT").textContent=x.t;
 g("mmP").textContent=(lg()==="ar"?(M.message_ar||M.message_en):(M.message_en||M.message_ar))||x.p;
 g("mmB").textContent=x.b;g("mmA").textContent=x.adm;g("mmA").hidden=hasSess;
 [].forEach.call(el.querySelectorAll("[data-u]"),function(u){u.textContent=x[u.getAttribute("data-u")]});
 tick();tm=setInterval(tick,1000)}
function apply(v){if(!v||typeof v!=="object")return;M={enabled:v.enabled===true,message_ar:v.message_ar||"",message_en:v.message_en||"",eta:v.eta||null};render()}
function load(){return madaSb.from("app_settings").select("value").eq("key","maintenance").maybeSingle().then(function(r){if(r&&r.data&&r.data.value)apply(r.data.value);return true},function(){return false})}
function role(){return madaSb.auth.getSession().then(function(r){var s=r&&r.data&&r.data.session;hasSess=!!s;if(!s){isAdmin=false;known=true;adminLogin=adminLogin&&false;try{sessionStorage.removeItem(FLAG)}catch(e){}render();return}
 return madaSb.rpc("my_admin_role").then(function(q){isAdmin=!!(q&&q.data);known=true;if(!isAdmin){adminLogin=false;try{sessionStorage.removeItem(FLAG)}catch(e){}}render()},function(){isAdmin=false;known=true;render()})},function(){known=true;render()})}
g("mmB").addEventListener("click",function(){if(busy)return;busy=true;var b=this,s=g("mmS");b.disabled=true;s.textContent=X[lg()].chk;load().then(function(){busy=false;b.disabled=false;s.textContent=M.enabled?X[lg()].still:"";setTimeout(function(){s.textContent=""},3000)})});
g("mmA").addEventListener("click",function(){adminLogin=true;try{sessionStorage.setItem(FLAG,"1")}catch(e){}render()});
madaSb.auth.onAuthStateChange(function(){setTimeout(role,0)});
try{madaSb.channel("mada-maint").on("postgres_changes",{event:"*",schema:"public",table:"app_settings",filter:"key=eq.maintenance"},function(p){if(p&&p.new&&p.new.value)apply(p.new.value);else load()}).subscribe()}catch(e){}
setInterval(function(){if(!document.hidden)load()},60000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)load()});
addEventListener("online",load);
new MutationObserver(function(){if(M.enabled)render()}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
role().then(load)
})();
