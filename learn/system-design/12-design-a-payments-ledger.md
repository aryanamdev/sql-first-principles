---
title: "Case study: design a payments ledger"
module: 4
minutes: 12
keyidea:
  - Money systems value **correctness over speed**. Never lose, double-count or invent money.
  - Use an append-only **double-entry ledger**. Every transfer is a debit and an equal credit, and balances are sums of entries.
  - Combine **transactions**, **idempotency keys** and daily **reconciliation** with the bank.
reasoning:
  - kind: better
    prompt: |
      How should the wallet store a user's balance?
    choices:
      - text: "One `balance` column per user, updated in place with every payment."
        why: Fast to read, but if an update is wrong or applied twice, the history of how you got there is gone. There's nothing to audit or reconcile.
      - text: "An append-only table of ledger entries (each payment adds a debit and a matching credit); the balance is the sum of a user's entries, optionally cached."
        correct: true
        why: |
          Nothing is ever overwritten, so every rupee can be traced. Debits and credits for each transfer must add up to zero, which makes errors detectable. Fast reads come from a cached balance that can always be rebuilt from the entries.
      - text: "Store balances in a cache like Redis for speed."
        why: A cache can lose data on restart. It can hold a copy of a balance, never the source of truth.
    takeaway: |
      For money, keep the full history and derive the balance from it. You can always rebuild a number; you can't rebuild a lost history.
video:
  why:
    - show: "A pencil and a pen"
      say: "Shopkeepers used to write their accounts in ink, never in pencil. If they made a mistake, they didn't rub it out. They wrote another line underneath, to correct it. There was a very good reason for that, and we're going to copy them."
    - show: "Where mistakes cost money"
      say: "In a payments system, a cache that's a few seconds stale isn't a small bug. A wrong balance lets someone spend money twice. Correctness comes before speed."
  how:
    - show: "Double entry"
      say: "Use a ledger, the way accountants have for centuries. Every transfer is recorded as a debit and an equal credit, and together they sum to zero. Entries are never edited. A refund is a new transfer."
      code: |
        T100  user:asha          -50000
        T100  merchant:gadgethub +50000
    - show: "One transaction per transfer"
      say: "Each transfer runs in one database transaction. Lock the payer's balance, check it, write both entries, commit. All or nothing. Amounts in paise, as whole numbers."
    - show: "Keys, states, reconciliation"
      say: "Add idempotency keys so retries can't pay twice. Keep bank top-ups pending until the bank confirms. And every day, compare your ledger with the bank's report, to catch what code alone can't."
    - show: "Money doesn't appear"
      say: "Here's a lovely check you get for free. Every rupee that arrives somewhere has left somewhere else. So add up the entire ledger, and you should get zero. If you don't, stop everything and find out why."
  recap:
    - show: "Keep the history"
      say: "Keep the full history of money, and derive balances from it."
    - show: "Consistency over availability"
      say: "And if you can't confirm a payment, refuse it. Users forgive try again far more easily than a wrong balance."
    - show: "Use ink"
      say: "So with money, use ink. Never edit, never delete. Just write the next line."
---
## Why

Payment systems are where every idea in this course meets real consequences. A cache that's a few seconds stale on a product page is fine; a balance that's wrong for a few seconds can let someone spend money twice. If you work at a fintech (and many Indian startups are fintechs), this is the design you'll live inside. It's also what powers Paywise in the job simulations.

```guess
q: "A booking in a payment system was wrong. How do you correct it?"
options:
  - "Change the entry"
  - "Delete the entry"
  - "Add a second entry that cancels it out"
answer: 2
why: "The history has to stay complete, so that anyone can check later what happened. That's how accountants have always done it."
```

## What

**Requirements:**

- Users hold a wallet balance, can top up from a bank, pay merchants and receive refunds.
- **Never** lose a payment, charge twice, or let a balance go below zero.
- Every rupee must be traceable for audits and disputes.
- Scale: say 5 million payments a day, about 50 per second average, 500+ at festival peaks.

**The core idea: a double-entry ledger.** Accounting has solved this for centuries. Every movement of money is recorded as entries that sum to zero:

| entry | transfer | account | amount (paise) |
|---|---|---|---|
| 1 | T100 | user:asha | -50000 |
| 2 | T100 | merchant:gadgethub | +50000 |

Entries are **appended, never edited**. A refund is a new transfer in the opposite direction, not a deletion. A balance is the sum of an account's entries.

## How

1. **Store money as integers** in paise (Foundations lesson 4). No floating point, ever.
2. **One database transaction per transfer:** check the balance, insert both entries, update the cached balance, all or nothing. Locking the payer's balance row (`SELECT ... FOR UPDATE`) stops two simultaneous payments from both seeing enough money.
3. **Idempotency keys** on every payment request, with a unique constraint, so client retries can't create a second transfer.
4. **External calls go through states.** A bank top-up is `pending` until the bank confirms, then `succeeded` or `failed`. Never credit money on a "probably".
5. **Queues for side effects:** receipts, notifications and merchant webhooks happen after the transaction commits.
6. **Reconciliation:** every day, compare your ledger with the bank's settlement report. Any difference is investigated. This catches what code alone can't.
7. **Scale:** a relational database with a synchronous replica (no lost writes on failover). Shard by account id only when one primary is truly not enough, and keep each transfer's entries on one shard where possible.

**Trade-offs to say out loud:** you're choosing consistency over availability. If the database can't confirm a payment, refuse it rather than guess. Users accept "try again" far more easily than a wrong balance.

## Gotcha

The hardest bugs are at the edges between systems: the bank debited the customer but your server crashed before recording it. That's why states (`pending`), idempotent callbacks (webhooks from the bank arriving twice must be harmless) and daily reconciliation all exist. Assume every message can be lost, delayed or repeated.
