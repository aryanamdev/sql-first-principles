# SQL from First Principles

Interactive SQL course that runs entirely in the browser (real Postgres via PGlite). No backend.

**Live:** https://sql-first-principles.vercel.app (every push to `main` redeploys on Vercel).

```bash
nvm use        # Node 24 (.nvmrc)
npm install
npm run dev    # http://localhost:5173
npm test       # checks every lesson's structure + runs every solution through the grader
npm run build  # static site in dist/ → deploy to Vercel/Netlify as-is
```

## Adding a lesson

Drop a Markdown file in `content/level-N/`, no code changes. Filename order is course order.

```markdown
---
level: 2
title: Counting with COUNT
example: |
  SELECT count(*) FROM orders;
predict:
  question: What will this return?
  sql: SELECT count(*) FROM products;
  kind: value            # rowcount | value | error
exercises:
  - prompt: |
      Stakeholder request in plain English.
    solution: |
      SELECT ...;
    ordered: false       # true when the request implies ORDER BY
    check: SELECT ...    # for INSERT/UPDATE/DELETE/DDL: compares this query's output afterwards
    hints: [nudge, approach, near-solution]
    explain: |
      Line-by-line explanation shown with the solution.
keyidea: [3–5 bullets]
---
## Why
## What
## How
## Gotcha
```

For engineering exercises, grade **behaviour** with the hidden helpers in `check`:
`grader.fails('UPDATE … bad value')` (true if Postgres rejects it; always rolled back) and
`grader.plan('SELECT …') LIKE '%Index%'` (does the planner use an index?).
Lesson `dataset:` is one of `ecommerce` (default), `rides`, `saas`, `bank`, `logs`.

Explore a dataset from the terminal while writing: `node scripts/query.mjs rides "SELECT count(*) FROM trips"`.

Then run `npm test`: it fails if a solution doesn't pass its own grader, returns nothing, or a section is missing.

## Layout

- `src/engine/`: Postgres runs in a Web Worker (`worker.ts`, client `pg.ts`) so long queries can be stopped (auto-stop after 20 s); every lesson attempt runs in `BEGIN … ROLLBACK`; grader; error explainer
- `src/datasets/*.sql`: five deterministic, deliberately messy datasets (ShopKart, ZipRide, Tasklane, Ledgerly, API logs)
- `content/level-0 … level-5/`: 64 lessons
- `src/reference/`: Cheat sheet and Patterns pages (Notes and Gotchas are generated from the lessons); every pattern is run by the tests

## Sign-in (optional)

Without configuration the app has no accounts and keeps progress in the browser. To let learners sync progress across devices:

1. Create a project at [supabase.com](https://supabase.com) (free tier is enough).
2. **SQL Editor** → run [`supabase/migrations/20261201000000_progress.sql`](supabase/migrations/20261201000000_progress.sql) (progress table, row-level security, "delete my account").
3. **Authentication → Providers**: enable **GitHub** (and optionally **Google**; then also set `VITE_SUPABASE_PROVIDERS=github,google`). Each needs an OAuth app whose callback URL is `https://<project>.supabase.co/auth/v1/callback`
   (GitHub: Settings → Developer settings → OAuth Apps; Google: Cloud Console → Credentials → OAuth client ID).
4. **Authentication → URL Configuration**: Site URL `https://sql-first-principles.vercel.app`; add `http://localhost:5173/**` and `https://sql-first-principles.vercel.app/**` to Redirect URLs.
5. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys) to Vercel → Settings → Environment Variables, then redeploy. Locally, put them in `.env.local` (see `.env.example`).

## Snapshots

`npm run build` first runs `scripts/snapshots.ts`, which seeds every dataset once and saves Postgres's data directory to `public/snapshots/` (with a fingerprint in `manifest.json`). The app loads a snapshot in about a second instead of seeding in the browser; a missing or outdated snapshot falls back to seeding. Run `npm run snapshots` after editing a seed if you want fast loads in `npm run dev`.

## Narration (your own voice)

Lesson videos are narrated. By default the browser's speech engine reads each caption, preferring an Indian-English voice; without any voice the player falls back to captions only.

To narrate with a recorded or cloned voice:

1. `npm run voice:lines` lists every line the videos speak (about 640 lines, 57k characters) in `voice-lines.json`.
2. Create a cloned voice from your own recordings (e.g. ElevenLabs Instant/Professional Voice Clone), then
   `ELEVENLABS_API_KEY=… ELEVENLABS_VOICE_ID=… npm run voice:record` writes `public/voice/<key>.mp3` and `manifest.json` (resumable).
3. Commit `public/voice/` and deploy. The player uses a clip whenever one exists for a line. Any other engine works too: save `<key>.mp3` per line from `voice-lines.json` and list it in `manifest.json`.
