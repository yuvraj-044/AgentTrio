# The Agent Trio — AI Event Planner

A collaborative multi-agent event planner built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Zod**, **Google Gemini**, and **Groq**.

## How It Works

`POST /api/plan` runs three server-side AI agents sequentially:

1. **Mastermind (Gemini)** — breaks the event brief into ordered tasks, dependencies, priorities, and due dates.
2. **Workhorse (Groq)** — generates a dated execution schedule, category budget allocations, and an actionable checklist.
3. **Devil's Advocate (Gemini)** — reviews the draft for omissions, date conflicts, and budget cap violations.

If the first review flags issues or deterministic checks fail, Workhorse runs **one** revision pass and Devil's Advocate reviews it once more. Financial totals are always computed server-side in integer cents.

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
   - `GEMINI_API_KEY` (required)
   - `GEMINI_MODEL` (optional, defaults to `gemini-4-hydrogen`)
   - `GEMINI_FALLBACK_MODELS` (optional, defaults to `gemini-3.1-flash-lite,gemini-3-flash-preview,gemini-flash-lite-latest`)
   - `GROQ_API_KEY` (required)
   - `GROQ_MODEL` (optional, defaults to `openai/gpt-oss-120b`)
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
