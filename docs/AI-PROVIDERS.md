# MADA AI providers — free tiers, honest limits

Checked 2026-12-17. **No free AI API is unlimited.** Merging several free
providers multiplies the daily allowance and adds failover; it does not
remove limits. Any service promising unlimited free credits should be
treated as untrustworthy (abuse of someone else's keys, or a bait trial).

## What is wired in `api/ai/[action].js`

Three free providers first, existing two as backup. A provider whose key is
absent from the environment is disabled quietly — nothing breaks.

| Provider | Env var | Default model | Free limits (checked 2026-12-17) |
| --- | --- | --- | --- |
| Groq | `GROQ_API_KEY` | `llama-3.3-70b-versatile` | ~30 req/min, ~1,000 req/day per model, token caps per minute/day; no card |
| OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` (Free Models Router) | 20 req/min, **50 req/day** (1,000/day only after buying ≥$10 credits once); no card for 50/day |
| SambaNova | `SAMBANOVA_API_KEY` | `gpt-oss-120b` | 20 req/min, **20 req/day and 200K tokens/day per model**, only while no payment method is linked; models are Preview/evaluation |
| Gemini (backup) | `GEMINI_API_KEY` | `gemini-flash-latest` | Free tier, per-project limits not published; free-tier prompts may be used to improve Google products, so it is excluded for private/region-blocked requests |
| Cloudflare (backup) | `CF_ACCOUNT_ID` + `CF_API_TOKEN` | `@cf/meta/llama-3.1-8b-instruct` | Workers AI free allocation ~10,000 Neurons/day |

Routing: fast/simple → Groq, OpenRouter, SambaNova, Cloudflare, Gemini.
Deep/code/analysis → SambaNova, OpenRouter, Groq, Gemini, Cloudflare.
Failover happens before the first token on any error (including 429);
a provider that fails is cooled down in `ai_provider_state` (60s, or until
end of day when the error says daily quota), and providers past 80% of
their known daily cap are deprioritised. Optional `*_MODEL` env overrides
exist per provider, except OpenRouter: only `openrouter/free` or a model id
ending in `:free` is accepted — **a paid OpenRouter model can never be
configured**, so no balance can ever be charged by accident.

## Testing a key before relying on it

`POST /api/ai/provider-health` with a signed-in user's bearer token (admin
only when `AI_ADMIN_USER_IDS` is set) sends one tiny `ping` request
(max 1 output token) to each configured provider and returns per provider:
`configured`, `ok`, HTTP `status`, and `model`. Keys and provider error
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
