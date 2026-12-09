# The Agent Trio — AI Event Planner

A collaborative multi-agent event planner built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Zod**, **Google Gemini**, and **Groq**.

## How It Works

`POST /api/plan` runs three server-side AI agents sequentially:

1. **Mastermind (Gemini)** — breaks the event brief into ordered tasks, dependencies, priorities, and due dates.
2. **Workhorse (Groq)** — generates a dated execution schedule, category budget allocations, and an actionable checklist.
3. **Devil's Advocate (Gemini)** — reviews the draft for omissions, date conflicts, and budget cap violations.

If the first review flags issues or deterministic checks fail, Workhorse runs **one** revision pass and Devil's Advocate reviews it once more. Financial totals are always computed server-side in integer cents.

## Load Balancing & Failover

- **API Key Pools:** Set comma-separated `GEMINI_API_KEYS` and/or `GROQ_API_KEYS` to distribute concurrent traffic round-robin across multiple API keys and fail over automatically on `429` / `503`.
- **Model Load Balancing & Failover:** Set `GEMINI_LOAD_BALANCE=true` to rotate across `[GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS]`, and `GROQ_FALLBACK_MODELS` (defaults to `llama-3.3-70b-versatile`) for automatic Workhorse failover.

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example`:

   ```bash
   cp .env.example .env.local
   ```

3. Fill in your server-side API keys in `.env.local`:
   - `GEMINI_API_KEY` (required, or `GEMINI_API_KEYS` comma-separated pool)
   - `GEMINI_MODEL` (optional, defaults to `gemini-3.1-flash-lite`)
   - `GEMINI_FALLBACK_MODELS` (optional, defaults to `gemini-flash-lite-latest,gemini-3-flash-preview`)
   - `GEMINI_LOAD_BALANCE` (optional, set `true` to round-robin across Gemini models)
   - `GROQ_API_KEY` (required, or `GROQ_API_KEYS` comma-separated pool)
   - `GROQ_MODEL` (optional, defaults to `openai/gpt-oss-120b`)
   - `GROQ_FALLBACK_MODELS` (optional, defaults to `llama-3.3-70b-versatile`)
   - `PLANNING_TIMEOUT_MS` (optional, defaults to `50000`)

4. Run the development server:

   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — start local Next.js dev server
- `npm run build` — build production bundle (`next build --webpack`)
- `npm run start` — run production server
- `npm run typecheck` — run `tsc --noEmit`
- `npm run lint` — run ESLint
- `npm test` — run Vitest unit and route integration tests

## Deployment

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for Vercel deployment instructions and environment variable requirements.
