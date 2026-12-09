# Deployment

## Environment variables

Configure in local `.env.local` (gitignored) and in Vercel Project Settings (**Settings → Environment Variables**). Never use a `NEXT_PUBLIC_` prefix for provider credentials.

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | — | Server-side Gemini authentication for Mastermind and Devil's Advocate. |
| `GEMINI_MODEL` | Recommended | `gemini-4-hydrogen` | Primary Gemini model identifier (`gemini-4-hydrogen`, `gemini-3.1-flash-lite`, etc.). |
| `GEMINI_FALLBACK_MODELS` | No | `gemini-3.1-flash-lite,gemini-3-flash-preview,gemini-flash-lite-latest` | Comma-separated Gemini fallback models used automatically on transient 503/429/timeout. |
| `GROQ_API_KEY` | Yes | — | Server-side Groq authentication for Workhorse. |
| `GROQ_MODEL` | Recommended | `openai/gpt-oss-120b` | Supported Groq model identifier used by the adapter. |
| `PLANNING_TIMEOUT_MS` | No | `50000` | Overall orchestrator budget in milliseconds (clamped between `5000` and `290000`). |

Never commit `.env`, `.env.local`, or print secret values in CI logs or responses.

## Vercel configuration

No `vercel.json` is required:

- **Framework Preset:** Next.js (auto-detected)
- **Build Command:** `npm run build` (`next build --webpack`)
- **Output Directory:** `.next` (default)
- **Runtime & Function Limits:** `src/app/api/plan/route.ts` explicitly sets `export const runtime = "nodejs"`, `export const dynamic = "force-dynamic"`, and `export const maxDuration = 60`.
  - Keep `PLANNING_TIMEOUT_MS` at `50000` (50s) when deploying with `maxDuration = 60` so the orchestrator aborts cleanly with `504 PLANNING_TIMEOUT` before Vercel terminates the function.
  - On Vercel Pro, you may increase `maxDuration` and `PLANNING_TIMEOUT_MS` if using slower reasoning models.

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
4. Add `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL`, and optionally `PLANNING_TIMEOUT_MS` for Production and Preview environments.
5. Trigger **Deploy** and verify:
   - `GET /api/health` returns `200` with `{"status":"ok","application":"agent-trio"}`.
   - Submitting an invalid form returns `400 INVALID_REQUEST` without calling providers.
   - Submitting a valid event brief returns a validated plan, computed budget summary, and Devil's Advocate review.

## MVP operational limits

- No database or authentication is included in the MVP.
- `POST /api/plan` enforces a 32 KB request cap and a per-instance sliding-window rate limiter (`10` requests/minute/IP). Configure provider-side spend limits and Vercel Firewall rules before sharing a public URL widely.
