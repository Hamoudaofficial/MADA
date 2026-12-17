// MADA AI plan-credit deduction, without moving the service-role key anywhere:
// Supabase injects SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY
// into Edge Functions automatically, so the key never leaves Supabase.
// The caller (Vercel api/ai) forwards the signed-in user's own access token;
// identity is verified here and ai_consume/ai_refund run ONLY for that user,
// never for an id supplied in the body.
const URL_ = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const MAX_UNITS = 100;
const INTERNAL = Deno.env.get("MADA_INTERNAL_SECRET") ?? "";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "bad_request" });
  if (!URL_ || !ANON || !SERVICE) return json(503, { error: "providers_busy" });

  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return json(401, { error: "unauthorized" });

  // Verify the token and extract the identity from it — the body never names a user.
  let userId = "";
  try {
    const r = await fetch(`${URL_}/auth/v1/user`, {
      signal: AbortSignal.timeout(5000),
      headers: { apikey: ANON, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return json(401, { error: "unauthorized" });
    const u = await r.json().catch(() => null);
    userId = u && typeof u.id === "string" ? u.id : "";
  } catch {
    return json(503, { error: "providers_busy" });
  }
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return json(401, { error: "unauthorized" });

  let body: { action?: unknown; units?: unknown } = {};
  try { body = await req.json(); } catch { return json(400, { error: "bad_request" }); }
  // Refund mints credit back, so a user token alone must never authorize it:
  // only our server (Vercel api/ai) may refund, proven by a shared secret
  // header. No secret configured = refunds disabled (fail closed).
  if (body.action === "refund") {
    const given = req.headers.get("x-mada-internal") ?? "";
    let ok = INTERNAL.length >= 16 && given.length === INTERNAL.length;
    if (ok) { let d = 0; for (let i = 0; i < INTERNAL.length; i++) d |= INTERNAL.charCodeAt(i) ^ given.charCodeAt(i); ok = d === 0; }
    if (!ok) return json(403, { error: "bad_request" });
  }
  const action = body.action === "consume" ? "ai_consume" : body.action === "refund" ? "ai_refund" : "";
  const units = Math.ceil(Number(body.units));
  if (!action || !Number.isFinite(units) || units < 1 || units > MAX_UNITS) {
    return json(400, { error: "bad_request" });
  }

  try {
    const r = await fetch(`${URL_}/rest/v1/rpc/${action}`, {
      method: "POST",
      signal: AbortSignal.timeout(6000),
      headers: {
        apikey: SERVICE,
        Authorization: `Bearer ${SERVICE}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_user: userId, p_units: units }),
    });
    const data = await r.json().catch(() => null);
    if (!r.ok) {
      const message = (data && (data.message || data.hint)) || "";
      const code = /insufficient_ai_credits/.test(message)
        ? "insufficient_ai_credits"
        : /fair_use_exceeded/.test(message)
        ? "fair_use_exceeded"
        : "providers_busy";
      return json(code === "providers_busy" ? 503 : 402, { error: code });
    }
    return json(200, data ?? { ok: true });
  } catch {
    return json(503, { error: "providers_busy" });
  }
});
