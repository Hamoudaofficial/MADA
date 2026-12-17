/* MADA feed cache — social-platform style, public data only.
   Strategy (docs/CACHE-STRATEGY.md): instant render from cache, then a
   background "since newest" sync. Only public posts + public profiles are
   stored, keyed per user id. Money/subscriptions/points/gifts/AI-credit and
   every POST/transaction are network-only and never touch this cache. */
(function () {
  var MAX = 200, SYNC_MS = 5 * 60 * 1000;
  var COLS = "id,author_id,body,created_at,visibility,kind,link_url,poll_options,media_urls,view_count";
  var PROF = "id,username,display_name,official_badge,verified_badge,pioneer_badge,verification_type,is_official,avatar_url";
  var FIELDS = COLS.split(",");
  function key(uid) { return "mada_feed_" + uid; }
  function clean(p) {
    if (!p || !p.id || p.promoted || (p.visibility && p.visibility !== "public")) return null;
    var o = {}; FIELDS.forEach(function (f) { if (p[f] !== undefined) o[f] = p[f]; });
    if (p.profile) { o.profile = {}; PROF.split(",").forEach(function (f) { if (p.profile[f] !== undefined) o.profile[f] = p.profile[f]; }); }
    return o;
  }
  function read(uid) {
    try { var d = JSON.parse(localStorage.getItem(key(uid)) || "null"); return d && Array.isArray(d.posts) ? d : { t: 0, posts: [] }; }
    catch (e) { return { t: 0, posts: [] }; }
  }
  function write(uid, posts) {
    try {
      var seen = {}, out = [];
      posts.forEach(function (p) { var c = clean(p); if (c && !seen[c.id]) { seen[c.id] = 1; out.push(c); } });
      out.sort(function (a, b) { return a.created_at === b.created_at ? (a.id < b.id ? 1 : -1) : (a.created_at < b.created_at ? 1 : -1); });
      localStorage.setItem(key(uid), JSON.stringify({ t: Date.now(), posts: out.slice(0, MAX) }));
    } catch (e) { /* quota/private mode: cache is best-effort */ }
  }
  function merge(uid, add, front) {
    if (!uid || !add || !add.length) return;
    var cur = read(uid).posts, have = {};
    cur.forEach(function (p) { have[p.id] = 1; });
    var nw = add.filter(function (p) { return p && !have[p.id]; });
    if (nw.length) write(uid, front ? nw.concat(cur) : cur.concat(nw));
    else write(uid, cur); /* refresh sync timestamp */
  }
  window.MadaCache = {
    MAX: MAX, SYNC_MS: SYNC_MS, COLS: COLS, PROF: PROF,
    getPosts: async function (uid) { return uid ? read(uid).posts : []; },
    fresh: async function (uid) { var d = read(uid); return d.posts.length > 0 && Date.now() - d.t < SYNC_MS; },
    putFull: async function (uid, posts) { if (uid) write(uid, posts || []); },
    putNew: async function (uid, posts) { merge(uid, posts, true); },
    putOlder: async function (uid, posts) { merge(uid, posts, false); },
    newest: function (ps) { var m = (ps || []).filter(function (p) { return !p.promoted; })[0]; return m ? { created_at: m.created_at, id: m.id } : null; },
    oldest: function (ps) { var a = (ps || []).filter(function (p) { return !p.promoted; }), m = a[a.length - 1]; return m ? { created_at: m.created_at, id: m.id } : null; },
    fetchPage: function (sb, o) {
      o = o || {};
      var q = sb.from("posts").select(COLS).is("deleted_at", null).eq("visibility", "public");
      if (o.since) q = q.or("created_at.gt." + o.since.created_at + ",and(created_at.eq." + o.since.created_at + ",id.gt." + o.since.id + ")");
      return q.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(o.limit || 50);
    },
    clear: async function () {
      try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf("mada_feed_") === 0) localStorage.removeItem(k); } } catch (e) {}
    },
    /* Downscale + WebP before upload; any failure returns the original file. */
    toWebP: async function (f) {
      try {
        if (!f || !/^image\/(png|jpeg|webp)$/.test(f.type) || f.size < 300000) return f;
        var bmp = await createImageBitmap(f), sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
        if (sc >= 1 && f.type === "image/webp") return f;
        var c = document.createElement("canvas");
        c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        var blob = await new Promise(function (r) { c.toBlob(r, "image/webp", 0.82); });
        return blob && blob.size < f.size ? new File([blob], f.name.replace(/\.\w+$/, ".webp"), { type: "image/webp" }) : f;
      } catch (e) { return f; }
    }
  };
})();
/* Register the service worker early (push reuses the same registration).
   A new worker activates immediately; reload once so fresh assets apply. */
if ("serviceWorker" in navigator) {
  var hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (!hadController || document.querySelector("textarea:focus,input:focus,[contenteditable]:focus")) return;
    try { if (sessionStorage.getItem("mada_sw_reload")) return; sessionStorage.setItem("mada_sw_reload", "1"); } catch (e) {}
    location.reload();
  });
  addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
}
