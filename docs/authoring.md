# Authoring guide

Everything learners see is plain files: Markdown with YAML frontmatter. The app and the tests read them directly. No CMS, no database.

House rules for all content:

- **Logic over syntax.** Every piece answers why, what and how. Prefer "which is better, and why" over "type this".
- **Real numbers only.** Any number you quote must come from the dataset; the tests check every query and row count you claim.
- **No em dashes.** Use commas, colons or full stops.
- In YAML, a one-line value containing `": "` must be in double quotes. Use `|` block strings for anything long.

## 1. A lesson (`content/level-N/N-NN-slug.md`)

```yaml
---
level: 2
title: "LEFT JOIN: keep everyone, even without a match"
dataset: rides            # optional, default ecommerce
example: |                # shown in the editor's "Try it" tab
  SELECT …;
predict:                  # optional checkpoint before practice
  question: "How many rows will this return?"
  sql: |
    SELECT …;
  kind: rowcount          # rowcount | value | error
exercises:
  - prompt: |             # a stakeholder-style request
      …
    solution: |           # graded by comparing result sets
      SELECT …;
    ordered: true         # only when row order matters
    hints: ["…", "…", "…"]
    explain: |
      Why the solution works.
keyidea: ["…", "…"]
reasoning: [ … ]          # Think exercises, see section 3
video: { … }              # the video script, see section 2
---
## Why
## What   (include a ```viz block for the animation)
## How
## Gotcha
```

The animation is a ` ```viz ` block in the body (types: join, filter, groupby, window, union, timeline, pipeline, steps). See existing lessons for each type.

## 2. A video script (`video:` in the lesson)

The video has its own script, written to be heard, separate from the lesson text. Short text on screen, a conversational line spoken over it.

```yaml
video:
  why:
    - show: "Revenue doubled. Nobody sold more."      # on screen, a few words
      say: "Finance runs the revenue report, and …"   # spoken, 1 to 3 sentences
  how:
    - show: "Aggregate first, then join"
      say: "The fix is simple. …"
      code: |                                          # optional code card
        SELECT …;
  recap:
    - show: "Aggregate before you join"
      say: "If a total looks a clean multiple too big, …"
```

The animated scenes (the "what") play between `why` and `how`, narrated by their captions. ### How to write a lecture, not a transcript

The learner can already read the lesson. The video is a teacher talking to one person.

- **Open with a scene**, before any term: a queue, a kitchen, a phone call. The title card is silent, so the first `say` line is the first thing they hear.
- **Ask, then pause.** "How many outfits is that? Twelve."
- **Say it the way you'd say it.** Contractions, short sentences, "and" and "so" at the start. No symbols; numbers in words where that sounds better.
- **Name the mistake people really make**, kindly.
- **Close with something to do**, not a summary of the slide.
- **Never read the screen.** `show` and `points` are what they see; `say` is what you'd add if you were standing next to it.
- `points: ["…", "…"]` (optional) appear one by one while the line is spoken.
- In a `steps` diagram, each step can have its own `say` next to its `caption`. The other diagram types already speak in this voice (`src/viz/compile.ts`).

Three or four sentences per beat, seven to ten beats, about two minutes.

Record narration after changing any line:

```bash
npm run voice:record
```

It records only new or changed lines with Kokoro (local, full-precision model) into `public/voice/`. Commit that folder. If a word is mispronounced, add it to `SAY` in `scripts/kokoro.py` and delete its clip. To use your own cloned voice instead, see `npm run voice:elevenlabs`. On two cores, run it twice in parallel with `--keep --part 1/2` and `--keep --part 2/2`.

## 3. A reasoning exercise ("Think")

```yaml
reasoning:
  - kind: bug               # better | bug | tool | fast | concept | frame | ai
    prompt: |
      Why does this return 55 rows instead of 60?
    sql: |                  # optional evidence the learner can run
      SELECT …;
    rows: 55                # optional: tests assert the row count
    fails: true             # optional: tests assert it errors
    choices:
      - text: "…"
        correct: true       # exactly one
        why: |
          Explains the principle, not just the fix.
        sql: |              # optional: the fixed query, runnable
          SELECT …;
        rows: 60
      - text: "A plausible wrong idea"
        why: "Why it's wrong."
    takeaway: |
      The one sentence to remember.
```

Good wrong choices are mistakes real people make. Each `why` should teach something even when the learner picks it.

## 4. A dataset (`src/datasets/<name>.sql`)

A deterministic seed script (use `setseed`) that creates tables and fills them with realistic, messy data, then register it in `src/datasets/index.ts`. Plant stories on purpose: a new store that's slow, an outage, a sync bug, values typed many ways, time zones. Those stories become tickets.

Snapshots are built automatically on deploy (`npm run snapshots` locally).

Tip: in a `LATERAL` subquery, reference the outer row (`AND g > 0`) or Postgres runs `random()` once for every row.

## 5. A job simulation (`sims/<company>/`)

```
sims/fetchly/
  company.md                  # who the company is + onboarding note
  01-slower-deliveries.md     # tickets, in order
  02-refund-cost.md
```

`company.md`:

```yaml
---
name: Fetchly
tagline: Groceries in 10 minutes …
industry: Quick commerce
dataset: qcommerce
role: Junior Data Analyst
manager: { name: Priya Raman, role: Head of Analytics }
---
Welcome note in Markdown: how work arrives, and where the data is messy.
```

A ticket:

```yaml
---
title: Are deliveries getting slower?
from: { name: Vikram Sethi, role: VP Operations }
free: true                    # the first tickets are free
brief: |                      # deliberately vague, like a real message
  …
frame: { kind: frame, … }     # a reasoning exercise: pick the right metric/definition
task:                         # the precise version, graded by result comparison
  prompt: |
  solution: |
  ordered: true
  hints: [ … ]
review: { kind: ai, … }       # an AI-written query or conclusion with a costly flaw
memo:
  prompt: |
  rubric: [ "First line answers the question", … ]   # 3 to 5 checks
  sample: |                   # how a senior analyst would answer, with real numbers
---
Data notes for this ticket (Markdown).
```

Design each ticket around one judgement call. The concept is needed but never named in the brief.

### Checklist for a new company

1. Pick a business and 5 to 8 decisions people in it make every week.
2. Write the dataset with those stories planted; explore it until the numbers tell the stories clearly.
3. Write the tickets; compute every number you quote from the data.
4. `npx vitest run` until green (tests check every query, row count and the one-correct-answer rule).
5. Play it end to end in the browser.
6. Record how long each step took here, so the next company is faster.

| Step | Fetchly (first company) | Paywise (second) |
|---|---|---|
| Dataset | about 1 hour, two tuning passes | about 40 minutes, one tuning pass |
| 6 tickets | about 2 hours | about 1.5 hours |
| Engine (one-time) | about 3 hours | none (reused) |

What each company teaches, so new ones add something different:

| Company | Judgement calls |
|---|---|
| Fetchly | metric matching the promise, drill-down to the store, which date is "the month", rates vs counts, fair cohort windows, two-child fan-out, fixed metric definitions |
| Paywise | after is not because (split by dependency), attempts vs checkouts, small-sample rates, price in force at the time, customers vs money, median vs mean |

## Checks before you ship

```bash
npx tsc --noEmit
npx vitest run
```

## Concept courses (everything that isn't SQL)

Courses like Engineering Foundations and System Design use reading lessons instead of the SQL player.

- **Where:** `learn/<course-slug>/<NN>-<slug>.md`. The course must exist in `src/catalog.ts`; set its `status` to `live` once it has lessons.
- **Frontmatter:** `title`, `module` (the index of the course's `syllabus` entry, starting at 0), `minutes`, `keyidea` (3 or 4 bullets) and `reasoning` (Think exercises, same format as SQL lessons, without `sql`).
- **Body:** `## Why` (the problem before the idea existed), `## What`, `## How`, then `## Gotcha`.
- **Video:** a `video:` block with `why`, `how` and `recap` beats (`show` is the on-screen line, `say` the spoken line, optional `code`), written to be heard, separate from the reading text. Run `npm run voice:record` to record new lines with Kokoro; only changed lines are re-recorded.
- **Checks:** `tests/catalog.test.ts` fails if a lesson points at a missing module, a module has no lessons, or a challenge doesn't have exactly one correct answer.
- **YAML tip:** quote any title or one-line answer that contains `: ` (a colon and a space), or use a `|` block.

### Guesses, Python exercises and prompt labs

A concept lesson should ask the reader to do something at least twice.

**Guess** (in the body, before the explanation it belongs to). `answer` counts from 0.

    ```guess
    q: "Which pair is merged first?"
    options:
      - "e + r"
      - "l + o"
    answer: 1
    why: "It appears five times."
    ```

**Python exercise** (`code:` in the frontmatter): `title`, `prompt`, `starter`, `solution`, `tests`, optional `hints`. It runs in the reader's browser with Pyodide, so the standard library only: no numpy, no pandas, no network. `tests` are plain asserts with a message that tells the reader what to change. `starter` must run, print something and fail the tests. `sqlite3` works, so database lessons can use a real database. If the point is speed, count steps where you can. If you must time it, pick a size at which the slow way still finishes in a few seconds: a run is stopped after 10 seconds, and then the reader never sees your message.

**Prompt lab** (`labs:`): `title`, `prompt`, optional `starter`, `solution`, `checks` (`label` and `test`, a case-insensitive regex), and two prepared replies, `weak` and `strong`. No model is called, and the page says so. Keep the patterns generous: a good answer in other words should pass.

`tests/practice.test.ts` runs every solution and every starter.

Facts about products (model names, prices, commands) go out of date. Give the month, and check them against the official documentation.

## Design tickets (system design simulations)

A company without a `dataset` (for example `sims/tixly`) uses design tickets. Instead of `task`, a ticket has `decisions`: two or three Think exercises the learner answers in order ("Design it"). The memo stage becomes "Write the design note". Set `track` in `company.md` (for example `backend`). With `track: ai-product` (for example `sims/learnly`) the wording changes from design to product decisions. Tests check every decision has exactly one correct choice.
