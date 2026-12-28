---
level: 4
title: "JSONB: semi-structured data in Postgres"
dataset: saas
example: |
  SELECT id, event_name, properties,
         properties->>'device'      AS device,
         properties->>'app_version' AS version
  FROM events
  WHERE event_name = 'login'
  LIMIT 10;
predict:
  question: "`->` digs into JSON and returns JSON; `->>` returns text. What does this return?"
  sql: |
    SELECT '{"a": {"b": 5}}'::jsonb -> 'a' ->> 'b';
  kind: value
exercises:
  - prompt: |
      Product wants **logins per device**. Some older app versions didn't send a device: label those `unknown`. Columns: device, logins.
    solution: |
      SELECT coalesce(properties->>'device', 'unknown'), count(*)
      FROM events
      WHERE event_name = 'login'
      GROUP BY 1;
    hints:
      - "properties->>'device' extracts the device as text; a missing key gives NULL."
      - "coalesce(…, 'unknown') and GROUP BY it."
      - "SELECT coalesce(properties->>'device', 'unknown'), count(*) FROM events WHERE event_name = 'login' GROUP BY 1;"
    explain: |
      A missing JSON key behaves like NULL, so all the Level 1–2 NULL tools apply.
  - prompt: |
      How many **create_project** events used the **kanban** template **and** were **private**? One number. Use JSON containment (`@>`).
    solution: |
      SELECT count(*)
      FROM events
      WHERE event_name = 'create_project'
        AND properties @> '{"template": "kanban", "private": true}';
    hints:
      - "a @> b is true when JSON a contains everything in JSON b."
      - "Write the pattern as a JSON literal: '{\"template\": \"kanban\", \"private\": true}'"
      - "SELECT count(*) FROM events WHERE event_name = 'create_project' AND properties @> '{\"template\": \"kanban\", \"private\": true}';"
    explain: |
      `@>` compares typed JSON values: `true` the boolean, not the string `'true'`. It's also the operator a **GIN index** on `properties` can accelerate.
  - prompt: |
      Growth wants the **total number of people invited**, split by **how** they were invited (`via`: email or link). Columns: via, invitees.
    solution: |
      SELECT properties->>'via', sum((properties->>'invitees')::int)
      FROM events
      WHERE event_name = 'invite_teammate'
      GROUP BY 1;
    hints:
      - "invitees is a number inside the JSON. ->> gives text, so cast it before summing."
      - "sum((properties->>'invitees')::int)"
      - "SELECT properties->>'via', sum((properties->>'invitees')::int) FROM events WHERE event_name = 'invite_teammate' GROUP BY 1;"
    explain: |
      Everything out of `->>` is text. Cast (`::int`, `::numeric`, `::boolean`) before doing maths or comparisons, or `'10' < '9'` comes back to bite you.
keyidea:
  - "`jsonb` stores JSON documents in a column: good for data whose shape varies (event properties, settings, API payloads)."
  - "`->'key'` returns JSON (for chaining); `->>'key'` returns **text**. Cast text before maths: `(p->>'n')::int`."
  - "`@>` = contains: `props @> '{\"private\": true}'`. A GIN index makes it fast."
  - "A missing key gives NULL."
  - "When NOT to use it: fields you filter, join or constrain on every day belong in real columns, with types and constraints."
reasoning:
  - kind: concept
    prompt: |
      Every dashboard filters events by `properties->>'device'`. Should `device` stay inside the JSON?
    choices:
      - text: "Yes. JSONB is flexible, so keep everything there."
        why: "Flexibility costs you types, constraints and simple indexes on a field you use constantly."
      - text: "No. Promote it to a real `device` column (typed, constrainable, simply indexable), and keep rare, varying details in JSON."
        correct: true
        why: |
          JSONB is great for data whose shape varies or is rarely queried. A field you filter on in every report deserves a column.
      - text: "Move all JSON fields into columns."
        why: "Event properties differ per event type; a column for each would be mostly NULL and need a migration per release."
    takeaway: |
      Hot, stable fields → **columns**. Varying, occasional details → **JSONB**.
video:
  why:
    - show: "Every event is a bit different"
      say: "A login event wants to remember the device. A new project wants to remember its template. An invite wants to remember who sent it. And the mobile team invents a new one every release. Do you add a new column every time?"
    - show: "A pocket for odd things"
      say: "You'd end up with sixty columns, nearly all of them empty. So Postgres gives you a sort of pocket. One column, where each row can keep its own little set of labels and values."
  how:
    - show: "Reaching into the pocket"
      say: "To get something out, you use an arrow. And there are two of them. The one with two heads gives you plain text, and that's nearly always the one you want."
      code: |
        SELECT properties->>'device' FROM events;
    - show: "The arrow that bites"
      say: "The one with a single head gives you back a piece of JSON, still in its wrapping. If you compare that with ordinary text, it fails. So if a comparison looks right and won't work, count the arrow heads."
    - show: "Don't put everything in there"
      say: "It's tempting to throw everything in. Please don't. Inside the pocket, nobody checks your spelling, or your types, or whether it's even there. All those guards from a few lessons ago can't see in."
  recap:
    - show: "If you always need it, give it a column"
      say: "So here's my rule. If you filter on it every day, or every row has it, it's earned a real column. The pocket is for the odds and ends."
---
## Why

Tasklane's app sends extra details with each event: the device for a login, the template for a new project, how a teammate was invited. Every event type has **different** details, and the mobile team adds new ones every release. A column per detail would mean a schema migration every week and mostly-NULL columns. Postgres can store these as **JSON** inside a column, and still query them.

## What

A `jsonb` column holds a JSON document per row:

| event_name | properties |
|---|---|
| login | `{"device": "ios", "app_version": "3.2.1"}` |
| create_project | `{"template": "kanban", "private": true}` |
| invite_teammate | `{"via": "email", "invitees": 3}` |

Operators:

| Expression | Result |
|---|---|
| `properties -> 'device'` | `"ios"` (jsonb) |
| `properties ->> 'device'` | `ios` (text) |
| `properties @> '{"private": true}'` | true / false |
| `properties ? 'device'` | does the key exist? |


```viz
type: steps
steps:
  - caption: "Each event carries a JSON document whose shape depends on the event."
    say: "Every event has its own little bundle of details, and each bundle looks different."
    tables: [{name: events, cols: [id, event_name, properties], rows: [[1, login, '{"device":"ios","app_version":"3.2.1"}'], [2, login, '{"device":"web"}'], [3, create_project, '{"template":"kanban","private":true}']]}]
  - caption: "properties->>'device' pulls one key out as text. A missing key gives NULL."
    say: "We reach in and pull out the device. If an event doesn't have one, that's fine. We just get a null."
    tables: [{name: result, cols: [id, "properties->>'device'"], rows: [[1, ios], [2, web], [3, null]], highlight: [0, 1]}]
```

## How

```sql
SELECT properties->>'template' AS template, count(*)
FROM events
WHERE event_name = 'create_project'
  AND properties @> '{"private": true}'
GROUP BY 1;
```

## Gotcha

`WHERE properties->'device' = 'ios'` fails: `->` returns JSON, and `'ios'` isn't valid JSON (it would need to be `'"ios"'`). Use `->>` to compare with text. More broadly: JSON skips the database's type checks and constraints. If a field is important enough to filter on in every report, promote it to a real column.
