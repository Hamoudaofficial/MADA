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
const assets = [...html.matchAll(/(?:src|href)="(\/src\/[^"]+)"/g)].map(m => m[1].slice(1));
ok(assets.length > 40, `index references ${assets.length} local assets`);
for (const a of assets) ok(existsSync(join(root, a)), `asset exists: ${a}`);
const at = name => assets.findIndex(a => a.endsWith(name));
ok(at("01-app-core.js") < at("01c-subscriptions.js"), "subscriptions load after app-core");
ok(at("01c-subscriptions.js") < at("02-settings.js"), "subscriptions load before settings");
ok(at("26-polish.css") < at("27-design-system.css"), "design system loads after polish");

// 2b) CSP must allow the exact pinned Supabase script; a prefix ending in
// "@2/" does not match "@2" or "@2.x.y/..." and previously blanked Preview.
ok(html.includes('src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js"'), "Supabase CDN script is pinned to a concrete file");
ok(html.includes("script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/"), "CSP allows the pinned Supabase script path");
ok(!html.includes('supabase-js@2/"') && !html.includes('supabase-js@2/ https:'), "CSP has no non-matching Supabase @2 prefix");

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
ok(ai.includes("لا يعلنها"), "AI does not invent per-message unit cost");

// 5) Feed video: a failed HLS library load must not poison later retries.
const core = read("src/js/01-app-core.js");
ok(core.includes("if(madaVP.lib===pr)madaVP.lib=null"), "HLS library failure clears cached promise");
ok(core.includes("recoverMediaError"), "HLS media error recovery is wired");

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

console.log(`\nSMOKE PASS (${checks} checks)`);
