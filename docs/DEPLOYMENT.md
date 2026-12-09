# Deployment

## Environment variables

Configure in local `.env.local` (gitignored) and in Vercel Project Settings. Never use a `NEXT_PUBLIC_` prefix for provider credentials.

| Name | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server-side Gemini authentication for Mastermind and Devil's Advocate. |
| `GEMINI_MODEL` | Recommended | Supported Gemini model identifier used by the adapter. |
| `XAI_API_KEY` | Yes | Server-side xAI authentication for Workhorse. |
| `XAI_MODEL` | Recommended | Supported xAI model identifier used by the adapter. |
| `PLANNING_TIMEOUT_MS` | No | Overall route budget; use a bounded value compatible with the selected Vercel plan. |

Model IDs and endpoint behavior must be checked against current provider docs during implementation. Never commit `.env.local` or print secret values in CI logs.

## GitHub workflow

1. Initialize the repository, commit the documentation and subsequent implementation, and push to GitHub.
2. Protect the deployment branch as appropriate for the team. Use pull requests for changes and require CI checks before merging.
3. CI installs the lockfile-pinned dependencies, runs formatting/lint, type-check, unit/integration tests with mocked providers, and production build. CI does not need live provider keys.
4. Store any required CI secrets in GitHub Actions secrets, only if a workflow truly needs them. Keep production provider keys in Vercel, not repository files.

## Vercel deployment

1. Import the GitHub repository into Vercel and select the Next.js framework preset (App Router).
2. Add the production and preview provider environment variables in Vercel settings; use separate provider keys where available.
3. Set the project's Node.js runtime to a version supported by the chosen Next.js and provider SDK versions. Ensure the function timeout covers sequential calls plus the single correction pass within the account plan's limit.
4. Deploy a preview and verify form validation, mocked/controlled planning flow, safe configuration errors, and no browser bundle exposure of provider keys.
5. Merge to the production branch or promote the verified preview to deploy production. Confirm health through a real request with valid keys, while controlling provider spend.
6. For key rotation, update Vercel environment settings and redeploy. Review logs for safe error codes and latency; do not log prompts or secrets.

## MVP operational limits

No database means plans are not saved server-side. No authentication means the public endpoint can incur provider usage. Set reasonable request/body/time limits and provider-side usage controls before sharing the public URL; any later abuse protection or persistence is outside this no-auth/no-database MVP scope.
