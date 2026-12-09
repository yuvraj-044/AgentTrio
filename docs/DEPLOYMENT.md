# Deployment

## Environment variables

Configure in local `.env.local` (gitignored) and in Vercel Project Settings (**Settings → Environment Variables**). Never use a `NEXT_PUBLIC_` prefix for provider credentials.

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes* | — | Primary server-side Gemini API key (*or provide `GEMINI_API_KEYS`). |
| `GEMINI_API_KEYS` | Optional | — | Comma-separated Gemini API key pool for round-robin load balancing & `429`/`503` failover. |
| `GEMINI_MODEL` | Recommended | `gemini-3.1-flash-lite` | Primary Gemini model identifier (`gemini-3.1-flash-lite`, `gemini-flash-lite-latest`, etc.). |
| `GEMINI_FALLBACK_MODELS` | No | `gemini-flash-lite-latest,gemini-3-flash-preview` | Comma-separated Gemini fallback models used automatically on transient `503`/`429`/timeout. |
| `GEMINI_LOAD_BALANCE` | No | `false` | Set `true` in Vercel to round-robin incoming requests across Gemini primary + fallback models. |
| `GROQ_API_KEY` | Yes* | — | Primary server-side Groq API key (*or provide `GROQ_API_KEYS`). |
| `GROQ_API_KEYS` | Optional | — | Comma-separated Groq API key pool for round-robin load balancing & `429` failover. |
| `GROQ_MODEL` | Recommended | `openai/gpt-oss-120b` | Primary Groq model identifier used by Workhorse. |
| `GROQ_FALLBACK_MODELS` | No | `llama-3.3-70b-versatile` | Comma-separated Groq fallback models used on rate-limit or availability errors. |
| `PLANNING_TIMEOUT_MS` | No | `50000` | Overall orchestrator budget in milliseconds (clamped between `5000` and `290000`). |

Never commit `.env`, `.env.local`, or print secret values in CI logs or responses.

## Vercel configuration

No `vercel.json` is required:

- **Framework Preset:** Next.js (auto-detected)
- **Build Command:** `npm run build` (`next build --webpack`)
- **Output Directory:** `.next` (default)
- **Runtime & Function Limits:** `src/app/api/plan/route.ts` explicitly sets `export const runtime = "nodejs"`, `export const dynamic = "force-dynamic"`, and `export const maxDuration = 60`.
  - Enable **Fluid Compute** under **Vercel → Project → Settings → Functions** so `maxDuration = 60` is active on Hobby/Pro.
  - Keep `PLANNING_TIMEOUT_MS` at `50000` (50s) when deploying with `maxDuration = 60` so the orchestrator aborts cleanly with `504 PLANNING_TIMEOUT` before Vercel terminates the function.
- **Traffic & Load Balancing on Vercel:**
  - Vercel automatically scales serverless function instances horizontally across concurrent requests.
  - Enable `GEMINI_LOAD_BALANCE=true` (and optionally add multiple keys in `GEMINI_API_KEYS` / `GROQ_API_KEYS`) so concurrent users don't exhaust a single model's or single key's RPM quota.
  - Configure **Vercel Firewall → Attack Challenge Mode / Rate Limiting** on `/api/plan` in addition to the built-in per-instance sliding-window rate limiter (`10` req/min/IP).

## Pre-deploy verification

Run all checks locally before pushing:

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

## GitHub & Vercel deployment steps

1. Verify `git status` shows no `.env` or `.env.local` files tracked.
2. Push to GitHub (`git push origin main`).
3. In Vercel, click **Add New… → Project** and import your GitHub repository (`Next.js` preset).
4. Add the Environment Variables listed above for Production and Preview environments.
5. Trigger **Deploy** and verify:
   - `GET /api/health` returns `200` with `{"status":"ok","application":"agent-trio"}`.
   - Submitting an invalid form returns `400 INVALID_REQUEST` without calling providers.
   - Submitting a valid event brief returns a validated plan, computed budget summary, and Devil's Advocate review.
