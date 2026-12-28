# NetLEARN

Learn computer networking through adaptive explanations in French and Moroccan Darija.

## Phase 1 — AI tutor

Two clearly separate modes:
- **Aperçu local:** prepared lessons for OSI, switch/hub, TCP/UDP and encapsulation.
  No network request or credentials needed.
- **Tuteur IA:** live, streaming answers with recent conversation context, adaptive teaching
  strategies, French exam definitions and Markdown formatting. No persistent memory or verified
  grading yet. Live mode is private, opt-in, and disabled by default.

## Run locally

Requires Node.js 22 or later and npm.

```sh
npm ci
npm run dev
```

Visit http://localhost:3000.

### Enable live AI privately

1. Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`).
2. Create an API key at https://platform.openai.com/api-keys and set `OPENAI_API_KEY`
   in that file. API usage is billed separately from ChatGPT.
3. Set `OPENAI_MODEL` to a Responses API-compatible text model available to your API project.
4. Generate a separate random access code:
   `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
   Set `NETLEARN_TUTOR_ACCESS_CODE` to its value (24–128 URL-safe characters).
5. Set `NETLEARN_ENABLE_LIVE_AI=true` and restart the development server.
6. Select **Tuteur IA** and enter the independent access code, never the API key.

Never commit or share .env.local, keys, or the access code. Do not enable live mode on a public
deployment before proper authentication and distributed abuse/cost controls. In this phase,
limits are 10 authorized requests/minute and 2 concurrent requests per process;
each upstream call has a 1,800-output-token budget and a 60-second deadline.
The browser sends recent conversation turns to OpenAI; `store: false` disables Responses
API state storage but does not promise zero provider retention. Avoid sensitive data.

### Checks

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Tests use mocked streams, not paid API calls. See `docs/ai-evaluation.md` to perform the
separate live pedagogical evaluation before claiming quality targets.

## Architecture
- `src/app`: app shell and server route
- `src/components/tutor`: responsive tutor interface and streaming client
- `src/lib/pedagogy`: authored lessons and teaching strategies
- `src/lib/ai`: request/stream contracts, guarded server service and provider adapter
- `tests`: regression tests
- `docs/roadmap.md`: staged plan

## Next milestone
Phase 2 adds a reviewed curriculum, structured concept graph and reference facts for
technical accuracy. Interactive diagrams, assessment and persistent memory follow later.
