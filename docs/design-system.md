# Design system

Calm, flat, readable. The living version, rendered with the real tokens, is in the app at `/design` ([`src/pages/Design.tsx`](../src/pages/Design.tsx)). Tokens are CSS variables at the top of [`src/styles.css`](../src/styles.css); there is no other source.

## Principles

- **Flat.** No gradients, glows, drop shadows or lift-on-hover. Depth is a border plus a background step (`--bg` → `--surface` → `--sunken`).
- **One accent.** Blue means "you can act here". Green and red mean right and wrong, never decoration.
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
| Accent | `--accent`, `--accent-ink`, `--accent-soft`, `--accent-line` |
| Status | `--ok`, `--bad`, `--warn`, each with a `-soft` background |
| Type | `--font-display` (Fraunces), `--font-body` (Inter), `--mono` (JetBrains Mono) |
| Shape | `--r-s` 8px, `--r` 12px, `--r-l` 18px |
| Motion | `--ease` |

Dark mode redefines the same tokens under `[data-theme="dark"]`. Never hard-code a colour in a component.

## Type scale

| Style | Spec | Use |
|---|---|---|
| `.display` | Fraunces 600, 32 to 52px | Page titles only |
| `h2` | Inter 650, 22px | Section headings |
| `h3` | Inter 650, 17px | Card headings |
| `.lede` | 17.5px | The paragraph under a title |
| body | 15px / 1.6 | Everything else |
| `.small` | 13px | Meta, captions |
| `.eyebrow` | 12px caps, accent | Labels above titles |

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

## Voice

Plain words, short sentences, second person. Why before how. No hype words ("supercharge", "unlock"), no em dashes, no exclamation marks in the interface. Money in Indian format (₹1,51,460).

## Adding something new

1. Use existing tokens and classes first.
2. If you need a new component, add it to `/design` in the same change, so the page stays complete.
3. Check it in light and dark, at 375px wide, and with the keyboard.
