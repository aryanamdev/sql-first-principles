---
level: 3
title: "Recursive CTEs: walking trees and chains"
example: |
  -- ShopKart's org chart, top down, with each person's depth.
  WITH RECURSIVE org AS (
    SELECT id, name, title, 0 AS depth
    FROM employees WHERE manager_id IS NULL          -- start: the CEO
    UNION ALL
    SELECT e.id, e.name, e.title, org.depth + 1
    FROM employees e JOIN org ON e.manager_id = org.id   -- step: their reports
  )
  SELECT repeat('    ', depth) || name AS person, title
  FROM org
  ORDER BY depth, id;
predict:
  question: "This recursive CTE counts 1, 2, 3, … while x < 5. What's the sum?"
  sql: |
    WITH RECURSIVE n(x) AS (
      SELECT 1
      UNION ALL
      SELECT x + 1 FROM n WHERE x < 5
    )
    SELECT sum(x) FROM n;
  kind: value
exercises:
  - prompt: |
      HR wants **everyone in the CTO's organisation**: all people who report to Asha Menon (id 2), directly or indirectly. Exclude Asha herself. Columns: id, name.
    solution: |
      WITH RECURSIVE team AS (
        SELECT id, name FROM employees WHERE manager_id = 2
        UNION ALL
        SELECT e.id, e.name FROM employees e JOIN team t ON e.manager_id = t.id
      )
      SELECT id, name FROM team;
    hints:
      - "Start (anchor): Asha's direct reports. Step: people whose manager is someone already in the result."
      - "WITH RECURSIVE team AS (anchor UNION ALL step), where the step joins employees to team."
      - "WITH RECURSIVE team AS (SELECT id, name FROM employees WHERE manager_id = 2 UNION ALL SELECT e.id, e.name FROM employees e JOIN team t ON e.manager_id = t.id) SELECT id, name FROM team;"
    explain: |
      Round 1 finds Asha's direct reports. Round 2 finds their reports, and so on, until a round finds nobody new. Then the rounds are stacked into one result.
  - prompt: |
      The catalogue team wants every category **below Electronics** (id 2) with its **depth** under Electronics (direct children = 1). Columns: name, depth.
    solution: |
      WITH RECURSIVE sub AS (
        SELECT id, name, 1 AS depth FROM categories WHERE parent_id = 2
        UNION ALL
        SELECT c.id, c.name, s.depth + 1 FROM categories c JOIN sub s ON c.parent_id = s.id
      )
      SELECT name, depth FROM sub;
    hints:
      - "Same shape as an org chart: parent_id plays the role of manager_id."
      - "Carry a depth column: 1 in the anchor, parent's depth + 1 in the step."
      - "WITH RECURSIVE sub AS (SELECT id, name, 1 AS depth FROM categories WHERE parent_id = 2 UNION ALL SELECT c.id, c.name, s.depth + 1 FROM categories c JOIN sub s ON c.parent_id = s.id) SELECT name, depth FROM sub;"
    explain: |
      Any table with a "parent" column pointing back at itself is a tree. A recursive CTE walks it to any depth; a fixed number of self-joins can't.
  - prompt: |
      The intern, Nikhil Joshi (id 19), wants to know his **chain of command**: himself, his manager, their manager, … up to the CEO. Columns: name, title. **Order from Nikhil up to the CEO.**
    solution: |
      WITH RECURSIVE chain AS (
        SELECT id, name, title, manager_id, 0 AS step FROM employees WHERE id = 19
        UNION ALL
        SELECT e.id, e.name, e.title, e.manager_id, c.step + 1
        FROM employees e JOIN chain c ON e.id = c.manager_id
      )
      SELECT name, title FROM chain ORDER BY step;
    ordered: true
    hints:
      - "This time walk **up**: start at Nikhil, then repeatedly find the employee whose id is the current row's manager_id."
      - "Join condition flips: e.id = chain.manager_id. Keep a step counter to sort by."
      - "WITH RECURSIVE chain AS (SELECT id, name, title, manager_id, 0 AS step FROM employees WHERE id = 19 UNION ALL SELECT e.id, e.name, e.title, e.manager_id, c.step + 1 FROM employees e JOIN chain c ON e.id = c.manager_id) SELECT name, title FROM chain ORDER BY step;"
    explain: |
      Down the tree: `child.parent_id = current.id`. Up the tree: `parent.id = current.parent_id`. The step counter gives the order; recursion itself doesn't guarantee any.
keyidea:
  - "`WITH RECURSIVE x AS (anchor UNION ALL step)`: the anchor runs once; the step runs repeatedly on the **previous round's new rows** until it returns nothing."
  - "Walk **down** a tree: `JOIN x ON child.parent_id = x.id`. Walk **up**: `JOIN x ON parent.id = x.parent_id`."
  - "Carry extra columns (depth, path, step) by computing them in both parts."
  - "Always make sure the step eventually returns no rows, or it loops forever (cycles in data, a missing WHERE)."
reasoning:
  - kind: concept
    prompt: |
      A recursive CTE walks the org chart down from the CEO. Someone accidentally sets the CEO's `manager_id` to an employee below them. What happens, and what's the guard?
    choices:
      - text: "The data now has a **cycle**: the walk loops forever (or until memory runs out). Carry a depth column and stop at a sensible limit, or track the visited path."
        correct: true
        why: |
          Recursion stops only when a step adds no new rows. A cycle always adds rows. `WHERE depth < 20` (or `NOT id = ANY(path)`) guarantees an end.
      - text: Postgres detects the cycle and stops automatically.
        why: Only if you ask for it (`CYCLE` clause or your own path check). By default it keeps going.
      - text: Nothing; recursion only visits each row once.
        why: It visits whatever the recursive step returns, as many times as it returns it.
    takeaway: |
      Every recursive query needs a **guaranteed stop**: a depth limit or a visited-path check.
video:
  why:
    - show: "Who works for her?"
      say: "HR wants everyone in the CTO's organisation. Her direct reports are easy, that's one join. Their reports, another join. And theirs? How deep does it go? You don't know. And that's the problem."
    - show: "A table that points at itself"
      say: "You've seen this shape before. Folders inside folders. Replies to replies. A family tree. Each row points at another row in the same table, and nobody tells you when it stops."
  how:
    - show: "Start somewhere, then repeat"
      say: "So think about how you'd do it by hand. Write down the CTO. Now find everyone who reports to a name on your list, and add them. Then do it again. And keep going until a round adds nobody new. That's it. That's the whole idea."
      code: |
        WITH RECURSIVE team AS (
          SELECT id, name FROM employees WHERE id = 1
          UNION ALL
          SELECT e.id, e.name FROM employees e
          JOIN team t ON e.manager_id = t.id
        )
        SELECT * FROM team;
    - show: "Going round in circles"
      say: "But what if the data is broken, and two people are each marked as the other's manager? Then you go round and round, forever. So put in a safety net. Count the levels as you go, and stop at, say, twenty."
  recap:
    - show: "First row, next row, stop"
      say: "So whenever you see one of these, look for three things. Where does it start? How does it take the next step? And what makes it stop?"
---
## Why

HR asks: *"Who's in the CTO's organisation?"* Her direct reports are one join away. Their reports, two joins. Their reports' reports, three. But how deep does the tree go? You can't write "join as many times as needed" with plain joins. Org charts, category trees, folder structures, referral chains and bill-of-materials all have this shape: **a table that points to itself**.

## What

A **recursive CTE** has two parts glued with `UNION ALL`:

1. **Anchor**: the starting rows (e.g. the CTO's direct reports).
2. **Step**: a query that references the CTE itself, producing the next layer from the previous one.

Postgres runs it in rounds:

| Round | Rows found |
|---|---|
| anchor | Sameer, Pooja (report to Asha) |
| step 1 | Rahul, Sneha, Vikram (report to Sameer); Neha, Arjun (report to Pooja) |
| step 2 | Nikhil (reports to Neha) |
| step 3 | nobody new: **stop** |

The result is all rounds stacked.

```viz
type: steps
steps:
  - caption: "Anchor: Asha's direct reports."
    say: "We begin with the people who report directly to Asha. That's our starting point."
    tables: [{name: team, cols: [name, reports_to], rows: [[Sameer, Asha], [Pooja, Asha]], highlight: [0, 1]}]
  - caption: "Round 1: whoever reports to someone found so far."
    say: "Now we look for anyone who reports to somebody already on the list."
    tables: [{name: team, cols: [name, reports_to], rows: [[Sameer, Asha], [Pooja, Asha], [Rahul, Sameer], [Sneha, Sameer], [Vikram, Sameer], [Neha, Pooja], [Arjun, Pooja]], highlight: [2, 3, 4, 5, 6]}]
  - caption: "Round 2: one more layer."
    say: "And once more. One layer deeper."
    tables: [{name: team, cols: [name, reports_to], rows: [[Sameer, Asha], [Pooja, Asha], [Rahul, Sameer], [Sneha, Sameer], [Vikram, Sameer], [Neha, Pooja], [Arjun, Pooja], [Nikhil, Neha]], highlight: [7]}]
  - caption: "Round 3 finds nobody new, so the recursion stops. All rounds together are the result."
    say: "And this time we find nobody new. So we stop. Everyone we collected along the way is the answer."
    tables: [{name: team, cols: [name, reports_to], rows: [[Sameer, Asha], [Pooja, Asha], [Rahul, Sameer], [Sneha, Sameer], [Vikram, Sameer], [Neha, Pooja], [Arjun, Pooja], [Nikhil, Neha]]}]
```

## How

```sql
WITH RECURSIVE tree AS (
  SELECT id, name, 0 AS depth FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, e.name, tree.depth + 1
  FROM employees e JOIN tree ON e.manager_id = tree.id
)
SELECT * FROM tree;
```

## Gotcha

If the data has a **cycle** (A manages B, B manages A), the step never runs dry and the query runs forever. Guard with a depth limit in the step (`WHERE tree.depth < 20`), or track visited ids in an array and stop when you meet one again.
