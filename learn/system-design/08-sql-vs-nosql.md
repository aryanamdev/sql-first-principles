---
title: SQL vs NoSQL, honestly
module: 2
minutes: 8
keyidea:
  - '**Relational (SQL)** databases give you tables, joins, constraints and transactions. They are the right default for most products.'
  - '**NoSQL** is several different tools, each good at one access pattern: key-value, document, wide-column, graph, search.'
  - Choose by **access pattern and guarantees needed**, not by fashion or "it scales".
reasoning:
  - kind: tool
    prompt: |
      You're building a wallet app where users top up, pay merchants and get refunds. Balances must never be wrong, and a payment must debit one account and credit another together. Which database fits best as the main store?
    choices:
      - text: "A key-value store, because it's fastest."
        why: Fast, but it gives you little help keeping two balances consistent in one atomic step.
      - text: "A relational database with transactions (Postgres or MySQL)."
        correct: true
        why: |
          A transaction makes the debit and credit happen **together or not at all**, and constraints can stop a balance going negative. Money systems are the textbook case for ACID transactions.
      - text: "A search engine like Elasticsearch."
        why: Great for searching text, not designed to be the source of truth for money.
    takeaway: |
      When correctness across related records matters, reach for a relational database first.
video:
  why:
    - show: "A drawer full of knives"
      say: "Which knife is best? Well, are you cutting bread, or peeling a potato? Nobody has a favourite knife for everything. But people will argue about databases as if there's one winner."
    - show: "Not one choice"
      say: "SQL or NoSQL? It's asked like a choice between two things. It isn't. NoSQL is a label for many different databases, each built for a different job."
  how:
    - show: "What relational gives you"
      say: "Relational databases like Postgres give you tables, joins, constraints, and transactions, where several changes happen together or not at all."
    - show: "The NoSQL families"
      say: "Key-value stores like Redis are fast lookups by one key. Document stores keep nested records together. Wide-column stores take huge write volumes. Graph databases follow relationships. Search engines search text."
    - show: "Most systems use several"
      say: "Real systems combine them. Postgres as the source of truth, Redis as a cache, a search index for the search box. Each does the job it's good at."
    - show: "Boring is a compliment"
      say: "If you're not sure, choose the boring one. A relational database can do nearly everything reasonably well, and a million people have already hit your problem and written down the answer."
  recap:
    - show: "Choose by access pattern"
      say: "Choose by your queries and the guarantees you need, not by fashion."
    - show: "Money wants transactions"
      say: "And when correctness across related records matters, like money, start with a relational database."
    - show: "Finish this sentence"
      say: "Before you add a new kind of database, finish this sentence. We need it because the one we have can't. If you can't finish it, you don't need it yet."
---
## Why

"Should we use SQL or NoSQL?" is asked as if it were one choice between two things. It isn't. "NoSQL" is a label for many different databases built for different jobs. Picking well means knowing what each job is.

```guess
q: "Which database is best?"
options:
  - "The newest"
  - "NoSQL, because it scales"
  - "That depends on the questions you'll ask it"
answer: 2
why: "Each one is built for certain jobs. If you're unsure, a relational database is a good start."
```

## What

**Relational databases (Postgres, MySQL)** store tables with fixed columns, relate them with keys and query them with SQL. They give you:

- **Transactions:** several changes happen together or not at all.
- **Constraints:** rules the database enforces (unique emails, valid references).
- **Flexible queries:** you can ask new questions later without redesigning storage.

**NoSQL families**, each tuned for one pattern:

| Kind | Examples | Good at |
|---|---|---|
| Key-value | Redis, DynamoDB | Very fast lookup by one key: sessions, caches, counters |
| Document | MongoDB | Storing a nested record together, flexible fields |
| Wide-column | Cassandra | Huge write volumes spread across many machines: events, logs, messages |
| Graph | Neo4j | Following relationships: friends of friends, fraud rings |
| Search | Elasticsearch, OpenSearch | Full-text search and filtering |

## How

Ask three questions:

1. **What are the main queries?** If you mostly fetch by one key at enormous scale, key-value or wide-column fits. If you need ad-hoc questions across related data, relational fits.
2. **What guarantees do you need?** Money, inventory and bookings need transactions. A "likes" counter can be a little behind.
3. **What does your team know how to run?** An unfamiliar database run badly loses to a familiar one run well.

Real systems usually combine them: Postgres as the source of truth, Redis as a cache, a search index for the search box, and object storage for files. Each part does the job it's good at.

## Gotcha

"NoSQL scales and SQL doesn't" is outdated. Relational databases scale a long way with indexes, replicas and partitioning, and some modern ones shard automatically. Meanwhile many NoSQL databases have added transactions and SQL-like query languages. Compare the specific tools, not the labels.
