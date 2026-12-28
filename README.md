# NetLEARN

Learn computer networking through adaptive explanations in French and Moroccan Darija.

## Phase 0 — Foundation

A mobile-responsive Next.js / TypeScript application with a deterministic, credential-free tutoring preview. It supports four authored topics: OSI, switch/hub, TCP/UDP and encapsulation. Follow-up examples, simpler explanations and French exam definitions are supported within those topics. This is **not an AI tutor yet**. Conversations exist only in browser component state; there is no account, course upload, official grading or persistent memory.

## Run locally

Requires Node.js 22 or later and npm.

```sh
npm ci
npm run dev
```

Visit http://localhost:3000.

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

No API keys are needed for Phase 0. See `.env.example` for planned server-only provider configuration.

## Architecture

- `src/app`: application shell and styling
- `src/components/tutor`: responsive interactive tutor preview
- `src/lib/pedagogy`: authored lessons and deterministic follow-up strategy
- `src/lib/ai`: future server-side AI boundary
- `src/types`: shared types
- `tests`: regression tests
- `docs/roadmap.md`: staged plan

## Next milestone

Phase 1 replaces the limited preview with a streaming server-side AI tutor, with explicit failure states and French/Darija evaluations. The preview will remain a separate offline mode.
