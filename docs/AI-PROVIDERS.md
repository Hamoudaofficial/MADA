# MADA AI providers — free tiers, honest limits

Checked 2026-12-17. **No free AI API is unlimited.** Merging several free
providers multiplies the daily allowance and adds failover; it does not
remove limits. Any service promising unlimited free credits should be
treated as untrustworthy (abuse of someone else's keys, or a bait trial).

## What is wired in `api/ai/[action].js`

Three free providers first, existing two as backup. A provider whose key is
absent from the environment is disabled quietly — nothing breaks.

| Provider | Env var | Models in the chain (in order) | Free limits (checked 2026-12-17) |
| --- | --- | --- | --- |
| Groq | `GROQ_API_KEY` | `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` | ~30 req/min, ~1,000 req/day **per model**, token caps per minute/day; no card. (Llama 3.3 70B left the free tier 2026-08-16, so it is not in the chain.) |
| OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` (Free Models Router), `nvidia/nemotron-3-ultra-550b-a55b:free`, `google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-lightning:free` | 20 req/min, **50 req/day per account** (1,000/day only after buying ≥$10 credits once); no card for 50/day. The cap is account-wide: extra `:free` models cover a model outage, they do not multiply the 50. |
| SambaNova | `SAMBANOVA_API_KEY` | `gpt-oss-120b`, `gemma-4-31B-it` | 20 req/min, **20 req/day and 200K tokens/day per model**, only while no payment method is linked; models are Preview/evaluation |
| Gemini (backup) | `GEMINI_API_KEY` | `gemini-flash-latest` | Free tier, per-project limits not published; free-tier prompts may be used to improve Google products, so it is excluded for private/region-blocked requests |
| Cloudflare (backup) | `CF_ACCOUNT_ID` + `CF_API_TOKEN` | `@cf/meta/llama-3.1-8b-instruct` | Workers AI free allocation ~10,000 Neurons/day, account-wide |

**11 model alternatives in total** when every key is configured
(3 Groq + 4 OpenRouter + 2 SambaNova + Gemini + Cloudflare); fewer when a
key is absent, since that provider is skipped quietly.

Routing: fast/simple → Groq, OpenRouter, SambaNova, Cloudflare, Gemini.
Deep/code/analysis → SambaNova, OpenRouter, Groq, Gemini, Cloudflare.
One configuration list (`CFG` in `api/ai/[action].js`) and one failover
engine walk the chain: providers in priority order, each provider's models
rotated least-used-first and interleaved tier by tier, so when one model's
daily credit ends the next alternative answers immediately and the AI only
stops when **every** alternative is exhausted — then the UI says so honestly
and points at the daily reset. Per-model usage and cooldowns live in
`ai_provider_state` under `provider:model` keys (plus a `provider:*`
sentinel for account-wide caps); rows are day-scoped, so counters and blocks
reset at the daily renewal. A model at its known daily cap is skipped, one
past 80% goes last, a daily-quota 429 or a vanished model (404) benches that
model until renewal, an auth failure (401/403) benches the provider, and
other failures cool down for 60s. Failover happens before the first token
on any error, inside a 30s (fast) / 45s overall chain deadline. Optional
`*_MODEL` env overrides are tried first, then the configured fallbacks —
except OpenRouter, where only `openrouter/free` or a model id ending in
`:free` is accepted: **a paid OpenRouter model can never be configured**,
so no balance can ever be charged by accident.

## Testing a key before relying on it

`POST /api/ai/provider-health` with a signed-in admin's bearer token sends
one tiny `ping` request. It fails closed: unless `AI_ADMIN_USER_IDS` is set
and contains the caller's user id, it returns 403 — provider configuration
and status are never exposed to ordinary signed-in users, and nobody else
can trigger probe requests against the provider keys. The check
(max 1 output token) to each configured provider and returns per provider:
`configured`, `ok`, HTTP `status`, `model`, and `alternatives` (how many models that provider contributes to the chain; only the first is probed, so the check burns one request per provider). Keys and provider error
bodies are never returned. Results are cached 5 minutes so the check
itself cannot burn quota. Unconfigured providers report
`configured:false` without any request.

Setup for a new key: create it at the provider, paste it into Vercel
Environment Variables as a Secret (Production), redeploy, then call the
health check and confirm `ok:true` before announcing anything. Never send
a key in chat or commit it.

## Researched and rejected

- **GitHub Models**: fully retired 2026-07-30 (playground, catalog,
  inference API, BYOK). Old free limits were 15 req/min and 150 req/day
  (low tier) / 50/day (high tier), prototyping only. There are no GitHub
  AI credits to use.
- **Hugging Face Inference Providers**: free accounts get **no** monthly
  inference credits; PRO ($9/mo) includes $2. Not a free source.
- **Cerebras**: $5 trial credit only after adding a verified payment
  method, expires in 30 days. Not a standing free tier.
- OpenAI/Anthropic: no free API tier.

Limits change often; re-check provider docs before relying on numbers.
When MADA outgrows the summed free allowance (~1,000+ short chats/day at
best), the honest next step is one paid provider, not more free accounts —
creating multiple accounts to evade limits violates provider terms.
