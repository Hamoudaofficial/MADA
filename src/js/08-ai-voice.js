
(()=>{
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const TTS="speechSynthesis" in window&&"SpeechSynthesisUtterance" in window;
const Z={st:"idle",fin:"",last:"",spoken:0,q:0,gen:0,nsp:0,msg:""};
const T=L,need=()=>madaCurrentUser?0:(toast(T("سجّل الدخول لاستخدام MADA AI.","Sign in to use MADA AI.")),1),busy=()=>window.madaAiCtl&&madaAiCtl.busy();
const ar=()=>/^ar/i.test(navigator.language||"")?navigator.language:"ar-SA";
const other=()=>/^ar/i.test(navigator.language||"")?"en-US":(navigator.language||"en-US");
const muted=()=>!!madaPrefs.aimute;
const rl=()=>Z.lang||(S.lang==="ar"?ar():(navigator.language||"en-US"));
const dl=t=>{const a=(t.match(/[\u0600-\u06FF]/g)||[]).length,l=(t.match(/[A-Za-z]/g)||[]).length;return !a&&!l?null:a>=l?ar():other()};
const clean=t=>String(t||"").replace(/```[\s\S]*?(```|$)/g," ").replace(/`([^`]*)`/g,"$1").replace(/\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/https?:\/\/\S+/g," ").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu," ").replace(/[*#_>~|]+/g," ").replace(/\s+/g," ").trim();
let VS=[];const lv=()=>{try{VS=speechSynthesis.getVoices()}catch(e){}};if(TTS)speechSynthesis.onvoiceschanged=lv;
const MR=/\b(male|man|shakir|hamed|naayf|rami|omar|jamal|david|guy)\b|رجل|ذكر/i,FR=/\b(female|woman|salma|zariyah|hoda|fatima|laila)\b|أنثى|امرأة/i;
function vf(lang){if(!VS.length)lv();const lg=lang.toLowerCase();let best=null,bs=-999;for(const v of VS){const vl=(v.lang||"").toLowerCase();if(vl.startsWith(lg.slice(0,2))){const n=(v.name+" "+v.voiceURI).toLowerCase(),s=(vl===lg?30:10)+(vl==="ar-eg"?25:0)+(MR.test(n)?100:0)-(FR.test(n)?100:0);if(s>bs){bs=s;best=v}}}return best?{v:best,p:bs>=100?.92:bs<0?.8:.86}:null}
const MIC='<svg class="ai-s" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const XI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const micLabel=()=>Z.st==="listening"?T("إيقاف التسجيل وإرسال","Stop recording and send"):Z.st==="speaking"||Z.st==="thinking"?T("مقاطعة الرد والتحدث","Interrupt and speak"):T("اضغط للتحدث","Tap to speak");
const STAT={idle:["اضغط الميكروفون للتحدث","Tap the mic to speak"],listening:["أستمع إليك…","Listening…"],thinking:["يفكّر…","Thinking…"],speaking:["يتحدّث… اضغط للمقاطعة","Speaking… tap to interrupt"]};
const inp=()=>window.madaAiCtl&&madaAiCtl.input();
function paint(){
 const m=document.getElementById("aiMic");
 if(m){m.dataset.s=Z.st;m.setAttribute("aria-pressed",String(Z.st==="listening"));m.setAttribute("aria-label",micLabel())}
 const sp=Z.st==="speaking",v=document.querySelector("#aiVs [data-ai-voice]"),s=document.querySelector("#aiVs [data-ai-vstop]");
 if(v)v.hidden=sp;if(s)s.hidden=!sp;
}
function opaint(){
 const d=Z.ov;if(!d)return;d.dataset.s=Z.st;const q=s=>d.querySelector(s);
 q(".aiv-st").textContent=Z.msg||T(STAT[Z.st][0],STAT[Z.st][1]);
 const mic=q(".aiv-mic");mic.setAttribute("aria-pressed",String(Z.st==="listening"));mic.setAttribute("aria-label",micLabel());
 q("[data-aiv=vstop]").hidden=Z.st!=="speaking";
 const want=Z.st==="thinking"?"listening":Z.st;d.querySelectorAll(".aiv-av").forEach(v=>{const on=v.dataset.av===want;v.classList.toggle("on",on);if(on||(Z.st==="thinking"&&v.dataset.av==="speaking"))v.play().catch(()=>{});else v.pause()});
 const mu=q("[data-aiv=mute]");mu.setAttribute("aria-pressed",String(muted()));
 mu.querySelector(".t").textContent=muted()?T("تشغيل الصوت","Unmute"):T("كتم الصوت","Mute");
}
const set=s=>{Z.st=s;paint();opaint()};
function cap(t){
 if(Z.ov)Z.ov.querySelector(".aiv-cap").textContent=t||"";
 else if(Z.st==="listening"){const i=inp();if(i){i.value=t||"";i.dispatchEvent(new Event("input",{bubbles:true}))}}
}
const MSG={"not-allowed":["تم رفض إذن الميكروفون. فعّله من إعدادات المتصفح أو اكتب رسالتك.","Microphone access was denied. Enable it in your browser settings or type your message."],"audio-capture":["لم أجد ميكروفونًا. اكتب رسالتك بدلًا من ذلك.","No microphone found. Type your message instead."],network:["تعذّر الاتصال بخدمة التعرّف على الصوت. حاول مجددًا أو اكتب رسالتك.","Couldn’t reach speech recognition. Try again or type your message."],unsupported:["متصفحك لا يدعم المحادثة الصوتية. يمكنك كتابة رسالتك.","Your browser doesn’t support voice chat. You can type your message."]};
MSG["service-not-allowed"]=MSG["not-allowed"];
function notice(code){
 const m=MSG[code]||["تعذّر التعرّف على الصوت. حاول مجددًا أو اكتب رسالتك.","Couldn’t recognize speech. Try again or type your message."];
 Z.auto=false;set("idle");
 if(Z.full){Z.msg=T(m[0],m[1]);opaint()}else{toast(T(m[0],m[1]));const i=inp();if(i)i.focus()}
}
function nospeech(){
 Z.nsp++;
 if(Z.full&&Z.auto&&Z.nsp<2){begin();return}
 set("idle");const m=T("لم أسمع شيئًا. اضغط الميكروفون وحاول مجددًا.","I didn’t catch that. Tap the mic and try again.");
 if(Z.full){Z.msg=m;opaint()}else toast(m);
}
function unlock(){if(!TTS||Z.unl||muted())return;Z.unl=true;try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u)}catch(e){}}
function stopSpeech(){Z.gen++;Z.q=0;clearTimeout(Z.tm);if(TTS){try{speechSynthesis.cancel()}catch(e){}}}
const halt=()=>{stopSpeech();Z.reading=false;Z.bot=null;Z.done=false};
const dropRec=()=>{if(Z.rec){Z.drop=true;try{Z.rec.abort()}catch(e){}Z.rec=null}};
function begin(){
 let r;try{r=new SR()}catch(e){return notice("unsupported")}Z.rec=r;Z.fin="";Z.last="";Z.err=null;Z.drop=false;Z.msg="";r.lang=rl();r.interimResults=true;r.continuous=false;r.maxAlternatives=1;r.onresult=ev=>{let f="",i="";for(let k=0;k<ev.results.length;k++){const x=ev.results[k];if(x.isFinal)f+=x[0].transcript;else i+=x[0].transcript}Z.fin=f;Z.last=f+i;Z.nsp=0;cap(Z.last)};r.onerror=ev=>{Z.err=(ev&&ev.error)||"error"};r.onend=()=>{if(Z.rec!==r)return;Z.rec=null;const er=Z.err;Z.err=null;if(Z.drop){Z.drop=false;if(Z.st==="listening")set("idle");return}const tx=(Z.fin||Z.last||"").trim();if(tx){submit(tx);return}if(er&&er!=="no-speech"&&er!=="aborted")return notice(er);nospeech();};try{r.start();set("listening")}catch(e){Z.rec=null;notice("error")}
}
function listen(){
 if(need())return;if(!SR)return notice("unsupported");if(Z.rec||Z.st==="listening")return;unlock();stopSpeech();begin();
}
function submit(tx){
 Z.lang=dl(tx)||Z.lang;Z.nsp=0;cap(tx);const i=inp();if(i&&!Z.full){i.value="";i.dispatchEvent(new Event("input",{bubbles:true}))}if(!window.madaAiSend)return notice("error");stopSpeech();Z.reading=true;Z.bot=null;Z.spoken=0;Z.done=false;set("thinking");Promise.resolve(madaAiSend(tx)).finally(()=>{if(Z.st==="thinking"&&!Z.bot){Z.reading=false;set("idle")}});
}
function finishTurn(){
 Z.reading=false;Z.bot=null;Z.done=false;Z.spoken=0;Z.q=0;set("idle");if(Z.full&&Z.auto&&madaCurrentUser)listen();
}
function speak(raw){
 const t=clean(raw);if(!t)return;const u=new SpeechSynthesisUtterance(t);u.lang=dl(t)||rl();u.rate=.97;u.pitch=.86;const p=vf(u.lang);if(p){u.voice=p.v;u.lang=p.v.lang||u.lang;u.pitch=p.p}const g=Z.gen;u.onstart=()=>{if(g===Z.gen&&Z.reading)set("speaking")};const fin=()=>{if(g!==Z.gen)return;Z.q--;if(Z.q<=0){Z.q=0;if(Z.done)finishTurn();else if(Z.reading)Z.tm=setTimeout(()=>{if(Z.reading&&!Z.q)set("thinking")},900)}};u.onend=fin;u.onerror=fin;Z.q++;speechSynthesis.speak(u);
}
function flush(b,final){
 const raw=b.text;let from=Z.spoken;for(;;){const rest=raw.slice(from);let end=-1;if(final)end=rest.length;else{const re=/[.!?؟۔…]+["'”)\]]*(\s|$)|\n/g;let m;while((m=re.exec(rest))){if(m.index+m[0].length>=(from?75:28)){end=m.index+m[0].length;break}}}if(end<=0)break;if(!final&&((raw.slice(0,from+end).match(/```/g)||[]).length%2))break;const piece=rest.slice(0,end);from+=end;speak(piece);if(final)break;}Z.spoken=from;
}
const capBot=b=>{if(Z.full)cap(clean(b.text).slice(-220))};
function onDelta(b){
 if(!Z.reading)return;if(Z.bot!==b){Z.bot=b;Z.spoken=0}capBot(b);if(TTS&&!muted())flush(b,false);
}
function onDone(b){
 if(!Z.reading)return;Z.bot=b;Z.done=true;capBot(b);if(b.err||/^\(.*\)$/.test(b.text||"")||!TTS||muted()){finishTurn();return}flush(b,true);if(Z.q===0)finishTurn();
}
function interrupt(){
 halt();if(busy())madaAiCtl.abort();set("idle");listen();
}
function micPress(){
 if(need())return;if(Z.st==="listening"&&Z.rec){try{Z.rec.stop()}catch(e){}return}if(Z.st==="speaking"||Z.st==="thinking"||busy()){interrupt();return}listen();
}
function build(){
 const d=document.createElement("div");d.id="aiVoice";d.className="aiv";d.dataset.s="idle";
 d.role="dialog";d.ariaModal="true";d.ariaLabel=T("محادثة صوتية مع MADA AI","Voice chat with MADA AI");
 const C=madaAiChip,ty=T("اكتب رسالتك…","Type your message…");
 d.innerHTML='<div class="aiv-frame">'+["idle","listening","speaking"].map(s=>'<video class="aiv-av" data-av="'+s+'" src="/assets/avatar/'+s+'.mp4" poster="/assets/avatar/poster.jpg" muted loop playsinline preload="auto" aria-hidden="true"></video>').join("")+'</div><p class="aiv-st" role="status" aria-live="polite"></p><p class="aiv-cap" dir="auto"></p><div class="aiv-act"><button class="aiv-b aiv-mic" data-aiv="mic">'+MIC+'</button><button class="aiv-b aiv-end" data-aiv="end" aria-label="'+esc(T("إنهاء المحادثة الصوتية","End voice chat"))+'">'+XI+'</button></div><form class="aiv-ty" hidden><input dir="auto" maxlength="8000" aria-label="'+ty+'" placeholder="'+ty+'"><button class="aiv-b" aria-label="'+esc(T("إرسال","Send"))+'"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></form><div class="aiv-alt">'+C.html("write",T("اكتب بدلًا من ذلك","Type instead"),'data-aiv="type" aria-expanded="false"')+C.html("listen",T("كتم الصوت","Mute"),'data-aiv="mute" aria-pressed="false"')+C.html("stop",T("إيقاف الصوت","Stop voice"),'data-aiv="vstop" hidden')+'</div>';
 return d;
}
function openFull(){
 if(need())return;if(Z.ov)return;Z.prev=document.activeElement;Z.full=true;Z.auto=true;Z.msg="";Z.ov=build();document.body.appendChild(Z.ov);set(Z.st==="listening"?"listening":"idle");if(muted())cap(T("الصوت مكتوم — الردود نص فقط.","Muted — replies as text only."));Z.ov.querySelector(".aiv-end").focus();listen();
}
function end(){
 dropRec();halt();Z.auto=false;Z.full=false;Z.msg="";if(Z.ov){Z.ov.remove();Z.ov=null;if(Z.prev&&Z.prev.isConnected)Z.prev.focus()}set("idle");
}
document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-ai-mic],[data-ai-voice],[data-ai-vstop],[data-aiv]");if(!b)return;
 const a=b.dataset.aiv;
 if(b.hasAttribute("data-ai-mic")||a==="mic")micPress();
 else if(b.hasAttribute("data-ai-voice"))openFull();
 else if(b.hasAttribute("data-ai-vstop")||a==="vstop"){halt();Z.auto=false;set("idle")}
 else if(a==="mute"){madaPrefs={...madaPrefs,aimute:!muted()};madaSb.auth.updateUser({data:{prefs:madaPrefs}});if(muted()){halt();if(Z.st==="speaking")set("idle")}opaint()}
 else if(a==="end")end();
 else if(a==="type"){const f=Z.ov.querySelector(".aiv-ty");f.hidden=!f.hidden;b.ariaExpanded=String(!f.hidden);if(f.hidden){Z.auto=true;if(Z.st==="idle"&&SR)listen()}else{Z.auto=false;dropRec();if(Z.st==="listening")set("idle");unlock();f.querySelector("input").focus()}}
});
document.addEventListener("submit",e=>{
 const f=e.target;if(!f.classList.contains("aiv-ty"))return;e.preventDefault();
 const i=f.querySelector("input"),tx=i.value.trim();if(!tx||busy())return;
 i.value="";unlock();submit(tx);
});
document.addEventListener("keydown",e=>{
 if(!Z.ov)return;
 if(e.key==="Escape"){e.preventDefault();end();return}
 if(e.key==="Tab"){const f=[...Z.ov.querySelectorAll("button,input")].filter(x=>!x.closest("[hidden]"));if(!f.length)return;const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
});
const quiet=()=>{dropRec();if(Z.reading||Z.q)stopSpeech();if(Z.ov)Z.ov.querySelectorAll(".aiv-av").forEach(v=>v.pause())};
addEventListener("pagehide",quiet);
document.addEventListener("visibilitychange",()=>{if(document.hidden)quiet()});
window.madaAiVoice={
 mic:()=>'<button id="aiMic" class="ai-btn ai-mic" data-ai-mic data-s="'+Z.st+'" aria-pressed="'+(Z.st==="listening")+'" aria-label="'+esc(micLabel())+'">'+MIC+'</button>',
 row:()=>{const sp=Z.st==="speaking",C=madaAiChip,v=T("محادثة صوتية","Voice chat"),t=T("إيقاف الصوت","Stop voice");return '<div class="ai-vs" id="aiVs">'+C.html("voice",v,'data-ai-voice aria-label="'+esc(v)+'"'+(sp?" hidden":""))+C.html("stop",t,'data-ai-vstop aria-label="'+esc(t)+'"'+(sp?"":" hidden"))+'</div>'},
 delta:onDelta,done:onDone,end};
})();
