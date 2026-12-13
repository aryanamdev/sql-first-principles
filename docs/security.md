# Security

## What we hold

| Data | Where | Who can read it |
|---|---|---|
| Learner code, answers, progress | The learner's browser (`localStorage`) | Only that browser |
| Account (name, email, avatar from GitHub or Google) | Supabase Auth | The learner; project admins |
| Progress keys | `progress` table | Only the owner (row-level security) |
| Proof entries (query, memo) | `proofs` table | Only the owner; the public only if they publish |
| Proof profile (link, name, headline) | `profiles` table | Only the owner; the public only if published |

| Purchases (product, amount, Razorpay order and payment ids) | `purchases` table | Only the owner can read; only the server can write |

No passwords are stored by us (sign-in is OAuth). Card, UPI and bank details go only to Razorpay; we never see them.

## Controls

- **Row-level security** on every table: owners can read and write only their own rows. Nobody can read another learner's data directly.
- **Public proof pages** are served by `public_proof(slug)`, a `security definer` function with an empty `search_path` that returns only display fields for published profiles. It never returns user ids or emails.
- **Input limits** in the database: memo and query length, link format (`^[a-z0-9-]{3,40}$`), name and headline length.
- **Learner-written Markdown** (memos) is rendered with a locked-down renderer: HTML is escaped, links and images become plain text. A test checks this.
- **Learner SQL** runs only in their own browser, inside a rolled-back transaction, against a local copy of fictional data. It never reaches our servers.
- **HTTP headers** (`vercel.json`): Content-Security-Policy (scripts only from our origin, no inline scripts, no framing, connections only to Supabase), HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.
- **Payments**: prices are set on the server; purchases are written only by edge functions using the service role, after verifying Razorpay's HMAC signature (constant-time). The webhook verifies its own signature over the raw body. See [payments](payments.md).
- **Sign-in** uses the PKCE flow; redirect URLs are allow-listed in Supabase.
- **Account deletion** (`delete_my_account()`) removes the auth user; progress, proofs and profile cascade.

## Keys

The Supabase publishable key in the browser is public by design; access is enforced by RLS. Service-role keys and OAuth client secrets are never in the repo or the browser.

## Reporting a problem

Please open a private security advisory on the [GitHub repository](https://github.com/aryanamdev/sql-first-principles/security/advisories/new) rather than a public issue.
