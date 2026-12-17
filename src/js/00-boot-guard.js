/* MADA boot guard — must load immediately before 01-app-core.js.
   If the pinned Supabase CDN script failed (network, CDN outage, CSP),
   window.supabase is undefined and app-core would throw on its first
   createClient() call, leaving a blank page after the loader hides.
   This guard turns that dead end into a clear, recoverable error state.
   When the library loaded normally it is a no-op. */
(function () {
  if (window.supabase && typeof window.supabase.createClient === "function") return;
  window.__madaBootFailed = true;

  var lang = "ar";
  try {
    var saved = JSON.parse(localStorage.getItem("mada_local_v1") || "null");
    if (saved && saved.lang) lang = saved.lang;
    else lang = (navigator.language || "ar").slice(0, 2) === "ar" ? "ar" : "en";
  } catch (e) { /* keep Arabic default */ }
  var ar = lang !== "en";
  var X = ar
    ? {
        title: "تعذّر بدء مَدى",
        body: "لم تُحمّل مكتبة الاتصال بالخادم، فلا يمكن فتح المنصة الآن. تحقق من اتصالك ثم أعد تحميل الصفحة.",
        retry: "إعادة تحميل الصفحة"
      }
    : {
        title: "MADA could not start",
        body: "The server connection library did not load, so the platform cannot open right now. Check your connection, then reload the page.",
        retry: "Reload the page"
      };

  function el(tag, css, text) {
    var n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (text) n.textContent = text;
    return n;
  }

  var wrap = el("div",
    "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;" +
    "justify-content:center;padding:24px;background:var(--bg,#05070d);" +
    "color:var(--tx,#f2f7fa);font:inherit;text-align:center");
  wrap.id = "mada-boot-error";
  wrap.dir = ar ? "rtl" : "ltr";
  wrap.setAttribute("role", "alertdialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.setAttribute("aria-labelledby", "mada-boot-error-title");

  var card = el("div",
    "max-width:420px;width:100%;padding:32px 24px;border:1px solid var(--line,rgba(148,184,205,.22));" +
    "border-radius:24px;background:var(--card,#0b101c)");
  var brand = el("div",
    "font-size:.8rem;font-weight:600;letter-spacing:.35em;color:var(--mut,#a7b6c2);margin-bottom:16px",
    "MADA");
  var title = el("h1", "font-size:1.35rem;line-height:1.4;margin:0 0 12px", X.title);
  title.id = "mada-boot-error-title";
  var body = el("p",
    "font-size:.95rem;line-height:1.7;color:var(--mut,#a7b6c2);margin:0 0 24px", X.body);
  var btn = el("button",
    "min-height:48px;width:100%;border:0;border-radius:999px;cursor:pointer;" +
    "font:inherit;font-weight:600;background:var(--gold,#6fe0ee);color:#04121a",
    X.retry);
  btn.type = "button";
  btn.addEventListener("click", function () { location.reload(); });

  card.appendChild(brand);
  card.appendChild(title);
  card.appendChild(body);
  card.appendChild(btn);
  wrap.appendChild(card);
  document.body.appendChild(wrap);
  if (btn.focus) btn.focus();
})();
