# NetLEARN

Learn computer networking through adaptive explanations in French and Moroccan Darija.

## Phase 5 — Student accounts and memory

Optional Supabase Auth and PostgreSQL storage provide email/password accounts, explicit privacy consent, manually saved chats, lesson visits and formative results. See `docs/student-memory.md` for required migration and Vercel/server configuration. Accounts are disabled by default; real-project verification is required before enabling production accounts.

## Phase 4 — Formative assessment

The **Entraînement** page offers quizzes across all 25 concepts, three case-study formats, a mixed practice exam, deterministic rubric grading on 10 or 20, French/Darija corrections and targeted retry exercises. No account or API key required. Answers are structured, not unrestricted prose; results are formative and can be saved manually after opting in to student memory. See `docs/assessment.md`.

## Phase 3 — Interactive networking lab

The **Laboratoire** page provides seven deterministic offline networking simulations, including hub/switch, MAC learning, VLAN, topologies, OSI, TCP and cut-through vs store-and-forward. See `docs/labs.md` for the model limitations.

The **Cours** library provides 25 concepts across 16 modules, French and Darija explanations, exam definitions, prerequisites, misconception corrections and technical references without credentials.

Two clearly separate chat modes:
- **Aperçu local:** prepared lessons for OSI, switch/hub, TCP/UDP and encapsulation.
  No network request or credentials needed.
- **Tuteur IA:** live, streaming answers with recent conversation context, adaptive teaching
  strategies, French exam definitions, Markdown formatting, retrieved curriculum references and deterministic IPv4 CIDR calculations. No automatic persistent memory or AI grading. Live mode is private, opt-in, and disabled by default.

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
- `src/lib/pedagogy`: authored preview lessons and teaching strategies
- `src/lib/student`: consent-aware memory service, Supabase server adapter and authenticated HTTP boundaries
- `src/lib/assessment`: authored questions, case generation and deterministic rubrics
- `src/lib/labs`: deterministic network-state and diagram scenarios
- `src/lib/knowledge`: curriculum, references, prerequisite graph, retrieval and IPv4 calculator
- `src/lib/ai`: request/stream contracts, guarded server service and provider adapter
- `tests`: regression tests
- `docs/roadmap.md`: staged plan

## Next milestone
Phase 6 adds evidence-based mastery tracking after live Phase 5 setup and acceptance checks. See `docs/student-memory.md`. See `docs/curriculum.md` for curriculum scope and limits.
