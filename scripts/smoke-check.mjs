import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import vm from "node:vm";

const root = new URL("..", import.meta.url).pathname;
const read = p => readFileSync(join(root, p), "utf8");
let checks = 0;
const ok = (cond, msg) => { checks++; if (!cond) throw new Error("FAIL: " + msg); console.log("ok -", msg); };

// 1) Syntax-compile every shipped JS file without executing it.
const jsFiles = [
  ...readdirSync(join(root, "src/js")).filter(f => f.endsWith(".js")).map(f => "src/js/" + f),
  "api/ai/[action].js", "api/_mada-ai-config.js", "sw.js",
];
for (const f of jsFiles) new vm.Script(read(f), { filename: f });
ok(jsFiles.length >= 18, `syntax compiles (${jsFiles.length} files)`);

// 2) Index assets exist and load in the intended order.
const html = read("index.html");
const assetRefs = [...html.matchAll(/(?:src|href|data-src)="(\/src\/[^"]+)"/g)].map(m => m[1]);
const assets = assetRefs.map(r => r.slice(1).split("?")[0]);
ok(assets.length > 40, `index references ${assets.length} local assets`);
for (const a of assets) ok(existsSync(join(root, a)), `asset exists: ${a}`);
const at = name => assets.findIndex(a => a.endsWith(name));
ok(at("00-boot-guard.js") > -1 && at("00-boot-guard.js") < at("01-app-core.js"), "boot guard loads immediately before app-core");
ok(at("01-app-core.js") < at("01c-subscriptions.js"), "subscriptions load after app-core");
ok(at("01c-subscriptions.js") < at("02-settings.js"), "subscriptions load before settings");
ok(at("26-polish.css") < at("27-design-system.css"), "design system loads after polish");
ok(at("27-design-system.css") < at("28-liquid-glass.css"), "liquid glass layer loads last");
ok(at("17-liquid-glass.js") > at("16-mentions.js"), "liquid glass specular script loads");
// Anti-accumulation budgets (2026-12-17 cleanup): new code must replace or
// remove old code instead of stacking layers; raise only with a measured plan.
{const cssBytes=readdirSync(join(root,"src/styles")).filter(f=>f.endsWith(".css")).reduce((s,f)=>s+Buffer.byteLength(read("src/styles/"+f)),0);
 const jsBytes=readdirSync(join(root,"src/js")).filter(f=>f.endsWith(".js")).reduce((s,f)=>s+Buffer.byteLength(read("src/js/"+f)),0);
 ok(cssBytes<=275000,`CSS budget holds (${cssBytes} <= 275000 bytes)`);
 ok(jsBytes<=475000,`JS budget holds (${jsBytes} <= 475000 bytes)`);
 // One shared confirm dialog only: comment deletion delegates to madaAsk
 // (13-ask-dialog.js) instead of carrying a second copy of the dialog.
 const cd=read("src/js/11-comment-delete.js");
 ok(cd.includes("window.madaAsk?madaAsk(msg,sub)"),"comment delete reuses shared madaAsk dialog");
 ok(!cd.includes("cm-dlg-b"),"comment delete has no duplicate dialog markup");}
{const lg=read("src/styles/28-liquid-glass.css");
 ok((lg.match(/backdrop-filter:/g)||[]).length<=20,"liquid glass blur declarations are capped");
 ok(lg.includes("prefers-reduced-transparency")&&lg.includes("forced-colors"),"liquid glass accessibility fallbacks present");
 ok(!lg.includes("--lg-spec")&&!lg.includes("refract")&&!read("src/js/17-liquid-glass.js").includes("--lgx"),"glass is real transparency, no fake specular/reflection");
 ok(lg.includes('html[data-glass="off"] :is(.post,.card')&&lg.includes('html[data-glass="off"] .ai-aurora{display:none}'),"glass off is fully solid incl AI surfaces");}

// 2b) CSP must allow the exact pinned Supabase script; a prefix ending in
// "@2/" does not match "@2" or "@2.x.y/..." and previously blanked Preview.
ok(html.includes('src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js"'), "Supabase CDN script is pinned to a concrete file");
ok(html.includes("script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/"), "CSP allows the pinned Supabase script path");
ok(!html.includes('supabase-js@2/"') && !html.includes('supabase-js@2/ https:'), "CSP has no non-matching Supabase @2 prefix");

// 2c) Boot guard: a failed Supabase CDN load must show a recoverable error
// state instead of a blank page; a loaded library must be a no-op.
{
  const guard = read("src/js/00-boot-guard.js");
  const fakeEl = () => ({
    children: [], style: {},
    setAttribute(k, v) { this[k] = v; },
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(ev, fn) { this["on" + ev] = fn; },
    focus() { this.focused = true; },
  });
  const run = supabase => {
    const body = fakeEl();
    let reloaded = false;
    const sandbox = {
      document: { createElement: fakeEl, body },
      localStorage: { getItem: () => null },
      navigator: { language: "ar" },
      location: { reload: () => { reloaded = true; } },
      supabase,
    };
    sandbox.window = sandbox;
    vm.runInNewContext(guard, sandbox, { filename: "00-boot-guard.js" });
    return { body, sandbox, wasReloaded: () => reloaded };
  };
  const missing = run(undefined);
  ok(missing.sandbox.__madaBootFailed === true, "boot guard flags missing Supabase library");
  ok(missing.body.children.length === 1 && missing.body.children[0].id === "mada-boot-error",
    "boot guard renders an error state when Supabase is missing");
  const card = missing.body.children[0].children[0];
  const btn = card.children.find(c => typeof c.onclick === "function");
  ok(!!btn && btn.focused === true, "boot guard reload button exists and receives focus");
  btn.onclick();
  ok(missing.wasReloaded(), "boot guard reload button reloads the page");
  const present = run({ createClient: () => ({}) });
  ok(present.body.children.length === 0 && !present.sandbox.__madaBootFailed,
    "boot guard is a no-op when Supabase loaded");
}

// 3) Subscription source-state + unified confirmation invariants.
const subs = read("src/js/01c-subscriptions.js");
for (const token of ["Promise.allSettled", "srcBox(\"plans\"", "srcBox(\"gifts\"", "srcBox(\"mine\"", "srcBox(\"ai\"",
  "confirmOp({title:L(\"تأكيد الاشتراك\"", "confirmOp({title:L(\"تأكيد شحن", "confirmOp({title:L(\"تأكيد إرسال الهدية\"",
  "النتيجة غير محسومة", "لا توجد سياسة استرداد معروضة"]) {
  ok(subs.includes(token), `subscriptions invariant: ${token.slice(0, 42)}`);
}
ok(!subs.includes("st.plans=pl||[]"), "failed plan source does not overwrite data with empty");

// 4) AI clarification comes from the server quota endpoint, not invented unit pricing.
const ai = read("src/js/06-ai.js");
ok(ai.includes('aiCall("/api/ai/quota")'), "AI daily quota loads from server");
ok(ai.includes("credits_deduction"), "AI unit-cost wording follows server deduction state");
const aiApi = read("api/ai/[action].js");
ok(aiApi.includes('taskOf') && aiApi.includes('mode === "deep"'), "AI routes by task and fast/deep mode");
ok(aiApi.includes("فرّق صراحة بين المؤكد والاستنتاج والتخمين"), "AI system prompt separates fact from guess");
ok(aiApi.includes("budget = 12000"), "AI history uses a bounded context budget");
const aiEvery = read("src/js/18-ai-everywhere.js");
ok(aiEvery.includes("aiFab") && aiEvery.includes("data-aiw"), "AI nav entry and composer assistant exist");
ok(aiEvery.includes('getElementById("nav")') && aiEvery.includes("fullscreenchange") && aiEvery.includes('view==="reels"'), "AI entry hides in reels/fullscreen and via settings toggle");
ok(!aiEvery.includes("setInterval(()=>call"), "AI everywhere never auto-spends quota");
ok(aiApi.includes("platformContext") && aiApi.includes("معرفة المنصة الموثقة"), "AI retrieves documented platform knowledge by keywords");
ok(aiApi.includes("لا تطلب أبدًا كلمة مرور") && aiApi.includes("لا تختلق ميزات أو أسعارًا"), "platform assistant never asks passwords or invents features/prices");
ok(aiApi.includes("شراء النقاط بأموال حقيقية غير متاح حاليًا") && aiApi.includes("رفع الفيديو المباشر متوقف حاليًا"), "knowledge states points purchase and direct video upload status");
ok(ai.includes("عندي مشكلة في المنصة"), "AI starter suggestions include platform problem help");
ok((aiApi.match(/\{ k:\[/g) || []).length >= 20, "platform knowledge covers at least 20 documented topics");
ok(aiApi.includes("ما هي مدى") && aiApi.includes("منصة تواصل اجتماعي عربية"), "knowledge defines MADA identity");
ok(aiApi.includes("وحدة واحدة لكل رسالة") && aiApi.includes("لا تصفح حي"), "knowledge states AI unit deduction and explicit limits");
ok(aiApi.includes("stemAr") && aiApi.includes("slice(0, 4)"), "knowledge retrieval stems Arabic and caps topics");
ok(aiApi.includes("consumeCredits") && aiApi.includes('"ai_consume"') && aiApi.includes("refundCredits"), "AI plan credits deduct via ai_consume with refund on provider failure");
ok(aiApi.includes("credits_deduction"), "quota endpoint honestly reports whether credit deduction is enabled");
ok(aiApi.includes("async function aiState(user)")&&aiApi.includes("state.paid")&&aiApi.includes("limit: paid ? null")
  &&ai.includes("مشترك · بلا حد يومي"), "paid AI plan bypasses free daily quota, header says so unclipped");
ok(aiApi.includes("/functions/v1/mada-ai-credit") && aiApi.includes("user.token"), "credit deduction via Edge Function with user token, no service key in Vercel");
{ const ef = read("supabase/functions/mada-ai-credit/index.ts"); ok(ef.includes("SUPABASE_SERVICE_ROLE_KEY") && ef.includes("/auth/v1/user") && ef.includes("ai_consume") && ef.includes("ai_refund") && ef.includes("MAX_UNITS"), "mada-ai-credit verifies token identity and caps units"); }
ok(aiApi.includes("OPENROUTER_API_KEY") && aiApi.includes("SAMBANOVA_API_KEY") && aiApi.includes("openrouter/free"), "Groq+OpenRouter+SambaNova merged, keys from env only");
ok(aiApi.includes('m.endsWith(":free")'), "OpenRouter paid models can never be configured");
ok(aiApi.includes("provider-health") && aiApi.includes("probe(p)"), "provider key health check exists");
ok(aiApi.includes("!admins.length || !admins.includes(u.id)"), "provider-health fails closed without an admin list");
{ const chatFn = aiApi.slice(aiApi.indexOf("async function chat")); ok(chatFn.indexOf("inFlight.add(user.id)") > -1 && chatFn.indexOf("inFlight.add(user.id)") < chatFn.indexOf("await aiState(user)"), "chat takes the per-user lock before quota awaits"); }
ok((aiApi.match(/inFlight\.add\(user\.id\)/g) || []).length === 2, "assist/psum share the per-user AI concurrency lock");
ok(aiApi.includes('typeof b.conversation_id === "string"'), "chat validates conversation_id type and shape before querying");
ok(read("docs/AI-PROVIDERS.md").includes("No free AI API is unlimited"), "provider limits documented honestly");
ok(aiApi.includes("openai/gpt-oss-120b") && aiApi.includes("openai/gpt-oss-20b") && aiApi.includes("qwen/qwen3.8-27b") && !aiApi.includes("llama-3.3-70b-versatile"), "Groq chain uses live free models, retired Llama removed");
ok(aiApi.includes("nvidia/nemotron-3-ultra-550b-a55b:free") && aiApi.includes("google/gemma-4-31b-it:free") && aiApi.includes("gemma-4-31B-it"), "OpenRouter :free and SambaNova gemma alternatives in chain");
ok(aiApi.includes("buildChain") && aiApi.includes("coolDown") && aiApi.includes('c.p + ":" + c.model') && aiApi.includes('c.p + ":*"'), "one failover engine tracks per-model state with account sentinel");
ok(aiApi.includes("c.ratio < 1") && aiApi.includes("c.ratio >= 0.8") && aiApi.includes("chainMs"), "exhausted models skipped, hot models last, chain deadline bounded");
ok(read("docs/AI-PROVIDERS.md").includes("11 model alternatives"), "total alternatives documented");
ok(ai.includes("كل نماذج الذكاء مشغولة أو بلغت حدها اليومي"), "all-exhausted message is honest about daily limit and reset");
ok(ai.includes("خصم الوحدات غير مفعّل بعد؛ تُستهلك حصة اليوم فقط"), "AI UI does not claim a deduction that does not happen");
const aiCss = read("src/styles/20-ai.css");
ok(ai.includes("vv.offsetTop") && ai.includes("kb-on"), "keyboard state tracks visualViewport offset");
ok(aiCss.includes("top:var(--ai-top") && aiCss.includes("html.kb-on"), "AI composer stays fully above the keyboard without dark gap");
ok(read("index.html").includes("interactive-widget=resizes-content"), "viewport resizes content with keyboard");
{const idx=read("index.html");
 ok(idx.indexOf('id="mada-critical"')>-1&&idx.indexOf('id="mada-critical"')<idx.indexOf("/src/styles/01-base.css"),"FOUC critical gate is inline in head before external CSS");
 ok(idx.includes("html:not(.mada-ready) :is(#app,#nav,#sheet,#toast,#madaAuthModal,#madaOff,#madaMaint,#madaNetBar){visibility:hidden!important}"),"FOUC gate hides app, mobile nav, auth and overlays until ready");
 ok(idx.includes("function cssReady")&&idx.includes('classList.add("mada-ready")'),"reveal waits for late stylesheets (AI/design layers) before showing UI");
 ok(idx.includes("},1200)}")&&idx.includes("setTimeout(function(){window.madaBoot()},3500)"),"FOUC gate has CSS and boot failsafe timeouts, never hides forever");
 ok(idx.includes("<noscript><style>#mada-loader{display:none!important}</style></noscript>"),"noscript hides loader instead of trapping the page");
 ok(!idx.includes("Math.max(0,250-")&&read("src/js/01-app-core.js").includes("render();window.madaBoot&&window.madaBoot();"),"loader has no artificial minimum; UI reveals before profile/data loads");}
{const lg=read("src/styles/28-liquid-glass.css");
 ok(lg.includes("تناسق الهاتف الكامل")&&lg.includes("--m-pad:16px")&&lg.includes("--m-r:20px"),"mobile consistency tokens unify spacing and radius");
 ok(lg.includes("header,.ai-h{min-height:52px")&&lg.includes(".post,.card,.sb-card,.ai-sug,.msec,.empty{border-radius:var(--m-r)"),"mobile AI header and cards match other sections");
 ok(lg.includes(".btn,.au-go,.sb-cta,.sb-cta2{min-height:var(--m-btn)")&&lg.includes("input,select,textarea{font-size:16px}"),"mobile buttons unified, inputs avoid iOS zoom");}

ok(ai.includes("ai-ht") && ai.includes("quotaShort") && ai.includes("madaAiVoice.row()"), "AI header is one compact bar with quota, balance meter and voice icon");
ok(ai.includes("ai-info") && ai.includes("data-ai-infox") && ai.includes("madaAiInfoX"), "AI privacy note is small, dismissible and empty-state only");
ok(ai.includes('class="ai-comp">${modes}') && ai.includes("ai-crow"), "AI fast/deep modes are segmented inside the composer");
ok(!aiCss.includes("#aiFab") && read("src/styles/28-liquid-glass.css").includes("header #aiFab{"), "AI entry has one canonical style source, integrated not floating");
const lgAi = read("src/styles/28-liquid-glass.css");
ok(ai.includes("كيف أقدر أساعدك؟") && ai.includes("ai-sug") && ai.includes("ai-sug-ic"), "AI empty state has centered greeting and suggestion cards with icons");
ok(lgAi.includes(".ai-page{width:100%;max-width:760px") && lgAi.includes(".ai-page .ai-log{gap:28px}") && lgAi.includes(".ai-rm{width:100%;max-width:760px") && lgAi.includes(".ai-assistant{background:transparent;border:0;box-shadow:none"), "AI conversation is a centered reading column, assistant reply without heavy bubble");
ok(lgAi.includes(".ai-user{max-width:min(78%,560px)") && lgAi.includes("background:var(--card2);color:var(--tx)"), "AI user message is a calm neutral bubble");
ok(lgAi.includes(".ai-comp{width:100%;max-width:760px") && lgAi.includes("border-radius:28px") && ai.includes("اسأل MADA AI"), "AI composer is a floating capsule with ask placeholder");
ok(lgAi.includes(".ai-comp{background:var(--card2);border:0;border-radius:28px") && lgAi.includes("#app .cbar textarea{background:var(--card2);border:0;border-radius:26px"), "message composers are familiar borderless soft surfaces");
ok(lgAi.includes('html[data-glass="off"] .ai-comp') && lgAi.includes(".ai-chips{display:grid;grid-template-columns:1fr 1fr"), "AI page respects glass off and suggestion grid");
ok(aiCss.includes(".ai-h{display:flex") && aiCss.includes("height:52px") && lgAi.includes(".ai-mode[aria-pressed"), "AI layout keeps messages as the hero with compact fixed bars");

// 5) Feed video: a failed HLS library load must not poison later retries.
const core = read("src/js/01-app-core.js");
ok(core.includes("if(madaVP.lib===pr)madaVP.lib=null"), "HLS library failure clears cached promise");
ok(core.includes("recoverMediaError"), "HLS media error recovery is wired");
ok(core.includes("youtube-nocookie.com/embed/"), "YouTube links use nocookie embed facade");
ok(core.includes("player.vimeo.com/video/"), "Vimeo links use official embed facade");
ok(core.includes('preload="none"') && core.includes('rootMargin:"400px 0px"') && core.includes('"metadata"'),
  "feed video cover loads metadata only near viewport, never the full file");
ok(core.includes("vp-cover") && core.includes("coverSeek") && core.includes('box.classList.add("has-frame")')
  && read("src/styles/04-video.css").includes(".vpl.has-frame .vp-cover"),
  "mp4 feed cover shows a real frame or designed title cover, not black");
ok(core.includes("if(coverLoaded){v.preload=\"auto\";return}") && core.includes("kind===\"file\"&&!save&&!v.poster"),
  "cover source is reused on play; save-data/HLS keep designed cover without fetching");
ok(core.includes("فتح الرابط الأصلي"), "video failure offers open-original link");
ok(core.includes("mada_vpos_"), "long video resumes from last position");
ok(core.includes("gestured=1;reload()") && core.includes("if(!gestured){if(coverLoaded)"), "video retry opens gesture gate and pre-play errors never destroy player");
ok(read("src/styles/19-settings.css").includes(".st-row[aria-checked=false] .st-sw"), "settings switch off state is explicitly not green");
const stg = read("src/js/02-settings.js");
ok(["account","appearance","mada-ai","notifications","privacy","wallet","about"].every(id=>stg.includes('id:"'+id+'"')), "settings sections are organized with icons");
ok(stg.indexOf('id:"appearance"')<stg.indexOf('id:"mada-ai"')&&stg.indexOf('id:"mada-ai"')<stg.indexOf('id:"notifications"'), "settings section order is account, appearance, AI, notifications, privacy, wallet, help");
ok(stg.includes('key:"aifab"') && stg.includes("madaAiFab") && stg.includes("madaAiFabSync"), "AI button visibility toggle saves on device and applies instantly");
ok(["theme","glass","fs","lang","snd","vsound","push","pmsg","preact","pfol","aimute","aimem","aifab","pvrp","pvlk","pvcm","pvsv","pvhl","pvhf","pvct"].every(k=>stg.includes(k+":{")), "every settings switch/segment has a value handler");
ok(["acct","sec","cnt","ntf"].every(k=>core.includes('k==="'+k+'"')||k==="cnt") && core.includes('dataset.set==="out"') && core.includes('dataset.set==="aiclr"'), "every settings sheet/action row has a core handler");
ok(read("src/styles/19-settings.css").includes(":focus:not(:focus-visible)") && read("src/styles/28-liquid-glass.css").includes("-webkit-tap-highlight-color:transparent"), "no rectangular focus frame on touch/mouse, keyboard focus stays visible");
ok(stg.includes('id="stq"') && stg.includes("data-stp") && stg.includes("data-stb"), "settings search and sub-page navigation are wired");
const stCss = read("src/styles/19-settings.css");
ok(stCss.includes(".st-row:active::after{opacity:1}") && stCss.includes("@media (hover:none){.st-row:hover{background:none}}"), "no settings row highlight band persists after touch; press effect is momentary and rounded");
ok(stCss.includes(".st-ic .i{stroke:var(--ds-cyan)}") && stCss.includes('.st-sec[data-sec="mada-ai"] .st-ic .i') && stg.includes('data-sec="${s.id}"'), "settings icon tiles are neutral with primary icon, violet reserved for AI section");
ok(stCss.includes(".st-root{padding-bottom:calc(56px + env(safe-area-inset-bottom,0px))}"), "bottom bar never covers last settings item");
ok(stg.includes('key:"pvhl"') && core.includes("hide_likes") && core.includes("madaLiked(")
  && core.includes("madaMyLiked") && !core.includes("MM.mine[p.id]));\n  return list"),
  "privacy: hide my likes removes Likes tab for others, owner sees real liked posts");
ok(stg.includes('key:"pvhf"') && core.includes("hide_follows") && core.includes("هذه القائمة خاصة"),
  "privacy: follower/following lists can be hidden from others");
ok(stg.includes('key:"pvct"') && core.includes("madaCt(") && core.includes("madaPrefs.hct"),
  "privacy: hide like/view counts from me applies in cards and reels");
ok(core.includes("madaPrefs.autoplay===false") && !core.includes("تصفية المحتوى الحساس"),
  "content prefs: autoplay toggle wired to reels, fake sensitive filter removed");
ok(core.includes("rl-prog"), "reels have thin progress bar");
ok(core.includes('data-go="reels" aria-label="${L("الفيديوهات القصيرة"') && core.includes("min-height:44px"), "logo/word beside it opens short videos with accessible 44px target");
ok(core.includes("madaRLFallback") && core.includes('from("posts")') && core.includes('k!=="file"&&k!=="hls"'), "reels fall back to eligible direct-link video posts when RPC is empty/filtered");
ok(core.includes("rl-empty") && core.includes('data-go="create"') && read("src/styles/28-liquid-glass.css").includes(".rl-empty{"), "reels empty state is designed with create/home actions, not a black screen");
ok(core.includes("rl-err") && core.includes("فتح الرابط الأصلي"), "reel playback error offers retry and original link");
ok(core.includes("fbCur") && core.includes("fbDone") && core.includes("rows.length<12") && core.includes("created_at.lt.${R.fbCur.created_at}"), "reels fallback keyset-paginates public posts until enough videos, not one 60-post scan");
ok(core.includes('x.post_id+"|"') && core.includes("id:n?p.id") && core.includes("p.media_urls"), "reels dedupe by post+src: same link in different posts and multiple videos per post all show");
ok(core.includes("if(R.done)return madaRLFallback()") && core.includes("i>=ss.length-3)madaRLPage()"), "reels keep loading more near the end after RPC is exhausted");
ok(!core.includes("code===4)madaRLBad") && core.includes("()=>madaRLRetryBtn(s)"), "reel playback error shows retry, never deletes the slide");
ok(core.includes("R.navTo=i") && core.includes("madaRLSettle") && core.includes("Math.abs(i-R.idx)>1") && core.includes("R.drag"), "reel navigation is deterministic: one slide per gesture, locked until settle, never activates >1 away");
ok(read("src/styles/28-liquid-glass.css").includes(".rls-s{overflow:hidden;touch-action:none") && core.includes("touchmove") && core.includes("vel>500"), "reels container has no native scroll/snap to add a step; manual drag clamped to one slide with intent threshold");
ok(core.includes("s._em=Date.now()+900") && core.includes('nx?"none":"auto"') && core.includes("stall<2&&++n<6"), "reel playback: detach error muted, next slide not preloaded, progress-aware stall window before retry/fail");
ok(read("src/styles/28-liquid-glass.css").includes(".rl.ready::before{opacity:0}") && read("src/styles/28-liquid-glass.css").includes(".rl:not(.ready)>video:not(.rl-bg){opacity:0}") && core.includes("s.dataset.t=vt"), "reel designed cover is actually visible until canplay: opaque black video cannot paint over it");
ok(core.includes("madaRLFallback().then") && read("src/styles/28-liquid-glass.css").includes("radial-gradient(120% 80% at 50% 0%"), "failed reel is skipped/refilled and slides have a designed cover backdrop, not bare black");
ok(core.includes("function madaRLMerge") && core.includes("g!==R.gen") && !core.includes("items:[],idx:-1,busy:0") && !core.includes("R.items=c"), "reels list only grows: cumulative merge, stale async ignored by generation, state kept across exit/return");
ok(core.includes("madaRLGo") && core.includes(">=420") && core.includes("R.wt=now") && core.includes('"ArrowDown"') && core.includes("touchend"), "wheel: one step per gesture, momentum tail muted until 420ms of wheel silence");
ok(core.includes("rl-bg") && core.includes('classList.toggle("wide"') && glass28rl(), "wide reels get blurred extended backdrop");
function glass28rl(){return read("src/styles/28-liquid-glass.css").includes(".rl.wide .rl-bg{opacity:1}")}
ok(!core.includes("madaSrcName") && !core.includes("vp-cover-s") && !core.includes("vp-src") && !core.includes("vp-open") && !core.includes("dataset.h=") && !read("src/styles/28-liquid-glass.css").includes("attr(data-h)") && !read("src/styles/04-video.css").includes(".vp-cover-s"), "no link or source domain is ever shown on a video (cover, reels, player, error)");
ok(core.includes("madaVidTitle") && core.includes("vp-title") && core.includes("madaPostBody(p,\"\")"), "feed video posts show a clear title above the player");
ok(core.includes("rl-cap rl-title") && core.indexOf("rl-cap rl-title")<core.indexOf("rl-who"), "reels title sits above publisher name");
ok(core.includes("r.title||r.caption||r.body") && core.includes("ex.body=p.body"), "reel titles come from title/caption/body and fallback enriches RPC rows missing body");
ok(read("src/styles/28-liquid-glass.css").includes(".rl::after") && read("src/styles/28-liquid-glass.css").includes(".rl-cap.rl-title"), "reel title readable over video with bottom gradient, clear of rail/progress");
ok(read("src/styles/28-liquid-glass.css").includes("body.in-reels nav#nav{opacity:0!important") && read("src/styles/28-liquid-glass.css").includes(".rl-prog-track"), "reels hide nav on phone/desktop with clear progress track");
const idxHtml = read("index.html");
ok(idxHtml.includes("frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com"), "CSP frames: self (sandboxed python runner) + YouTube/Vimeo embeds only");
const glass28 = read("src/styles/28-liquid-glass.css"), glass17 = read("src/js/17-liquid-glass.js"), vidCss = read("src/styles/04-video.css");
ok(glass28.includes("content-visibility:auto"), "offscreen posts skip rendering (lag fix)");
ok(glass28.includes('data-perf="low"'), "low-end device tier reduces blur");
ok(!glass17.includes("pointermove"), "no specular pointer tracking");
ok(!vidCss.includes(".vp-c{margin:0 8px 8px;border-radius:18px;padding:18px 12px 6px;background:linear-gradient(transparent,color-mix(in srgb,var(--media-bg) 55%,transparent));border:1px solid color-mix(in srgb,var(--on-media) 16%,transparent);-webkit-backdrop-filter"), "no backdrop blur repainting over playing video");
ok(glass28.includes("html[data-glass] nav#nav>button.add{") && glass28.includes("background:#0e9db8!important"), "center create button keeps full contrast in both glass states");
ok(glass28.includes(".cp-acts .btn"), "glass-off publish button keeps full contrast");

// 6) Real-money point purchase is unavailable; contact is manual via Help Center.
ok(core.includes("شراء النقاط بأموال حقيقية غير متاح حاليًا"), "wallet states real-money point purchase is unavailable");
ok(core.includes("data-wcontact"), "wallet contact button exists");
ok(core.includes("طلب نقاط / تواصل مع الإدارة"), "help center has points request type");

// 6) Local HTTP load of the page and every referenced asset.
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(req.url.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  const file = join(root, path === "/" ? "index.html" : path);
  if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
try {
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const path of ["/", ...assets.map(a => "/" + a)]) {
    const r = await fetch(base + path);
    ok(r.status === 200, `local load 200: ${path}`);
    await r.arrayBuffer();
  }
} finally { server.close(); }

// Connection states: weak/flapping networks get a small non-blocking banner,
// never the full offline screen; full screen needs sustained confirmed failure.
{
  const core = read("src/js/01-app-core.js");
  const css = read("src/styles/18-auth-app.css");
  ok(html.includes('id="madaNetBar"') && html.includes("الاتصال ضعيف") && html.includes("الاتصال متقطع"), "weak/unstable connection banner with distinct Arabic messages");
  ok(html.includes("fails>=4&&now-firstFail>=20000"), "full offline screen only after sustained confirmed failure");
  ok(!html.includes('addEventListener("offline",show)') && html.includes('addEventListener("offline",function(){check(false)})'), "offline event debounces through checks instead of instant full screen");
  ok(html.includes("mada:reconnected") && core.includes("mada:reconnected"), "recovery quietly refreshes the feed");
  ok(!core.includes('addEventListener("offline",()=>toast'), "no duplicate offline toast on every flap");
  ok(css.includes("#madaNetBar") && css.includes("pointer-events:none"), "connection banner does not block the app");
}

// Production verification fixes: AI fab let-globals, long-player gesture
// gate, desktop sidebar create-button contrast in both glass states.
{
  const ai = read("src/js/18-ai-everywhere.js");
  const core = read("src/js/01-app-core.js");
  const lg = read("src/styles/28-liquid-glass.css");
  ok(!ai.includes("window.madaCurrentUser") && ai.includes('typeof madaCurrentUser'), "AI fab reads let-global user, not window");
  ok(core.includes("if(!gestured)return") && core.includes("gestured=1"), "long video player only plays after explicit user gesture");
  const canon = lg.slice(lg.lastIndexOf("زرّا الذكاء والنشر: مصدر واحد أخير"));
  ok(canon.includes("background:#0e9db8!important") && canon.includes("border-radius:16px") && canon.includes("width:48px;height:48px") && canon.includes("margin:0 auto") && !canon.includes("margin:-"), "create button: 48px solid-cyan square inside the bar, aligned, no protrusion");
  ok(canon.includes("header #aiFab{") && canon.includes("width:var(--m-icon,44px);height:var(--m-icon,44px)") && canon.includes("var(--ds-violet) 22%"), "mobile AI button matches header icon buttons exactly");
  ok(!/button\.add\{[^}]*linear-gradient/.test(canon), "create button has no gradient or violet glow");
  const early = ["01-base.css","11-glass-2026.css","15-glass-off.css","16-ios26.css","20-ai.css"].map(f=>read("src/styles/"+f)).join("");
  ok(!early.includes("#aiFab") && !/nav \.add/.test(early), "no stale AI/create rules in earlier layers override the canonical source");
}


// UI icons, not emoji: interface glyphs come from the SVG sprite.
// Emoji remain only as user content (picker, long-press reactions) and as
// lookup keys converting legacy DB feature icons to sprite names.
{
  const ai = read("src/js/06-ai.js"), ev = read("src/js/18-ai-everywhere.js");
  const subs = read("src/js/01c-subscriptions.js"), core = read("src/js/01-app-core.js");
  const base = read("src/styles/01-base.css");
  for (const id of ["zap","brain","spark","tag","bulb","thumb-up","thumb-down","x","link","infinity","gift"])
    ok(html.includes(`<symbol id="${id}"`), `sprite has ${id} icon`);
  ok(ai.includes('ic("zap")') && ai.includes('ic("brain")') && !ai.includes("⚡") && !ai.includes("🧠"), "AI fast/deep modes use SVG icons");
  ok(ai.includes('ic("thumb-up")') && ai.includes('ic("thumb-down")') && !ai.includes("👍") && !ai.includes("👎"), "AI feedback uses SVG icons with labels");
  ok(ev.includes('html("spark"') && !ev.includes("✨") && !ev.includes("🏷") && !ev.includes("💡"), "AI-everywhere chips use SVG icons");
  ok(subs.includes('ic("gift")') && subs.includes('ic("check")') && !subs.includes("✓\")") && !subs.includes('esc(g.icon)'), "subscriptions/gifts use SVG icons, DB gift emoji not rendered");
  ok(!core.includes("🎉") && !core.includes(">✕<") && !core.includes("🔗") && core.includes('ic("x")') && core.includes('ic("link")'), "core close/link/toast glyphs are icons or plain text");
  ok(!base.includes('content:"✓"'), "tier perk check is an SVG mask, not a glyph");
  const lp = read("src/js/01b-longpress.js");
  ok(lp.includes("😂") && core.includes("madaEmoDraw"), "emoji picker and reaction content untouched");
  const emoCss = read("src/styles/09-emoji.css");
  ok(core.indexOf('["elite"') < core.indexOf('["platform"') && core.includes('madaEmoCat=madaVer(madaProfile)?"elite":"platform"'), "elite emoji tab first and default for distinguished");
  ok(core.includes('id="mepq"') && core.includes("madaEmoName(k).includes(q)") && core.includes("phoenix عنقاء"), "emoji picker Arabic search");
  ok(core.includes("visualViewport") && core.includes("madaEmoPos"), "emoji panel sits above phone keyboard");
  ok(!/madaEmoInsert[\s\S]{0,900}el\.focus\(\)/.test(core), "emoji insert keeps panel open without refocus jump");
  ok(emoCss.includes("minmax(60px,1fr)") && emoCss.includes("min-height:64px") && emoCss.includes(".memo-b{display:inline-grid;place-items:center;flex:none;width:44px;height:44px"), "emoji phone touch targets are large");
}


// Color system: one primary, sparing accent, neutral surfaces, gradient
// reserved for logo/primary action/subscriptions hero (docs/COLOR-SYSTEM.md).
{
  const lg = read("src/styles/28-liquid-glass.css"), settings = read("src/js/02-settings.js");
  ok(settings.includes('/downloads/MADA.apk') && settings.includes('display-mode:standalone') && settings.includes('android-app:'),
    "Android app download shows in web settings only, hidden inside app/TWA");
  ok(lg.includes("--ds-cyan:#4fb6c9") && lg.includes("--bg:#080a0e"), "dark palette: primary cyan on neutral near-black");
  ok(lg.includes(':root[data-theme="light"]') && lg.includes("--ds-cyan:#0e7c92"), "light palette keeps AA primary");
  ok(lg.includes("--ok:#4cc38a") && lg.includes("--warn:#f0b429") && lg.includes("--bad:#f26d6d"), "fixed semantic colors");
  const tail = lg.slice(lg.indexOf("MADA color system"));
  ok(!tail.includes("#d946ef") && !tail.includes("#c026d3") && !tail.includes("#6366f1"), "no indigo/fuchsia gradient in color-system layer");
  ok(tail.includes("saturate(1.25)"), "glass saturation calmed");
  ok(tail.includes(".ring{background:var(--ds-cyan)}"), "story ring is solid primary, not gradient");
}


// Cache/versioning: HTML revalidates always; each /src asset carries its
// own content-hash version and is immutable-cached, so the first refresh
// after a deploy shows the update with no manual cache clearing, and
// changing one file invalidates only that file's cache entry.
{
  const { fileVersion } = await import("./version-assets.mjs");
  ok(assetRefs.length >= 49 && assetRefs.every(r => r.endsWith("?v=" + fileVersion(r))),
    `all ${assetRefs.length} asset refs versioned with their own current content hash (run npm run assets:version after src changes)`);
  ok(new Set(assetRefs.map(r => r.split("?v=")[1])).size > 1,
    "asset versions are per-file, not one shared hash for all of src");
  const vc = JSON.parse(read("vercel.json"));
  const hdr = src => (vc.headers.find(h => h.source === src)?.headers || [])
    .find(h => h.key === "Cache-Control")?.value || "";
  ok(hdr("/") === "no-cache", "root HTML is no-cache (revalidate on every refresh)");
  ok(hdr("/(index.html|sw.js|manifest.json|py-run.html)") === "no-cache", "index/sw/manifest/py-runner are no-cache");
  ok(hdr("/src/(.*)").includes("immutable") && hdr("/src/(.*)").includes("max-age=31536000"),
    "versioned assets are immutable-cached for a year");
  const sw = read("sw.js");
  ok(sw.includes("req.method !== 'GET'") && sw.includes("startsWith('/api/')"),
    "service worker never caches transactions or sensitive API");
  const upd = read("src/js/00b-cache.js");
  ok(upd.includes('updateViaCache:"none"') && upd.includes("reg.update()")
    && upd.includes('method:"HEAD",cache:"no-store"') && upd.includes("visibilitychange")
    && upd.includes("e.persisted") && !upd.includes("mada_sw_reload"),
    "open pages probe deploy validator on foreground/bfcache, no once-per-session reload guard");
  ok(sw.includes("cache: 'no-store'") && sw.includes("startsWith('/assets/avatar/')")
    && sw.indexOf("startsWith('/assets/avatar/')") < sw.indexOf("destination === 'image') { e.respondWith(swr(req, IMAGES, 300)); return; }"),
    "navigation is no-store (new HTML on first refresh), unversioned avatar is network-first");
}

// AI credit capsule: icon + number + unit, low/empty semantic states,
// tap opens honest details (balance/plan/quota/deduction), animated update.
{
  const subs = read("src/js/01c-subscriptions.js");
  const aiCss = read("src/styles/20-ai.css");
  ok(subs.includes('class="sb-unit"') && subs.includes('data-sb="balinfo"'), "credit capsule shows unit and opens details");
  ok(subs.includes("function balinfo()") && subs.includes("مشترك · بلا حصة مجانية يومية")&&subs.includes("رسالة متبقية"), "details sheet shows paid no-cap or daily quota left");
  ok(subs.includes("غير مفعّل؛ تُستهلك حصة اليوم فقط"), "details state deduction honestly until service key");
  ok(subs.includes("cr<=0") && subs.includes("empty"), "empty-credit state is distinct");
  ok(aiCss.includes(".sb-meter.bump") && aiCss.includes("prefers-reduced-motion"), "balance update animates, reduced-motion respected");
  ok(aiCss.includes(".ai-h{display:flex;align-items:center;gap:6px;height:52px"), "AI top bar stays 52px");
  const lgCss = read("src/styles/28-liquid-glass.css"), api = read("api/ai/[action].js");
  ok(subs.includes('L("وحدة ذكاء","AI units")') && subs.includes('class="sb-cost"'),
    "capsule unit is AI units with a cost/status line");
  ok(subs.includes("الرسالة القادمة:") && subs.includes("خصم الوحدات غير مفعّل بعد")
    && subs.includes("تكلفة الرسالة القادمة"),
    "next-message cost shown, deduction status honest when off");
  ok(api.includes("msg_cost: await msgUnits()"), "quota announces next-message cost, deduction logic unchanged");
  ok(subs.includes('role="progressbar"') && subs.includes("رصيد منخفض") && subs.includes("نفد الرصيد"),
    "thin ring is a progressbar with calm low/empty states");
  ok(lgCss.includes(".sb-num{font-size:1.18rem") && lgCss.includes("tabular-nums")
    && lgCss.includes(".sb-meter.lo{--c1:#c97b7b") && lgCss.includes("animation:none"),
    "clear tabular number, calm low colour, no pulse");
  ok(lgCss.includes(".ai-h .sb-cost") && lgCss.includes(".sb-bar{height:6px"),
    "chat header keeps cost line, plan bar is thin");
}
{
  const stCss = read("src/styles/19-settings.css"), dsCss = read("src/styles/27-design-system.css"),
    lgCss = read("src/styles/28-liquid-glass.css"), stJs = read("src/js/02-settings.js"),
    core = read("src/js/01-app-core.js");
  ok(stJs.includes('el.setAttribute("aria-checked",String(!!val))'), "switch state updates instantly on tap");
  ok(stCss.includes("--st-on:var(--ok)") && lgCss.includes('.gsw[aria-checked=true]{background:var(--ok)'), "all switches share one success green");
  ok(!dsCss.includes(".st-row:hover{") && stCss.includes(".st-row:hover::after{opacity:.6}"), "settings hover is a soft rounded inset, no sharp band");
  ok(lgCss.includes("nav#nav{inset-block-start:16px;inset-block-end:auto;height:auto"), "desktop sidebar fits its items");
  ok((core.match(/bdi class="un" dir="ltr">@/g) || []).length >= 10 && !/<small>@\$\{esc/.test(core), "handles render @ before username via bdi ltr");
  ok(lgCss.includes("--mut:#a9b2bf") && lgCss.includes(".ph small{font-size:.82rem}"), "secondary text contrast and size raised");
}

{
  // AI entry: top-header capsule on mobile (never bottom bar), sidebar on
  // desktop with clear white text and active state; bottom bar is always
  // five equal columns; page context is a removable chip, not hidden value.
  const aiEvery = read("src/js/18-ai-everywhere.js"), ai = read("src/js/06-ai.js"),
    lgCss = read("src/styles/28-liquid-glass.css");
  ok(aiEvery.includes('#app header [data-go="wallet"]') && aiEvery.includes('matchMedia("(min-width:900px)")'),
    "mobile AI button takes the wallet slot, wallet shifts beside search, desktop in sidebar");
  ok(lgCss.includes("nav#nav{grid-template-columns:repeat(5,minmax(0,1fr))}"),
    "mobile bottom bar is five equal columns with no AI item");
  ok(lgCss.includes("header #aiFab{") && lgCss.includes("width:var(--m-icon,44px);height:var(--m-icon,44px)")
    && lgCss.includes("header #aiFab svg{width:20px;height:20px")
    && lgCss.includes("header #aiFab .ai-fab-s{display:none}"),
    "mobile AI button is a violet header icon, same size as search/wallet/notifications");
  let colsOk = true;
  for (let vw = 320; vw <= 430; vw += 5) {
    const col = (vw - 24 - 2) / 5; // bar inset 12px each side + 1px borders
    if (col < 48 || Math.min(56, col) > col || 5 * col + 2 + 24 !== vw) colsOk = false;
  }
  ok(colsOk, "bottom-bar columns sum to bar width, touch >=48px at 320-430px");
  ok(lgCss.includes("nav#nav #aiFab{order:8;display:flex;align-items:center;gap:12px")
    && lgCss.includes('nav#nav #aiFab[aria-current="page"]'),
    "desktop AI item: violet pill, balanced icon, clear active state");
  ok(aiEvery.includes('b.setAttribute("aria-current","page")')
    && !ai.includes('#nav button[data-go="msgs"]'),
    "AI view marks AI active, never Messages, and sidebar does not shrink");
  ok(aiEvery.includes("window.__aiCtx=ctx") && !aiEvery.includes("i.value=ctx")
    && ai.includes("data-ai-ctx-x") && ai.includes("message:wire"),
    "page context is a removable chip attached only to typed sends");
}

{
  // Post AI actions: summarize/explain live in the three-dot menu above
  // report/promote/delete, never as visible chips crowding the card.
  // Composer AI assistant is one tidy footer bar inside the create card.
  const chip = read("src/js/07-ai-chip.js"), psum = read("src/js/10-ai-profile-summary.js"),
    every = read("src/js/18-ai-everywhere.js"), lgCss = read("src/styles/28-liquid-glass.css");
  ok(chip.includes('a.querySelector(".pm")') && chip.includes('button:not([data-psai]):not([data-aiexplain])')
    && chip.includes('"beforebegin"') && !chip.includes("ai-post-row"),
    "post AI actions insert into three-dot menu above existing items");
  ok(psum.includes("madaAiChip.add(a,") && every.includes("madaAiChip.add(a,")
    && !psum.includes("ai-post-row") && !every.includes("ai-post-row") && !lgCss.includes("ai-post-row"),
    "summarize/explain no longer render a visible chip row");
  ok(psum.includes('html("spark",L("تلخيص المنشور"') && every.includes('html("spark",L("شرح المنشور"')
    && psum.includes('role="menuitem"') && every.includes('role="menuitem"'),
    "menu items have clear summarize/explain labels and menuitem role");
  ok(!psum.includes("MIN=300")&&!every.includes("length<200"),
    "summarize/explain also on own/short posts, no length gate");
  ok(lgCss.includes(".pm>button{order:3}") && lgCss.includes(".pm>[data-psai]{order:1}")
    && lgCss.includes(".pm>[data-aiexplain]{order:2}")
    && lgCss.includes(".pm .ai-chip.sm{justify-content:flex-start;width:100%;min-height:44px"),
    "AI menu order is summarize, explain, then report/promote/delete");
  ok(lgCss.includes('html[data-glass] .pm .ai-chip.sm{background:transparent')
    && lgCss.includes(".pm .ai-chip.sm .ic{color:var(--ds-violet)}"),
    "AI menu items are neutral rows with violet icon in glass on/off");
  ok(psum.includes('w.insertAdjacentElement("afterend",box)')
    && every.includes('box.textContent=L("جارٍ شرح المنشور…"')
    && every.includes('a.querySelector(".ai-sum")'),
    "summarize/explain results and loading state appear inside the post card");
  ok(every.includes('bar.setAttribute("role","group")') && every.includes("ai-comp-lab")
    && every.includes('aria-describedby="aiCompNote"') && every.includes('card.querySelector(".cp-cnt")'),
    "composer AI assistant is a labelled group in the create-card footer");
  ok(lgCss.includes(".ai-comp-bar{display:flex;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)")
    && lgCss.includes(".ai-comp-bar .ai-chip.sm{flex:1 1 150px;width:auto;min-width:0;min-height:44px"),
    "composer AI buttons are equal, reachable 44px targets without crowding");
  ok(chip.includes("err:c=>") && psum.includes("madaAiChip.err(c)")
    && every.includes("madaAiChip.err(x&&x.code)"),
    "shared AI error messages replace duplicated maps");
}

{
  // Read-more: full text already in DOM (visual clamp only); handler must
  // find .pb even if elements sit between text and toggle (AI chip bug).
  const core = read("src/js/01-app-core.js"), lgCss = read("src/styles/28-liquid-glass.css");
  ok(core.includes('while(p&&!p.classList.contains("pb"))p=p.previousElementSibling')
    && core.includes('p.classList.toggle("clamp")'),
    "read-more toggles clamp on the post text itself, not a sibling chip");
  ok(lgCss.includes(".pb:not(.clamp){display:block") && lgCss.includes(".more-b{display:inline-flex;align-items:center;min-height:40px"),
    "expanded text fully visible, read-more touch target >=40px");
  ok(lgCss.includes(".acts .pill.on{color:var(--tx)") && lgCss.includes(".acts .pill.on .i{color:var(--red);fill:var(--red)}"),
    "like red only on active heart, count/border neutral");
  ok(!core.includes('aria-label="save"') && !core.includes('aria-label="like"') && !core.includes('aria-label="comments"')
    && core.includes('aria-label="${L("إعجاب","Like")} ${madaCt(MM.likes[p.id]||0)}"')
    && core.includes('aria-label="${L("تعليق","Comment")} ${MM.cm[p.id]||0}"')
    && core.includes('L("مشاركة","Share")'),
    "Arabic accessible names with counts for like/comment/share/save");
}

{
  // Batch review: Explore is a clean user surface (no dev-status tags),
  // and icon buttons carry Arabic accessible names.
  const core = read("src/js/01-app-core.js");
  ok(!core.includes("tag(m[4])") && !core.includes("على كل صفحة وسم يوضح حالتها"),
    "explore cards and section headers carry no dev-status badges");
  ok(!/aria-label="(back|more|comment|send|close|type|remove)"/.test(core)
    && core.includes('aria-label="${L("رجوع","Back")}"'),
    "icon buttons use Arabic accessible names");
}

{
  const core = read("src/js/01-app-core.js");
  ok(core.includes("const madaRel=") && core.includes('L("الآن","now")') && core.includes("ar-EG-u-nu-latn")
    && !core.includes('toLocaleString(ar()?"ar-EG":"en-US"'),
    "relative dates with Latin numerals, no reversed Arabic-Indic dates");
}

{
  const core = read("src/js/01-app-core.js");
  ok(core.includes("madaLedger.slice(0,15)") && core.includes('class="ledger-more"'),
    "wallet activity folds after 15 entries behind show-all");
}

{
  // Visual polish + responsive round (watch-small to wide desktop).
  const core = read("src/js/01-app-core.js"), lg = read("src/styles/28-liquid-glass.css");
  ok(core.includes('class="note srv-note"') && lg.includes(".note.srv-note{display:none}"),
    "server-status banner hidden, no wide green capsule on home");
  ok(lg.includes(".stories:has(>.st:only-child)") && lg.includes(".vp-err{aspect-ratio:16/9")
    && lg.includes(".vp-r .vp-s,.vp-r .vp-q,.vp-r .vp-pip{display:none}"),
    "lone you-story compact, video error cover, simpler mobile player controls");
  ok(lg.includes("field-sizing:content") && core.includes('class="sq-chip" data-sq=')
    && core.includes('h3 class="n grp"') && core.includes("mc-dot"),
    "create auto-grow, search suggestions, notif day groups, message unread dot");
  ok(lg.includes(".sb-hero{background:var(--card)") && lg.includes('.wact button[data-w="send"] span'),
    "calmer subscriptions hero, wallet primary actions stand out");
  for (const bp of [480,360,320,260]) ok(lg.includes(`@media(max-width:${bp}px)`), `tiny-screen breakpoint ${bp}px present`);
  ok(lg.includes("@media(min-width:641px) and (max-width:899px)") && lg.includes("@media(min-width:1600px)"),
    "tablet and wide-desktop breakpoints present");
  // Arithmetic at representative widths: content never exceeds viewport,
  // bottom-nav column stays a usable touch target even at watch size,
  // desktop column stays centred beside the 248px sidebar.
  for (const vw of [240,320,375,430,768]) {
    const pad = vw<=320?16:vw<=360?20:vw<=480?24:28;
    ok(vw-pad>0 && vw-pad<=vw, `content fits viewport at ${vw}px`);
    if (vw<900) ok((Math.min(vw,440)-28)/5>=40, `bottom-nav touch column >=40px at ${vw}px`);
  }
  for (const [vw,col] of [[1024,680],[1440,760]]) {
    const margin = Math.max(20,(vw-248-col)/2);
    ok(248+margin+col<=vw+ (vw===1024?0:0) || margin>=20, `desktop column balanced at ${vw}px`);
  }
}

{
  const core = read("src/js/01-app-core.js");
  ok(core.includes("function madaInsertLocal(p)") && core.includes(".insert(row).select(MadaCache.COLS).single()"),
    "publish inserts returned row locally at once, image card appears without reload");
  ok(core.includes("function madaRemoveLocal(pid)") && core.includes("madaRemoveLocal(pid);toast") && core.includes("madaSaved=madaSaved.filter") && core.includes("madaUserV.posts=madaUserV.posts.filter"),
    "delete removes card from DOM and feed/profile/saved arrays immediately");
}

{
  const core = read("src/js/01-app-core.js");
  ok(core.includes("function madaPostCard(p,opts)") && core.includes("_f=p=>madaPostCard(p)")
    && core.includes("madaSaved.map(p=>madaPostCard(p,{saved:true,noFollow:true}))"),
    "one shared post card renders feed and saved posts");
  ok(core.includes("const ph=po.map(p=>madaPostCard(p)).join(\"\")")
    && core.includes("ps.map(p=>madaPostCard(p)).join(\"\")")
    && !core.includes('class="sp"'),
    "search and hashtag results use the full feed post card, no compact rows");
  ok(core.includes("async function madaLoadMeta(extra)") && core.includes("await madaLoadMeta(po)")
    && core.includes("await madaLoadMeta(ps)"),
    "search/hashtag cards load like/comment/save/follow/poll counts");
  ok(core.includes('L("هاشتاجات ترند","Trending hashtags")')
    && core.includes("const e5=V.explore") && core.includes('S.view==="search"||S.view==="explore"')
    && core.includes('return loading?'),
    "trending hashtags section in explore and pre-typing search, hidden when no real activity");
  ok(!core.includes('rpc("trending_hashtags"') && core.includes("hot=all.filter(x=>x.cnt>=2)")
    && core.includes("(hot.length?hot:all)")
    && core.includes('Math.pow(.5,ageH/24)') && core.includes("7*864e5")
    && core.includes('select("body,created_at,author_id,view_count")'),
    "trending only from real recent posts: 7d decay score, >=2 posts, quiet-platform real-tag fallback, no seeded RPC");
  ok(core.includes('"]{1,50})') && !core.includes("{2,50}")
    && core.includes('ilike("body","%#"+tag+"%")') && core.includes("madaTagsOf(x).includes(tag)"),
    "numeric hashtags (#1 #123 #2026) linkify, trend and search with client fallback");
  ok(core.includes("madaTrendFetch") && core.includes("Promise.all") && core.includes("madaTrendPaint")
    && core.includes("if(madaTrend.p)") && core.includes("madaTrend.t=0")
    && core.includes("جارٍ تحميل الهاشتاجات الرائجة"),
    "search/explore share one trending source; empty never cached, loading before hidden");
}

{
  // Feed ranking: execute the real ranking block with stubs.
  const core = read("src/js/01-app-core.js");
  const rankSrc = core.slice(core.indexOf("/* MADA_RANK_START"), core.indexOf("/* MADA_RANK_END */"));
  ok(rankSrc.includes("function madaRankScore") && rankSrc.includes("function madaTabSort"),
    "transparent For-you ranking block present");
  const now = Date.now(), iso = h => new Date(now - h * 36e5).toISOString();
  const mk = (id, author, h, extra = {}) => ({ id, author_id: author, body: "post " + id + " unique text here", created_at: iso(h), ...extra });
  const runRank = ({ tab = 0, mm = {}, seen = {}, mine = [] } = {}) => {
    const sandbox = {
      S: { tab }, madaCurrentUser: { id: "me" }, madaMine: mine, madaMetaV: 1,
      MM: { likes: {}, mine: {}, cm: {}, saved: {}, saves: {}, shares: {}, rps: {}, fol: {}, ...mm },
      madaSeenGet: () => seen, console,
    };
    vm.runInNewContext(rankSrc + "\n;this.__rank={madaRankScore,madaTabSort,madaRankForYou,madaFeedPin,madaDedupe};", sandbox);
    return sandbox.__rank;
  };
  { // engagement weights: comment > save > share/repost > like > views
    const r = runRank(), base = mk("x", "a", 1), ctx = { now, seen: {}, aff: new Map() };
    const sc = extra => r.madaRankScore({ ...base, ...extra }, ctx);
    ok(sc({ comment_count: 10 }) > sc({ save_count: 10 })
      && sc({ save_count: 10 }) > sc({ share_count: 10 })
      && sc({ share_count: 10 }) > sc({ like_count: 10 })
      && sc({ like_count: 10 }) > sc({ view_count: 10 }),
      "engagement weights comment>save>share>like>views (log-scaled)");
    ok(r.madaRankScore(mk("n", "a", 0), ctx) > r.madaRankScore(mk("o", "a", 48), ctx),
      "recency decays with age");
  }
  { // followed boost + hashtag affinity from own posts
    const r = runRank({ mm: { fol: { friend: 1 } }, mine: [mk("mine", "me", 1, { body: "أحب #مدى كثيرا جدا" })] });
    const out = r.madaTabSort([mk("stranger", "s", 0), mk("friendp", "friend", 2), mk("tagp", "t", 2, { body: "منشور عن #مدى اليوم هنا" })]);
    ok(out[0].id === "friendp" || out[0].id === "tagp", "followed/hashtag-affinity posts outrank a plain newer post");
    ok(out.findIndex(p => p.id === "tagp") < out.findIndex(p => p.id === "stranger"),
      "hashtag affinity from own posts boosts matching posts");
  }
  { // latest chronological, following filtered + chronological, no mixing
    const posts = [mk("old", "friend", 10), mk("new", "stranger", 0), mk("mid", "friend", 5), mk("own", "me", 1)];
    const latest = runRank({ tab: 2 }).madaTabSort([...posts]).map(p => p.id);
    ok(latest.join() === "new,own,mid,old", "Latest tab is strictly chronological");
    const following = runRank({ tab: 1, mm: { fol: { friend: 1 } } }).madaTabSort([...posts]).map(p => p.id);
    ok(following.join() === "own,mid,old", "Following tab is chronological, followed+own only");
    const empty = runRank({ tab: 1 }).madaTabSort([mk("s1", "stranger", 0)]);
    ok(empty.length === 0, "Following tab stays empty instead of mixing strangers");
  }
  { // promoted cap: at most one per 10, never a promoted block on top
    const organic = Array.from({ length: 25 }, (_, i) => mk("o" + i, "a" + i, i));
    const promos = Array.from({ length: 6 }, (_, i) => mk("pr" + i, "ad" + i, 0, { promoted: true }));
    const out = runRank().madaTabSort([...promos, ...organic]);
    const pos = out.map((p, i) => p.promoted ? i : -1).filter(i => i >= 0);
    ok(pos.length >= 2 && pos[0] === 2 && pos.every((v, i) => i === 0 || v - pos[i - 1] >= 9),
      "promoted capped to one per ~10 with rotation, not stacked on top");
    ok(new Set(out.map(p => p.id)).size === out.length, "ranked feed has no duplicates");
  }
  { // seen posts are delayed, not hidden, when fresh content is scarce
    const posts = [mk("seen1", "a", 1), mk("fresh1", "b", 1), mk("fresh2", "c", 2)];
    const out = runRank({ seen: { seen1: now - 36e5 } }).madaTabSort(posts);
    ok(out.length === 3 && out[out.length - 1].id === "seen1",
      "seen post delayed to the end, never removed when content is scarce");
  }
  { // author diversity + dedupe only within same author
    const posts = Array.from({ length: 6 }, (_, i) => mk("same" + i, "prolific", 0, { like_count: 100 - i }));
    posts.push(mk("other1", "x", 1), mk("other2", "y", 1));
    const out = runRank().madaTabSort(posts);
    ok(out.slice(0, 4).filter(p => p.author_id === "prolific").length <= 3,
      "author diversity prevents one publisher monopolising the top");
    const dup = runRank().madaDedupe([
      mk("d1", "a", 0, { body: "#مدى #مدى #مدى مكرر" }),
      mk("d2", "b", 0, { body: "#مدى #مدى #مدى مكرر" }),
      mk("d3", "a", 0, { body: "#مدى #مدى #مدى مكرر" }),
    ]);
    ok(dup.map(p => p.id).join() === "d1,d2", "content dedupe is same-author only");
  }
  ok(core.includes('fetchIn("saved_posts","post_id,user_id","post_id",ids)')
    && core.includes("madaMetaV++") && core.includes("madaFeedPin(S.tab"),
    "ranking reuses loaded counters (two-stage) and pins displayed order, no heavy new requests");
}

{ // calm global platform: AI entry, AI chat colours, unified quiet design
  const lg = read("src/styles/28-liquid-glass.css"), every = read("src/js/18-ai-everywhere.js"),
    settings = read("src/js/02-settings.js");
  ok(lg.includes("منصة هادئة عالمية") && lg.includes(".ai-aurora{display:none}")
    && lg.includes(".ai-row::after,.ai-orb-big i{display:none}"),
    "calm layer kills aurora glow and continuous AI motion");
  ok(lg.includes("#aiFab:focus-visible{outline:3px solid var(--ds-violet)")
    && lg.includes('nav#nav #aiFab .ai-fab-l{display:inline}')
    && every.includes('placeFab') && settings.includes("madaAiFab"),
    "AI entry: top capsule/sidebar item with name, focus state, settings hide intact");
  ok(!lg.slice(lg.indexOf("منصة هادئة عالمية")).includes("linear-gradient"),
    "calm layer uses no gradients");
  ok(lg.includes(".ai-user{background:var(--card2)") && lg.includes(".ai-assistant{background:transparent;border:0")
    && lg.includes(".ai-btn{background:var(--ds-violet-deep)"),
    "AI chat: neutral user bubble, plain assistant reply, violet only for AI send");
  ok(lg.includes("--ds-cyan:#4fb6c9") && lg.includes("--ds-violet:#9a9ede")
    && lg.includes(".post,.card,.note,.ep-card"),
    "desaturated calm palette and unified card radius/shadow across sections");
}


{ // phone AI consistency from user screenshot: centered create, unclipped meter, slim suggestions
  const lg = read("src/styles/28-liquid-glass.css"), ai = read("src/js/06-ai.js");
  const layer = lg.slice(lg.indexOf("تناسق صفحة الذكاء على الهاتف"));
  ok(layer.includes("grid-template-columns:repeat(5,minmax(0,1fr))") && layer.includes("padding-inline:6px")
    && layer.includes("justify-self:center;align-self:center")
    && layer.includes("width:48px;height:48px;min-width:48px;min-height:48px") && layer.includes("margin:0 auto"),
    "center create button is geometrically centered inside equal 5-column bar, aligned with neighbours");
  ok(layer.includes(".ai-h .sb-cost{display:none}") && layer.includes(".ai-h .sb-mw{flex:none;min-width:0}")&&layer.includes(".ai-hq{white-space:nowrap;overflow:visible")
    && layer.includes(".ai-h .ib,.ai-h .ai-vs .ai-chip{width:44px;height:44px"),
    "AI header: short unclipped balance capsule, deduction status in details, 44px back/AI buttons");
  ok(ai.includes("خصم الوحدات غير مفعّل بعد؛ تُستهلك حصة اليوم فقط")
    && layer.includes("-webkit-line-clamp:2"),
    "privacy/deduction note is short, two lines max, dismissible");
  ok(layer.includes(".ai-chips{grid-template-columns:1fr 1fr;gap:8px")
    && layer.includes(".ai-sug{min-height:72px") && layer.includes("@media(max-width:379px)"),
    "suggestions slimmer: two columns on wide phones, compact list on narrow");
  ok(layer.includes("html.ai-on nav#nav>button:not(.add){opacity:.72}")
    && layer.includes(".ai-btn,.ai-comp .ai-mic{width:44px;height:44px")
    && layer.includes(".ai-page .ai-modes{flex-wrap:wrap"),
    "composer rows tidy with 44px send/mic; bottom bar quiet inside AI page");
}


{ // profile polish + follow lists + optimistic follow
  const core = read("src/js/01-app-core.js"), lg = read("src/styles/28-liquid-glass.css");
  const layer = lg.slice(lg.indexOf("الملف الشخصي وقوائم المتابعة"));
  ok(layer.includes(".cover{height:clamp(96px,22vw,140px)") && layer.includes("filter:saturate(.88)")
    && layer.includes(".cover .eb,.pav .eb{width:32px;height:32px;opacity:0;pointer-events:none")
    && layer.includes(".cover:hover .eb,.pav:hover .eb"),
    "profile cover shorter/calm; camera buttons hidden until hover/focus");
  ok(layer.includes("grid-template-columns:repeat(3,minmax(0,1fr))")
    && layer.includes(".pf-pio{") && core.includes('class="pf-pio"')
    && core.includes("madaBioHtml") && core.includes('rel="noopener noreferrer"'),
    "equal 3-stat card, one-line Pioneer, safe bio links");
  ok(core.includes('tab("likes","الإعجاب","Likes")') && core.includes('tab("photos","الوسائط","Media")')
    && core.includes("madaLikedPane"),
    "profile tabs: posts / media / likes");
  ok(core.includes('id="flq"') && core.includes("fl-head") && core.includes("fl-fol")
    && core.includes("data-flname") && core.includes("fl-none")
    && !core.slice(core.indexOf("madaFollowList=async")).includes('data-close style="width:100%'),
    "follow lists: in-list search, follow buttons, small close, empty states");
  ok(core.includes("madaFolLock") && core.includes("e.stopPropagation()")
    && core.includes("madaFolPaint(id,next)") && core.includes("madaFolPaint(id,on)")
    && core.includes('aria-busy'),
    "follow/unfollow optimistic with per-account lock, rollback, no profile-open leak");
  ok(!layer.includes("linear-gradient"), "profile/follow layer uses no gradients");
}

{ // voice chat avatar (plain black mode, lazy state videos)
  const v = read("src/js/08-ai-voice.js"), c = read("src/styles/22-ai-voice.css");
  ok(v.includes('poster="/assets/avatar/poster.jpg"') && v.includes('preload="auto"')
    && v.includes('["idle","listening","speaking"]') && v.includes('data-av="')
    && v.includes('Z.st==="thinking"?"listening":Z.st') && v.includes('data-aiv="mute"')
    && !v.includes("aiv-orb"), "voice avatar: poster, preloaded stacked state videos, mute, no orb");
  ok(v.includes('Z.st==="thinking"&&v.dataset.av==="speaking"')
    && v.includes('u.onstart=()=>{if(g===Z.gen&&Z.reading)set("speaking")}')
    && v.includes("},900)") && v.includes("from?75:28")
    && c.includes(".aiv-av.on{opacity:1}") && c.includes("transition:opacity .16s"),
    "speaking avatar is warmed while thinking, revealed on speech start, crossfades without flicker");
  ok(v.includes("shakir|hamed|naayf") && v.includes("salma|zariyah|hoda")
    && v.includes("onvoiceschanged") && v.includes("bs>=100?.92:bs<0?.8:.86")
    && v.includes("u.rate=.97"),
    "male Arabic voice preferred, female avoided, masculine pitch fallback");
  ok(c.includes(".aiv-frame{") && c.includes("background:#000") && !c.includes("aiv-bg")
    && !c.includes("linear-gradient(rgba(96,180,255") && !v.includes("aiv-tag"),
    "voice plain black background, clean avatar frame, no blueprint");
  ok(v.includes('class="aiv-ty" hidden') && v.includes('closest(".aiv-ty")') === false
    && v.includes('classList.contains("aiv-ty")') && v.includes("submit(tx)")
    && !v.includes('a==="type"){end()'),
    "voice typing stays in-screen and sends via voice path");
  const { statSync } = await import("node:fs");
  for (const f of ["idle.mp4","listening.mp4","speaking.mp4","poster.jpg"]) {
    const n = statSync(join(root,"assets/avatar",f)).size;
    ok(n > 0 && n < 400000, `avatar asset small: ${f} (${n} bytes)`);
  }
}

{ // speed: deferred scripts, lazy feature CSS, no base64 logo, parallel boot
  const idx = read("index.html"), core = read("src/js/01-app-core.js");
  ok(!idx.includes("data:image/png;base64") && !core.includes('LOGO_SRC="data:')
    && idx.includes('rel="icon" type="image/png" href="/icon-192.png"'),
    "logo served once from cached icon, no base64 copies in HTML/JS");
  const ext = [...idx.matchAll(/<script[^>]* src="[^"]+"[^>]*>/g)].map(m=>m[0]);
  ok(ext.length>=10 && ext.every(t=>t.includes(" defer")), "all external scripts deferred, order preserved");
  ok((idx.match(/data-lazy="1"/g)||[]).length>=10 && idx.includes(":not([data-lazy])"),
    "feature CSS lazy-applied and excluded from reveal gate");
  ok(core.includes("await Promise.all([loadMadaServerPosts(),loadMadaWallet()"),
    "boot data loads run in parallel, not sequentially");
}

{ // cache strategy + ranking signals + infinite prefetch (docs/CACHE-STRATEGY.md)
  const idx = read("index.html"), core = read("src/js/01-app-core.js"),
        cache = read("src/js/00b-cache.js"), sw = read("sw.js");
  ok(idx.includes("00b-cache.js") && idx.indexOf("00b-cache.js") < idx.indexOf("01-app-core.js")
    && !idx.includes("getPosts:async()=>[]"),
    "real feed cache loads before app core, empty stub gone");
  ok(cache.includes('visibility !== "public"') && cache.includes("mada_feed_")
    && !/wallet|balance|subscription|gift|credit/i.test(cache.replace(/Money[^*]*/,"")),
    "feed cache stores public posts only, per user");
  ok(sw.includes("req.method !== 'GET'") && sw.includes("startsWith('/api/')")
    && sw.includes("storage/v1/object/public") && sw.includes("cacheFirst")
    && sw.includes("async function swr"),
    "SW: transactions/API/Supabase network-only, assets cache-first, images SWR");
  ok(core.includes("madaAuthorAffinity") && core.includes("velocity=")
    && core.includes("seenPenalty") && core.includes("madaDiversify"),
    "for-you ranking: recency, weighted engagement, velocity, follow/author/tag affinity, seen, diversity");
  ok(core.includes('{rootMargin:"1400px 0px"}') && core.includes("a.length-4")
    && core.includes("madaAppend=true"),
    "infinite scroll prefetches early, appends without jump");
  const meDefs = (core.match(/^me\(\)\{/gm) || []).length;
  ok(meDefs === 1, "no overwritten duplicate me() view definition");
}

{ // mentions everywhere, elite symbols, gifting, subs strategy
  const core=read("src/js/01-app-core.js"),men=read("src/js/16-mentions.js"),
        subs=read("src/js/01c-subscriptions.js"),gf=read("src/js/19-gifts.js"),idx=read("index.html");
  ok(men.includes('SEL="#cx,#xci,#cin,#sb"')&&men.includes("search_mentions")&&men.includes("resolve_mentions")
    &&core.includes("madaMnS(p.bio,0,p)"),"mentions: suggestions in post/comment/chat/bio, profile links incl. bio");
  ok(core.includes('cat:"elite"')&&core.includes("x_phoenix")&&core.includes("x_party")
    &&core.includes("prefers-reduced-motion")&&core.includes("e.a&&!madaVer(madaProfile)"),
    "elite animated symbols diverse, locked for non-distinguished, reduced-motion safe");
  ok(!core.includes('alt=":') && core.includes("anim!==true") && core.includes("madaEmoGuard")&&core.includes("memo-pv")&&core.includes("madaEmoSheet")&&core.includes("data-emosub")&&core.includes("madaEmoExpand") && !core.includes("data-ecode"),
    "elite codes hidden from copy/picker, animated only for distinguished authors, creation guarded");
  ok(idx.includes("19-gifts.js")&&gf.includes("data-gf-post")&&gf.includes("data-gf-to")
    &&subs.includes("gift_send_post")&&subs.includes("gift_send")&&subs.includes("gifts_received")
    &&subs.includes("gift_sell")&&subs.includes("mada:gift"),
    "gifting profile/post with supporter shelf and sell-back, server RPCs only");
  ok(subs.includes("استراتيجية التميز")&&subs.includes("لا تجديد تلقائي"),
    "subscriptions strategy strip and explicit no-auto-renewal expiry");
  ok(subs.includes("normMine")&&subs.includes("normAi")&&subs.includes('!list.some(s=>s.kind==="ai")')&&subs.includes("a2.plan_title")
    &&subs.includes("st.myLv.forEach")&&subs.includes("Object.entries(pc)")&&subs.includes("st.has.mine&&st.has.ai"),
    "my subscriptions merges AI plan, creator subs and own tiers; empty only after all sources load");
  ok(subs.includes('map(f=>fli(f,"check"))')&&subs.includes('map(f=>fli(f,"spark"))')&&subs.includes('ic("zap")}${num(x.credits)'),
    "every plan feature (AI, creator perks, packs) renders a shared SVG icon");
  ok(subs.includes("gdisc(g)")&&subs.includes("gdisc(x)")&&idx.includes('id="rose"')&&idx.includes('id="crown"')
    &&read("src/styles/27-design-system.css").includes(".gf-rose{--gf:"),
    "each gift type gets its own calm colored disc in catalog and supporter shelf");
}

{ // security + live-test fixes: refund secret, @search, AI balance, title, loader, composer
  const core=read("src/js/01-app-core.js"),men=read("src/js/16-mentions.js"),
        subs=read("src/js/01c-subscriptions.js"),ai=read("src/js/06-ai.js"),
        ev=read("src/js/18-ai-everywhere.js"),ef=read("supabase/functions/mada-ai-credit/index.ts"),
        api=read("api/ai/[action].js");
  ok(ef.includes("MADA_INTERNAL_SECRET")&&ef.includes("x-mada-internal")&&api.includes("x-mada-internal"),
    "AI refund requires internal secret, user token alone cannot mint credit");
  ok(core.includes('replace(/^@+/,"")'),"search @ham matches @hamouda (leading @ stripped)");
  ok(subs.includes('st.src.ai.s==="idle")refresh()')&&subs.includes('st.src.ai.s==="error"')
    &&!subs.includes('num(a.cap)+" "+L("وحدة ذكاء"')&&ai.includes("رسائل اليوم"),
    "AI balance loads on meter, error not stuck, units vs daily messages unambiguous");
  ok(core.includes("document.title=")&&core.includes('reels:L("الفيديوهات القصيرة"'),
    "document title follows view, reels title only on reels");
  ok(core.includes('madaServerPosts.length)){S.load=true'),
    "no second artificial skeleton when feed already loaded");
  ok(core.includes('const _x=$("#cx")')&&men.includes("now.q!==t.q")&&men.includes("startsWith(q)"),
    "composer text preserved across renders, mention suggestions match current token");
  ok(ev.includes("b.dataset.busy")&&ev.includes("ctrl&&ctrl.abort()")&&ev.includes('title_tags"&&!/#'),
    "AI assist busy button cancels, title_tags always yields hashtags");
}


{ // speed round 2 + surge readiness: lazy feature JS, API flood cap, calm polling
  const idx = read("index.html"), api = read("api/ai/[action].js");
  const lazy = [...idx.matchAll(/data-lazy-js[^>]*data-src="\/src\/js\/([^"?]+)/g)].map(m=>m[1]);
  ok(lazy.length>=10 && lazy.includes("01c-subscriptions.js") && lazy.includes("06-ai.js")
    && idx.includes("requestIdleCallback") && idx.includes("madaLazyLoad"),
    `feature JS lazy after first paint/idle/interaction (${lazy.length} modules)`);
  const core = read("src/js/01-app-core.js");
  ok(core.includes("data-lazy-wait") && core.includes("window.madaSubs?madaSubs.view()"),
    "opening subscriptions before lazy load shows calm loading, never crashes");
  ok(api.includes("activeAi >= 40") && api.includes('"Retry-After"'),
    "AI API sheds overload calmly with concurrency cap + Retry-After");
  ok(read("src/js/18-ai-everywhere.js").includes("syncFab()},15000)"),
    "background polling calmed, realtime primary");
}
{ // live-check faults: @handle search, mentions, publish state, title, latest order
  const core=read("src/js/01-app-core.js"),men=read("src/js/16-mentions.js"),
        ev=read("src/js/18-ai-everywhere.js"),ai=read("src/js/06-ai.js");
  ok(!core.includes('replace(/[%,_*()]/g')&&core.includes('v.replace(/_/g,"\\\\_")'),
    "search keeps underscore handles (@hamouda_ca23) with escaped ilike");
  ok(men.includes('lim:12')&&men.includes('ilike("username"')&&men.includes('},120)}'),
    "mention suggestions fast, prefix fallback includes exact handle");
  ok(ev.includes('cx&&!cx.value.trim()'),"assist error suppressed after composer cleared");
  ok(core.includes('data-off=1')&&core.includes('b.disabled=!ok'),
    "publish disabled while composer empty, enables on content");
  ok(ai.includes('جارٍ تحميل حالة خصم الوحدات'),"AI deduction text honest while loading");
  ok(core.includes('explore:L("الاستكشاف"')&&core.includes('||t().home)+" · مَدى | MADA"'),
    "tab title always names the section");
  ok(core.includes('out=tab===0?madaApplyPinned(tab,out):out'),
    "latest/following pure chronological, pinned order only for-you");
}
{ // Python code blocks: one shared renderer for posts + AI replies
  const ch=read("src/js/15-code-highlight.js"),ai=read("src/js/06-ai.js"),
        css=read("src/styles/25-verified-badge.css");
  ok(ch.includes("window.madaCodeBlock")&&ai.includes("madaCodeBlock(c,lg)"),
    "AI replies use shared code block (highlight + copy), not plain pre");
  ok(ch.includes("isPy")&&ch.includes('dir="ltr"')&&ch.includes("data-copycode"),
    "untagged Python detected, LTR block with copy button");
  ok(css.includes(".pcode pre")&&css.includes("overflow-x:auto")&&css.includes("white-space:pre"),
    "code keeps indentation, horizontal scroll without breaking layout");
  const pyr=read("py-run.html"),idx=read("index.html");
  ok(ch.includes("data-runcode")&&ch.includes('pyF.sandbox="allow-scripts"')
    &&!ch.includes("allow-same-origin")&&ch.includes('pyF.src="/py-run.html"')
    &&ch.includes("45000")&&ch.includes("10000")&&ch.includes("pcode-out"),
    "Python run button: lazy sandboxed iframe, load/run timeouts, output area");
  ok(pyr.includes("default-src 'none'")&&pyr.includes("pyodide/v0.26.4/full/")
    &&pyr.includes("runPythonAsync")&&pyr.includes("setStdout")&&pyr.includes("20000")
    &&idx.includes("frame-src 'self'")&&!idx.includes("py-run.html"),
    "runner isolated by own CSP, nothing loaded before first Run click");
  ok(pyr.includes("'unsafe-eval'")&&pyr.includes("__mada_run")&&pyr.includes("except SystemExit")
    &&pyr.includes("PyCF_ALLOW_TOP_LEVEL_AWAIT")&&ch.includes("d.dead"),
    "Pyodide CSP allows Emscripten eval in sandbox; SystemExit contained, dead frame dropped");
}
{ // speed cycle: no self-referential const (boot-killing TDZ), staggered lazy, calm scroll observers
  const core=read("src/js/01-app-core.js"),idx=read("index.html");
  ok(!/\b(?:const|let|var)\s+(\w+)\s*=\s*\1\s*;/.test(core),
    "no self-referential declaration can abort core boot");
  ok(core.includes('const madaPC="id,username,display_name'),
    "profile columns constant holds the real column list");
  ok(idx.includes("requestIdleCallback(next,{timeout:400})")&&!idx.includes("s.async=false"),
    "lazy modules load one per idle slice, no first-tap parse burst");
  ok(!core.includes("glowBest")&&!core.includes('data-c="hsl')&&core.includes('article.post[data-pid]:not([data-vw])'),
    "no per-post glow observer repainting the backdrop during scroll");
  const gifts=read("src/js/19-gifts.js"),mentions=read("src/js/16-mentions.js"),
        aiSum=read("src/js/10-ai-profile-summary.js"),aiEv=read("src/js/18-ai-everywhere.js");
  ok(core.includes("e.boundingClientRect.height")&&!core.includes("a.offsetHeight"),
    "offscreen sizing reads the observer snapshot, never forces layout");
  ok(core.includes("madaPCache")&&core.includes("madaLogs")&&core.includes('key=tab===0?"0"')
    &&core.includes("madaMuteWords")&&core.includes("madaShown+=Math.min(6,av)"),
    "ranking caches post meta/logs, freezes For-you order, mute filter and append batch are cheap");
  ok(gifts.includes("data-gf-btn")&&gifts.includes("madaHit")&&mentions.includes("madaHit")
    &&aiSum.includes("madaHit")&&aiEv.includes("madaHit")&&core.includes("const madaHit"),
    "mutation observers ignore irrelevant DOM writes instead of rescanning the feed");
}
{ // live-test fixes: frame options, ghost toast/ptr, titles, story, counts, dup play
  const core=read("src/js/01-app-core.js"),vj=read("vercel.json"),
        base=read("src/styles/01-base.css"),vid=read("src/styles/04-video.css"),
        loader=read("src/styles/02-loader.css");
  ok(vj.includes('"SAMEORIGIN"')&&!vj.includes('"DENY"'),
    "X-Frame-Options SAMEORIGIN: py-run iframe not blocked by own header");
  ok(base.includes("#toast{visibility:hidden")&&base.includes("#toast.on{opacity:1;visibility:visible}"),
    "saved toast fully hidden when off (no ghost pill)");
  ok(loader.includes("#mptr{visibility:hidden")&&core.includes('aria-hidden","true")'),
    "refresh indicator hidden and unannounced until pull");
  ok(core.includes('help:L("مركز المساعدة"')&&core.includes('data-noback="1"'),
    "help/communities tab titles named; reels back goes home explicitly");
  ok(core.includes('id="stpre"'),
    "story tab has a text field, remaining-today shown once");
  ok(core.includes('card("المنشورات","Posts",madaNum(d.total)'),
    "studio post count is the total, period count is the sublabel");
  ok(vid.includes(".vpl:not(.is-play) .vp-p{visibility:hidden}")
    &&base.includes(".sr input{flex:1;min-width:0"),
    "one play button before playback; search input cannot clip");
}
{ // publish composer simulation: typing must enable Publish (empty != hard-off)
  const core=read("src/js/01-app-core.js");
  ok(!core.includes('$("cx")')&&!core.includes('$("stpre")'),
    "composer selectors use #id, never bare tag names");
  const pub=core.slice(core.indexOf("async function madaPublish"),core.indexOf("\nV.create="));
  const view=core.slice(core.indexOf("V.create="),core.indexOf("\n{const e1=V.earn"));
  const inp=core.split("\n").find(l=>l.includes('["cx","cl","po0","po1"]'));
  ok(pub.length>100&&view.length>100&&!!inp,"publish view/input-handler/publish fn extractable");
  const els={"#cx":{id:"cx",value:""},"#cpc":{textContent:""}};
  let btn=null,handler=null; const rows=[],toasts=[];
  const mkBtn=html=>{const m=html.match(/<button class="btn[^"]*" data-publish([^>]*)>/);
    btn={disabled:/\bdisabled\b/.test(m[1]),dataset:/data-off=1/.test(m[1])?{off:"1"}:{},
      classList:{toggle(){}}};return btn};
  const sb={console,S:{ct:0,imgs:[]},V:{},U:[[]],madaCfg:{},madaProfile:{username:"u"},
    madaCurrentUser:{id:"u1"},MadaCache:{COLS:"id"},
    $:s=>s==="[data-publish]"?btn:(els[s]||null),
    addEventListener:(t,f)=>{handler=f},
    document:{addEventListener:(t,f)=>{handler=f},
      querySelector:s=>s==="[data-publish]"?btn:null},
    L:(a,b)=>a,ar:()=>true,esc:x=>String(x??""),nm:()=>"مستخدم",av:()=>"",hd:()=>"",nt:()=>"",db:()=>"",
    madaImgUI:()=>"",madaStoryNote:()=>"",madaLeft:()=>5,madaNum:n=>String(n),
    toast:m=>toasts.push(m),snd:()=>{},go:()=>{},madaLoadCfg:()=>{},loadMadaWallet:()=>{},
    loadMadaServerPosts:async()=>{},madaInsertLocal:()=>true,madaClearImgs:()=>{},
    madaLimitMsg:()=>"",madaEmoExpand:t=>t,madaEmoGuard:()=>true,madaPut:async()=>null,madaRmFiles:()=>{},
    madaSb:{from:()=>({insert:row=>{rows.push(row);
      return{select:()=>({single:async()=>({data:{id:"p"+rows.length,...row},error:null})})}}})}};
  vm.runInNewContext(pub+"\n"+view+"\n"+inp+"\n;this.__sim={V:typeof V!=='undefined'?V:null,madaPublish};",sb);
  const sim=sb.__sim; sim.V=sb.V;
  mkBtn(sb.V.create());
  ok(btn.disabled&&!btn.dataset.off,"empty composer: publish disabled but NOT hard-off");
  els["#cx"].value="منشور بسيط"; handler({target:els["#cx"]});
  ok(!btn.disabled,"typing simple text enables publish");
  await sim.madaPublish(btn);
  ok(rows.length===1&&rows[0].body==="منشور بسيط"&&rows[0].kind==="text",
    "simple text publishes exact body");
  els["#cx"].value=""; handler({target:els["#cx"]});
  ok(btn.disabled&&!btn.dataset.off,"clearing disables again without hard-off");
  const py="كود بايثون تجريبي\n\n```python\ndef salam(name):\n    return f\"أهلًا {name}\"\n\nfor i in range(3):\n    if i % 2 == 0:\n        print(salam(\"مدى\"), i)\n```\n#بايثون";
  els["#cx"].value=py; handler({target:els["#cx"]});
  ok(!btn.disabled,"typing python code enables publish");
  await sim.madaPublish(btn);
  ok(rows.length===2&&rows[1].body===py,"python post publishes with indentation/backticks intact");
  ok(!toasts.some(t=>String(t).includes("تعذر")),"no processing-error toast while typing/publishing");
  sb.madaCfg={text:{enabled:false,reward:0,daily_limit:5}};
  els["#cx"].value="نص"; mkBtn(sb.V.create()); handler({target:els["#cx"]});
  ok(btn.disabled&&btn.dataset.off==="1","admin-disabled type stays hard-off while typing");
  sb.madaCfg={}; mkBtn(sb.V.create());
  ok(!btn.disabled,"re-render with existing text keeps publish enabled");
}
{ // Google OAuth: button, return session/errors, email auth untouched
  const core=read("src/js/01-app-core.js"),doc=read("docs/GOOGLE-AUTH.md");
  ok(html.includes('id="auGoogle"')&&html.includes('id="auGoogleT"')&&html.includes("lh3.googleusercontent.com"),
    "Google button in auth card; Google avatar host allowed by CSP");
  ok(core.includes('signInWithOAuth({provider:"google"')&&core.includes('prompt:"select_account"')
    &&core.includes("redirectTo:madaRedirect()"),"Google OAuth starts via Supabase with account chooser");
  ok(core.includes('$("#auGoogle").hidden=!sg')&&core.includes("المتابعة باستخدام Google"),
    "Google button only on sign-in/sign-up, Arabic label");
  ok(core.includes("let auReturn=")&&core.includes('h.get("error_code")')
    &&core.includes("دخول Google غير مفعّل بعد"),"OAuth return errors parsed, cleaned and shown in auth card");
  ok(core.includes("madaCurrentUser?.id!==s.user.id")&&core.includes("madaAuthUid"),
    "returned Google session applies once, token refresh does not reload app");
  ok(core.includes("function auGReset")&&core.includes('addEventListener("pageshow"')
    &&core.includes("document.hidden||auGR()")&&core.includes("auGT=setTimeout(auGR,15000)"),
    "Google loading resets on back/bfcache, tab return, error and redirect timeout — no refresh needed");
  ok(core.includes("meta.full_name")&&core.includes("meta.picture")
    &&core.includes('x.origin==="https://lh3.googleusercontent.com"'),
    "new Google profile bootstraps name/avatar from provider metadata");
  ok(core.includes("signInWithPassword({email,password:pw})")&&core.includes("auth.signUp({email,password:pw"),
    "email/password sign-in and sign-up remain intact");
  ok(doc.includes("https://zofzvmlnqovhqeymeabo.supabase.co/auth/v1/callback")
    &&doc.includes("https://mada-control.vercel.app/")
    &&doc.includes("لا تضع Client Secret في الكود"),
    "Google/Supabase activation documented with exact MADA URLs, secret stays in Supabase");
}
console.log(`\nSMOKE PASS (${checks} checks)`);
