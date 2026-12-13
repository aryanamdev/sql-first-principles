# Architecture

A static single-page app. All learning runs in the browser; the only server-side piece is Supabase for optional accounts.

```
Browser
 ├─ React app (Vite)            pages, routing, editor, videos
 ├─ Web Worker: PGlite          real Postgres compiled to WebAssembly
 │    └─ snapshots/*.tar.gz     pre-seeded datasets, loaded in under a second
 └─ Supabase JS (optional)      sign-in, progress, proof of work
Vercel                          static hosting, security headers, every push to main deploys
Supabase                        auth (GitHub, Google), Postgres with row-level security
```

## Stack

React 19, TypeScript, Vite, CodeMirror 6, PGlite, marked, yaml, Supabase JS. Tests: Vitest. Node 24 (scripts run as TypeScript directly).

## Code map

| Path | What |
|---|---|
| `content/level-*/` | Lessons (Markdown + YAML) |
| `sims/<company>/` | Job simulations: company + tickets |
| `src/datasets/*.sql` | Seed scripts for every dataset |
| `src/content.ts`, `src/sims.ts` | Parse lessons and simulations |
| `src/engine/` | Worker client (`pg.ts`), worker, sandboxing and grading (`db.ts`, `grade.ts`), error explanations |
| `src/editor/` | Hover docs, completion, linting for the SQL editor |
| `src/viz/` | Animation compiler, player, narration voice, background music |
| `src/pages/` | Home, course, lesson player, Think, job simulations, proof, auth |
| `src/route.ts` | URL routing: every lesson, exercise, ticket and proof page has a link |
| `src/auth.ts` | Supabase client: sign-in, progress sync, proof publishing |
| `scripts/` | Snapshot builder, narration line list and recorders |
| `supabase/migrations/` | Database schema and policies |
| `tests/` | Content, simulation and safety tests |

## How a query runs

1. The page sends `{op, ds, sql}` to the worker. Requests run one at a time.
2. The worker loads the dataset snapshot (or seeds from SQL if the snapshot's hash doesn't match).
3. Lessons and tickets run inside `BEGIN … ROLLBACK`, so nothing a learner does persists. A learner's own `BEGIN`/`COMMIT` become savepoints.
4. Grading runs the reference solution and the learner's query and compares result sets (ordered only when required), and shows missing and extra rows.
5. A query running longer than 20 seconds is stopped by terminating the worker; the dataset reloads.

## Progress and proof

- Progress is a list of keys in `localStorage` (`<lesson>#<n>`, `<lesson>#t<n>`, `sim/<company>/<ticket>#<stage>`), synced to the `progress` table when signed in.
- A closed ticket's query and memo are saved in `localStorage`, uploaded to `proofs` when the learner publishes.
- Public proof pages read through `public_proof(slug)`, a security-definer function that returns only display fields of published profiles.

## Videos

Narration lines come from each lesson's `video:` script and animation captions. `npm run voice:record` records missing lines with Kokoro into `public/voice/` (keyed by a hash of the text); lines without a clip fall back to the browser's speech engine. Background music is generated with the Web Audio API.

## Environment

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Enable accounts (public by design; access is enforced by RLS) |
| `VITE_SUPABASE_PROVIDERS` | Which sign-in buttons to show, e.g. `github,google` |

Set in Vercel project settings. Without them the app runs with no accounts.

## Commands

```bash
npm run dev            # local dev server
npm run build          # snapshots + production build
npx vitest run         # all tests
npm run voice:record   # record new narration lines
```
