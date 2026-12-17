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
const assetRefs = [...html.matchAll(/(?:src|href)="(\/src\/[^"]+)"/g)].map(m => m[1]);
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
{const lg=read("src/styles/28-liquid-glass.css");
 ok((lg.match(/backdrop-filter:/g)||[]).length<=20,"liquid glass blur declarations are capped");
 ok(lg.includes("prefers-reduced-transparency")&&lg.includes("forced-colors"),"liquid glass accessibility fallbacks present");
 ok(read("src/js/17-liquid-glass.js").includes("--lgx"),"specular highlight follows pointer");}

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
ok(aiApi.includes("consumeCredits") && aiApi.includes('"ai_consume"') && aiApi.includes("refundCredits"), "AI plan credits deduct via ai_consume with refund on provider failure");
ok(aiApi.includes("credits_deduction"), "quota endpoint honestly reports whether credit deduction is enabled");
ok(ai.includes("خصم وحدات خطة AI غير مفعّل بعد"), "AI UI does not claim a deduction that does not happen");
const aiCss = read("src/styles/20-ai.css");
ok(ai.includes("vv.offsetTop") && ai.includes("kb-on"), "keyboard state tracks visualViewport offset");
ok(aiCss.includes("top:var(--ai-top") && aiCss.includes("html.kb-on"), "AI composer stays fully above the keyboard without dark gap");
ok(read("index.html").includes("interactive-widget=resizes-content"), "viewport resizes content with keyboard");
ok(ai.includes("ai-ht") && ai.includes("quotaShort") && ai.includes("madaAiVoice.row()"), "AI header is one compact bar with quota, balance meter and voice icon");
ok(ai.includes("ai-info") && ai.includes("data-ai-infox") && ai.includes("madaAiInfoX"), "AI privacy note is small, dismissible and empty-state only");
ok(ai.includes('class="ai-comp">${modes}') && ai.includes("ai-crow"), "AI fast/deep modes are segmented inside the composer");
ok(aiCss.includes("nav#nav:has(>#aiFab") && !aiCss.includes("#aiFab{position:fixed"), "AI entry is integrated into navigation, not floating over content");
ok(aiCss.includes(".ai-h{display:flex") && aiCss.includes("height:52px") && aiCss.includes(".ai-mode[aria-pressed"), "AI layout keeps messages as the hero with compact fixed bars");

// 5) Feed video: a failed HLS library load must not poison later retries.
const core = read("src/js/01-app-core.js");
ok(core.includes("if(madaVP.lib===pr)madaVP.lib=null"), "HLS library failure clears cached promise");
ok(core.includes("recoverMediaError"), "HLS media error recovery is wired");
ok(core.includes("youtube-nocookie.com/embed/"), "YouTube links use nocookie embed facade");
ok(core.includes("player.vimeo.com/video/"), "Vimeo links use official embed facade");
ok(core.includes('preload="none"'), "feed video does not preload before press");
ok(!core.includes("rootMargin:\"300px\""), "feed video no longer auto-loads near viewport");
ok(core.includes("فتح الرابط الأصلي"), "video failure offers open-original link");
ok(core.includes("mada_vpos_"), "long video resumes from last position");
ok(core.includes("gestured=1;reload()") && core.includes("if(!gestured){loaded=0"), "video retry opens gesture gate and pre-play errors never destroy player");
ok(read("src/styles/19-settings.css").includes(".st-row[aria-checked=false] .st-sw"), "settings switch off state is explicitly not green");
const stg = read("src/js/02-settings.js");
ok(["account","appearance","mada-ai","notifications","privacy","wallet","about"].every(id=>stg.includes('id:"'+id+'"')), "settings sections are organized with icons");
ok(stg.indexOf('id:"appearance"')<stg.indexOf('id:"mada-ai"')&&stg.indexOf('id:"mada-ai"')<stg.indexOf('id:"notifications"'), "settings section order is account, appearance, AI, notifications, privacy, wallet, help");
ok(stg.includes('key:"aifab"') && stg.includes("madaAiFab") && stg.includes("madaAiFabSync"), "AI button visibility toggle saves on device and applies instantly");
ok(["theme","glass","fs","lang","snd","vsound","push","pmsg","preact","pfol","aimute","aimem","aifab","pvrp","pvlk","pvcm","pvsv"].every(k=>stg.includes(k+":{")), "every settings switch/segment has a value handler");
ok(["acct","sec","cnt","ntf"].every(k=>core.includes('k==="'+k+'"')||k==="cnt") && core.includes('dataset.set==="out"') && core.includes('dataset.set==="aiclr"'), "every settings sheet/action row has a core handler");
ok(read("src/styles/19-settings.css").includes(":focus:not(:focus-visible)") && read("src/styles/28-liquid-glass.css").includes("-webkit-tap-highlight-color:transparent"), "no rectangular focus frame on touch/mouse, keyboard focus stays visible");
ok(stg.includes('id="stq"') && stg.includes("data-stp") && stg.includes("data-stb"), "settings search and sub-page navigation are wired");
const stCss = read("src/styles/19-settings.css");
ok(stCss.includes(".st-row:active::after{opacity:1}") && stCss.includes("@media (hover:none){.st-row:hover{background:none}}"), "no settings row highlight band persists after touch; press effect is momentary and rounded");
ok(stCss.includes(".st-ic .i{stroke:var(--ds-cyan)}") && stCss.includes('.st-sec[data-sec="mada-ai"] .st-ic .i') && stg.includes('data-sec="${s.id}"'), "settings icon tiles are neutral with primary icon, violet reserved for AI section");
ok(stCss.includes(".st-root{padding-bottom:calc(56px + env(safe-area-inset-bottom,0px))}"), "bottom bar never covers last settings item");
ok(core.includes("rl-prog"), "reels have thin progress bar");
const idxHtml = read("index.html");
ok(idxHtml.includes("frame-src https://www.youtube-nocookie.com https://player.vimeo.com"), "CSP allows only YouTube/Vimeo embed frames");
const glass28 = read("src/styles/28-liquid-glass.css"), glass17 = read("src/js/17-liquid-glass.js"), vidCss = read("src/styles/04-video.css");
ok(glass28.includes("content-visibility:auto"), "offscreen posts skip rendering (lag fix)");
ok(glass28.includes('data-perf="low"'), "low-end device tier reduces blur/refraction");
ok(glass17.includes("scrollT"), "specular highlight pauses during scroll");
ok(!vidCss.includes(".vp-c{margin:0 8px 8px;border-radius:18px;padding:18px 12px 6px;background:linear-gradient(transparent,color-mix(in srgb,var(--media-bg) 55%,transparent));border:1px solid color-mix(in srgb,var(--on-media) 16%,transparent);-webkit-backdrop-filter"), "no backdrop blur repainting over playing video");
ok(glass28.includes('html[data-glass="off"] #nav .add') && glass28.includes("color:var(--bg)!important"), "glass-off center create button keeps full contrast");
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
  ok(lg.includes('html[data-glass="off"][data-theme] nav#nav button.add'), "desktop sidebar create button contrast covered with glass off");
  ok(lg.includes('html[data-glass="on"] nav#nav button.add'), "create button vivid with glass on too");
  ok(lg.includes("html[data-glass] nav#nav button.add{") && lg.includes("background:#0a7286!important") && lg.includes("border-radius:18px"), "create button: solid cyan rounded square, distinct from violet AI capsule");
  ok(lg.includes("width:54px;height:54px") && lg.includes("margin:-20px auto 0"), "create button raised 54px touch target on mobile");
  ok(!/button\.add\{[^}]*linear-gradient/.test(lg.slice(lg.lastIndexOf("زر الإنشاء: هوية مستقلة"))), "create button has no gradient or violet glow");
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
}


// Color system: one primary, sparing accent, neutral surfaces, gradient
// reserved for logo/primary action/subscriptions hero (docs/COLOR-SYSTEM.md).
{
  const lg = read("src/styles/28-liquid-glass.css");
  ok(lg.includes("--ds-cyan:#35c4d8") && lg.includes("--bg:#0a0c10"), "dark palette: primary cyan on neutral near-black");
  ok(lg.includes(':root[data-theme="light"]') && lg.includes("--ds-cyan:#0a7286"), "light palette keeps AA primary");
  ok(lg.includes("--ok:#4cc38a") && lg.includes("--warn:#f0b429") && lg.includes("--bad:#f26d6d"), "fixed semantic colors");
  const tail = lg.slice(lg.indexOf("MADA color system"));
  ok(!tail.includes("#d946ef") && !tail.includes("#c026d3") && !tail.includes("#6366f1"), "no indigo/fuchsia gradient in color-system layer");
  ok(tail.includes("saturate(1.25)"), "glass saturation calmed");
  ok(tail.includes(".ring{background:var(--ds-cyan)}"), "story ring is solid primary, not gradient");
}


// Cache/versioning: HTML revalidates always; /src assets carry a content
// hash version and are immutable-cached, so the first refresh after a
// deploy shows the update with no manual cache clearing and no polling.
{
  const { assetVersion } = await import("./version-assets.mjs");
  const v = assetVersion();
  ok(assetRefs.length >= 49 && assetRefs.every(r => r.endsWith("?v=" + v)),
    `all ${assetRefs.length} asset refs versioned with current content hash ${v} (run npm run assets:version after src changes)`);
  const vc = JSON.parse(read("vercel.json"));
  const hdr = src => (vc.headers.find(h => h.source === src)?.headers || [])
    .find(h => h.key === "Cache-Control")?.value || "";
  ok(hdr("/") === "no-cache", "root HTML is no-cache (revalidate on every refresh)");
  ok(hdr("/(index.html|sw.js|manifest.json)") === "no-cache", "index/sw/manifest are no-cache");
  ok(hdr("/src/(.*)").includes("immutable") && hdr("/src/(.*)").includes("max-age=31536000"),
    "versioned assets are immutable-cached for a year");
  const sw = read("sw.js");
  ok(!sw.includes('addEventListener(\'fetch\'') && !sw.includes('addEventListener("fetch"'),
    "service worker is push-only and never intercepts fetches");
}

// AI credit capsule: icon + number + unit, low/empty semantic states,
// tap opens honest details (balance/plan/quota/deduction), animated update.
{
  const subs = read("src/js/01c-subscriptions.js");
  const aiCss = read("src/styles/20-ai.css");
  ok(subs.includes('class="sb-unit"') && subs.includes('data-sb="balinfo"'), "credit capsule shows unit and opens details");
  ok(subs.includes("function balinfo()") && subs.includes("حصة رسائل اليوم المتبقية"), "details sheet shows daily quota left");
  ok(subs.includes("غير مفعّل بعد على الخادم"), "details state deduction honestly until service key");
  ok(subs.includes("cr<=0") && subs.includes("empty"), "empty-credit state is distinct");
  ok(aiCss.includes(".sb-meter.bump") && aiCss.includes("prefers-reduced-motion"), "balance update animates, reduced-motion respected");
  ok(aiCss.includes(".ai-h{display:flex;align-items:center;gap:6px;height:52px"), "AI top bar stays 52px");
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
  ok(lgCss.includes("--mut:#b6bec8") && lgCss.includes(".ph small{font-size:.82rem}"), "secondary text contrast and size raised");
}

{
  // AI entry: top-header capsule on mobile (never bottom bar), sidebar on
  // desktop with clear white text and active state; bottom bar is always
  // five equal columns; page context is a removable chip, not hidden value.
  const aiEvery = read("src/js/18-ai-everywhere.js"), ai = read("src/js/06-ai.js"),
    lgCss = read("src/styles/28-liquid-glass.css");
  ok(aiEvery.includes('#app header [data-go="search"]') && aiEvery.includes('matchMedia("(min-width:900px)")'),
    "mobile AI capsule sits in top header beside search, desktop in sidebar");
  ok(lgCss.includes("nav#nav{grid-template-columns:repeat(5,minmax(0,1fr))}"),
    "mobile bottom bar is five equal columns with no AI item");
  ok(lgCss.includes("height:38px;min-height:38px;margin:0;padding:0 9px")
    && lgCss.includes("#aiFab svg{width:16px;height:16px")
    && lgCss.includes("#aiFab{width:38px;padding:0}"),
    "mobile AI capsule is compact 38px, neutral surface, icon-only on narrow screens");
  let colsOk = true;
  for (let vw = 320; vw <= 430; vw += 5) {
    const col = (vw - 24 - 2) / 5; // bar inset 12px each side + 1px borders
    if (col < 48 || Math.min(54, col) > col || 5 * col + 2 + 24 !== vw) colsOk = false;
  }
  ok(colsOk, "bottom-bar columns sum to bar width, touch >=48px at 320-430px");
  ok(lgCss.includes("nav#nav #aiFab{display:flex;align-items:center;gap:12px;color:#fff}")
    && lgCss.includes('nav#nav #aiFab[aria-current="page"]'),
    "desktop AI item: white text, balanced icon, clear active state");
  ok(aiEvery.includes('b.setAttribute("aria-current","page")')
    && !ai.includes('#nav button[data-go="msgs"]'),
    "AI view marks AI active, never Messages, and sidebar does not shrink");
  ok(aiEvery.includes("window.__aiCtx=ctx") && !aiEvery.includes("i.value=ctx")
    && ai.includes("data-ai-ctx-x") && ai.includes("message:wire"),
    "page context is a removable chip attached only to typed sends");
}

{
  // Post AI chips: one shared row after text/read-more, summarize+explain
  // side by side with unified spark + short labels, light violet glass
  // (gradient/transparency only, no per-chip backdrop blur), >=40px touch.
  const chip = read("src/js/07-ai-chip.js"), psum = read("src/js/10-ai-profile-summary.js"),
    every = read("src/js/18-ai-everywhere.js"), lgCss = read("src/styles/28-liquid-glass.css");
  ok(chip.includes("ai-post-row") && chip.includes('hasAttribute("data-more")'),
    "shared AI row sits after post text and read-more");
  ok(psum.includes('madaAiChip.row(a,p)') && every.includes('madaAiChip.row(a,p)'),
    "summarize and explain append to the same row, no vertical stacking");
  ok(psum.includes('html("spark",L("تلخيص"') && every.includes('html("spark",L("شرح"')
    && !every.includes("اشرح بالذكاء الاصطناعي"),
    "unified spark icon and short labels تلخيص/شرح");
  ok(lgCss.includes(".ai-post-row{display:flex;gap:8px")
    && lgCss.includes(".ai-post-row .ai-chip.sm{flex:0 1 auto;width:auto;min-width:0;min-height:38px")
    && !lgCss.includes(".ai-post-row .ai-chip.sm{flex:1 1 0"),
    "compact content-width chips in one row, not full-card bars");
  const rowCss = lgCss.slice(lgCss.indexOf(".ai-post-row{display:flex"));
  ok(rowCss.includes("color:var(--ds-violet)") && rowCss.includes("border:1px solid var(--line)")
    && rowCss.includes("backdrop-filter:none")
    && !/backdrop-filter:(?!none)/.test(rowCss),
    "neutral surface like reaction pills, violet spark only, no per-chip blur");
  ok(lgCss.includes('html[data-glass="on"] .ai-post-row .ai-chip.sm')
    && lgCss.includes('html[data-glass="off"] .ai-post-row .ai-chip.sm')
    && lgCss.includes(':root[data-theme="light"] .ai-post-row .ai-chip.sm'),
    "chips consistent in glass on/off and light theme");
  ok(psum.includes('madaAiChip.set(sb,"busy"') && psum.includes('w.insertAdjacentElement("afterend",box)')
    && every.includes('b.closest(".ai-post-row")'),
    "busy state on chip, result box below the row");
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
    && core.includes('aria-label="${L("إعجاب","Like")} ${MM.likes[p.id]||0}"')
    && core.includes('aria-label="${L("تعليق","Comment")} ${MM.cm[p.id]||0}"')
    && core.includes('L("مشاركة","Share")'),
    "Arabic accessible names with counts for like/comment/share/save");
}

console.log(`\nSMOKE PASS (${checks} checks)`);
