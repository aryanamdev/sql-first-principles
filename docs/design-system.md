# Design system

**Maximalist frame, calm reading.** Warm paper, ink, saturated colour blocks (green, tomato, marigold, sky, lilac, pink), chunky Bricolage Grotesque headlines, thick ink borders, hard offset shadows, tilted stickers and a topic ticker. Lesson text stays at a calm size and line length. The living version, rendered with the real tokens, is in the app at `/design` ([`src/pages/Design.tsx`](../src/pages/Design.tsx)). Tokens are CSS variables at the top of [`src/styles.css`](../src/styles.css); there is no other source.

## Logo

A zero with the day rising inside it (`public/logo.svg`, `src/ui/Logo.tsx`): green tile `#1d5c45`, white zero and horizon, sun `#f2c94c`. Used in the top bar, sign-in page and favicon. Keep it on its tile; never recolour, stretch or add effects.

## Principles

- **Flat.** No gradients, glows, drop shadows or lift-on-hover. Depth is a border plus a background step (`--bg` → `--surface` → `--sunken`).
- **One accent, one mark.** Dark green means "you can act here". The soft green tag (`--mark`) means "open now" and text selection, nothing else. Green and red mean right and wrong.
- **Drawn, not decorated.** Structure comes from the technical drawing: a title block for a page's facts, a numbered sequence on one rule for ordered content, hairlines between rows. Use each only where the content really has that shape.
- **No template chrome.** No all-caps labels, no middle-dot meta strings, no arrows on buttons, no identical card grids where a list will do.
- **Words first.** Icons support labels, they never replace them.
- **Calm motion.** Only to show change, 150 to 600ms, disabled under `prefers-reduced-motion`.
- **Readable.** Body 15px, lines under ~70 characters, WCAG AA contrast in both themes.
- **Honest states.** Every action has loading, success and error states. Unbuilt things say "Coming soon" in place.

## Tokens

| Group | Tokens |
|---|---|
| Surfaces | `--bg`, `--surface`, `--surface-2`, `--sunken` |
| Text | `--ink`, `--ink-2`, `--muted` |
| Lines | `--line`, `--line-2` |
| Accent | `--accent` (green #1d5c45), `--accent-ink`, `--accent-soft`, `--accent-line` |
| Mark | `--mark` (soft green #e9f2ed), `--mark-ink` |
| Status | `--ok`, `--bad`, `--warn`, each with a `-soft` background |
| Type | `--font-display` Bricolage Grotesque (headlines), `--font-serif` Newsreader (accents), `--font-body` Inter (reading), `--mono` JetBrains Mono (code) |
| Colour blocks | `--tomato`, `--marigold`, `--sky`, `--lilac`, `--pink`, `--mint`, cycled across sibling cards |
| Pop | `--bw` (2px borders), `--pop` / `--pop-l` (hard offset shadows) |
| Shape | `--r-xs` 4px (tags, title block), `--r-s` 8px (inputs), `--r` 10px (buttons, rows), `--r-l` 12px (panels) |
| Motion | `--ease` |

Dark mode redefines the same tokens under `[data-theme="dark"]`. Never hard-code a colour in a component.

## Type scale

| Style | Spec | Use |
|---|---|---|
| `.display` | Newsreader 520, 38 to 62px | Page titles only |
| `h2` | Newsreader 560, 27px | Section headings |
| `h3` | Inter 650, 17px | Card headings |
| `.lede` | 17.5px | The paragraph under a title |
| body | Inter 16px / 1.6 (lessons 17px / 1.75) | Everything else |
| `.small` | 13px | Meta, captions |
| `.eyebrow` | 14px, muted, sentence case | A status above a title, only when it adds information |

## Spacing and layout

Steps of 4, 8, 12, 16, 24, 40, 56px. Pages are `.page` (1180px max, 28px gutters); sections are `.section` (56px apart). Grids use `auto-fit` with a sensible minimum so they collapse without breakpoints.

## Components

| Class | Use |
|---|---|
| `.btn` + `.btn-primary` / `.btn-secondary` / `.btn-ghost` / `.btn-danger`, sizes `.btn-sm` `.btn-lg` | One primary per view; labels are verbs |
| `.badge`, `.badge-live` | State |
| `.chip`, `.chip.accent` | Tags and filters |
| `.input` | Text fields; always labelled |
| `.card` | Any grouped content |
| `.bar`, `ProgressRing` | Progress |
| `.callout` (`.warn`, `.key`, `.predict`, `.bad`) | Asides in lessons |
| `.checklist` | Outcomes and features |
| `.title-block` | The labelled facts at the top of a track page |
| `.phases` | An ordered curriculum: numbered phases on one vertical rule |
| `mark.open` | "Open now" |

## Voice

Plain words, short sentences, second person. Why before how. No hype words ("supercharge", "unlock"), no em dashes, no exclamation marks in the interface. Money in Indian format (₹1,51,460).

## Adding something new

1. Use existing tokens and classes first.
2. If you need a new component, add it to `/design` in the same change, so the page stays complete.
3. Check it in light and dark, at 375px wide, and with the keyboard.
