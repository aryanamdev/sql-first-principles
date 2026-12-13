# First Principles

**Docs:** product, learner guide, colleges, authoring, architecture and security are in [docs/](docs/README.md).

Learn from first principles, work on real problems, leave with proof. An SQL course and analyst job simulations that run entirely in the browser (real Postgres via PGlite), with optional Supabase accounts.

**Live:** https://learn-first-principles.vercel.app (every push to `main` redeploys on Vercel).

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
4. **Authentication → URL Configuration**: Site URL `https://learn-first-principles.vercel.app`; add `http://localhost:5173/**` and `https://learn-first-principles.vercel.app/**` to Redirect URLs.
5. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (Project Settings → API Keys) to Vercel → Settings → Environment Variables, then redeploy. Locally, put them in `.env.local` (see `.env.example`).

## Snapshots

`npm run build` first runs `scripts/snapshots.ts`, which seeds every dataset once and saves Postgres's data directory to `public/snapshots/` (with a fingerprint in `manifest.json`). The app loads a snapshot in about a second instead of seeding in the browser; a missing or outdated snapshot falls back to seeding. Run `npm run snapshots` after editing a seed if you want fast loads in `npm run dev`.

## Lesson videos

Each lesson video is a narrated explainer: a title card, the **why**, the animated scenes (the **what**), a prediction checkpoint, the **how**, and a recap, over a quiet generated music bed (toggle in the player).

The video has its own script, separate from the lesson text, in the lesson's frontmatter:

```yaml
video:
  why:   [{ show: "Short text on screen", say: "What the narrator says, conversationally." }]
  how:   [{ show: "…", say: "…", code: "SELECT …" }]
  recap: [{ show: "…", say: "…" }]
```

Lessons without a `video:` block fall back to their first Why sentence and key ideas.

Narration is pre-recorded with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (local, free):

1. Once: `python3 -m venv ~/.cache/kokoro/venv && ~/.cache/kokoro/venv/bin/pip install kokoro-onnx soundfile`, and put `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases in `~/.cache/kokoro`.
2. `npm run voice:record` lists every spoken line and records only the missing ones into `public/voice/` (needs `ffmpeg`).
3. Commit `public/voice/` and deploy. Lines without a clip use the browser's speech engine. `npm run voice:elevenlabs` records with an ElevenLabs voice instead.
