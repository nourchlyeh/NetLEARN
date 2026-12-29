# Phase 5 — Supabase Auth and PostgreSQL student memory

NetLEARN uses Supabase Auth with a dedicated server-side storage client, a PostgreSQL migration, and Vercel-compatible Next.js Route Handlers. The feature is disabled until configured, so anonymous study and local preview remain available. No cloud resources have been provisioned by this implementation.

## Setup (local or Vercel)
1. Create or select a Supabase project. In the SQL editor run the migration `supabase/migrations/202612290001_student_memory.sql` once in the intended project. Review it before applying; it creates a table and a compare-and-set function.
2. In Supabase Auth, enable email/password sign-up and email confirmation. Set Site URL to the exact application origin and allow `<origin>/auth/callback` as a redirect URL. The built-in PKCE confirmation flow expects the email link to open in the same browser. Configure production SMTP, rate limits, email templates and abuse protection before inviting students.
3. Copy `.env.example` to `.env.local` for development, or create the following **server-side** Vercel environment variables. Never commit or paste real keys into chat:
   - `NETLEARN_ENABLE_ACCOUNTS=true`
   - `NETLEARN_APP_ORIGIN=http://localhost:3000` locally, or the exact canonical HTTPS origin in Vercel. Do not use arbitrary preview URLs without deliberate configuration.
   - `SUPABASE_URL`: project API URL.
   - `SUPABASE_PUBLISHABLE_KEY`: publishable/anon key.
   - `SUPABASE_SECRET_KEY`: server-only secret key (legacy service-role key also supported). Never prefix it with NEXT_PUBLIC or use it in the browser.
4. Restart or redeploy. Visit `/account`, create a test account, verify email, sign in, explicitly enable each category and save a completed chat, lesson visit and practice result. Confirm a second account cannot read or delete the first account's data.
5. Production remains gated on real-project verification, including password recovery, account deletion policy, backups, quota/rate limits, audit monitoring, session revocation tests, and deployed origin/HTTPS behavior.

## Storage and privacy
- The server-side SSR client verifies the user through Supabase Auth on each memory request. Cookie options are HTTP-only, SameSite=Lax, and Secure on HTTPS. Route Handlers can refresh session cookies; no Server Component reads sessions. The exact configured origin is required on mutations, and responses are private/no-store. The auth callback uses a fixed destination, never a user-supplied redirect.
- The verified Supabase user UUID, not a browser-provided identity, scopes reads and compare-and-set mutations. The browser's expected subject is merely a guard against stale UI from another account. The API rejects invalid fields, stale versions, unauthorized origins and oversized requests. The private service-role client never inherits a user token. Database RLS is enabled with no public policies, and grants on table/RPC are revoked from public, anon and authenticated roles. The atomic conditional update prevents lost updates and stale writes after consent revocation.
- Preferences opt in separately to conversation and learning history (default off). Manual saves only. Revocation clears the corresponding active records. Clearing memory resets preferences and all records but retains an empty revision tombstone; this is not account deletion. Deleting an auth user cascades the corresponding row. Backups follow the configured provider retention.
- Conversation saves retain only completed pairs (up to 10 and 24,000 characters per conversation), language and explicit preview/live mode. Up to 20 conversations, most recently updated first. These are student-submitted snapshots, not independently verified transcripts. Restore is explicit; if a student resumes a live conversation and sends a new question, recent turns are sent to the model as before. The account does not bypass the private AI access code or automatically transmit saved chats.
- Lesson records are visits, not evidence of mastery. Practice records store formative score and concept-level earned/possible points, mode and date; raw answers are not retained. The server reconstructs the exact generation parameters and recomputes scores; the client cannot submit a grade. Up to 100 attempts and 25 visits. Client-visible questions and keys make scores unofficial.
- Opening the account page or signing in does not automatically save existing conversations or attempts. Sign-out/account-change notifications refresh clients; pending writes carry an expected-subject guard. No data is cached in localStorage.

## Validation and rollout limits
Unit tests use a test-only versioned store to verify identity scoping, independent consent, concurrent version conflicts, stale subject rejection, bounded history, deletion, validation and server grades. Browser tests exercise anonymous mode and a **mocked** authenticated workflow. No live Supabase credentials are present; real email confirmation, migration application, actual RLS/grants, session expiry, persistence across deployments and separate real users must still be tested on the intended project before release. Do not switch on production accounts until these gates pass.

Official references: https://supabase.com/docs/guides/auth/server-side/creating-a-client and https://supabase.com/docs/guides/database/postgres/row-level-security.

An embedded PostgreSQL test (PGlite, dev dependency only) executes the migration with synthetic Supabase roles and a minimal auth schema to verify SQL syntax, denied grants, atomic revisions, persistence across database reopen, and cascading deletion. This supplements but does not replace live Supabase end-to-end verification.
