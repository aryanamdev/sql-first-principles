---
title: "Secrets, least privilege and row-level security"
module: 4
minutes: 9
keyidea:
  - "Give each service its **own** secret, with a short life, and practise **rotating** it before you have to."
  - "**Least privilege:** people and programs get only the access they need, for as long as they need it."
  - "**Row-level security** puts \"only your own rows\" into the database itself, so one forgotten filter can't leak everything."
reasoning:
  - kind: bug
    prompt: "A team turns on RLS for all tables and writes policies. In testing, user A can still see everyone's invoices through the app. What is the likeliest reason?"
    choices:
      - text: "RLS only works on small tables."
        why: "Size doesn't matter, though policies do need indexes to stay fast."
      - text: "The app connects as a superuser or as the table's owner, and those skip the policies."
        correct: true
        why: "Superusers always bypass RLS, and owners do unless you `FORCE` it. Use a separate role with few permissions."
      - text: "Policies only take effect after a restart."
        why: "They apply immediately."
    takeaway: "A protection you haven't tried to break is only a hope."
video:
  why:
    - show: "The spare key under the pot"
      say: "Everybody knows about the key under the flower pot. You know, your neighbours know, and so does every thief since flower pots were invented. And still, there it is. Software has flower pots too. A config file. A chat message. A screenshot."
  how:
    - show: "One key each"
      say: "So first, don't share keys. If five programs use the same password, and it leaks, which one was it? You can't tell. And changing it breaks all five. Give each one its own, and then you can cancel one without waking up the others."
      points: ["One secret per service", "You can see who used it", "Cancel one, the rest carry on"]
    - show: "Practise changing the lock"
      say: "Then practise changing it. Most teams have never tried, and they find out how hard it is on the worst possible day. The trick is to let two keys work for a little while. Add the new one, move everybody over, and then throw the old one away."
      points: ["Add the new key", "Both work for a while", "Move everyone", "Remove the old one"]
    - show: "Do they really need that?"
      say: "And how much should each key open? The program that shows reports only needs to read. So let it only read. If someone breaks into it, they can look, but they can't delete anything. You decide today how bad that day will be."
      code: |
        GRANT SELECT ON orders TO reporting;
    - show: "Someone will forget"
      say: "Now here's a very human problem. Every query in your app has to say, only this customer's rows. You've got two hundred queries. How long until somebody forgets, once? And that one time, customer A sees customer B's invoices."
    - show: "Let the database remember"
      say: "So let the database remember it for you. You tell the table, once, a person can only see their own rows. And from then on, it adds that to every query, even the ones you forgot. It's called row level security, and it's one of the best safety nets there is."
      code: |
        ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
        CREATE POLICY own_rows ON invoices
          USING (customer_id = current_setting('app.user_id')::int);
    - show: "And don't collect it at all"
      say: "And the safest data's the data that you never had. Do you really need their date of birth? If you don't collect it, nobody can steal it from you."
  recap:
    - show: "What does each key open?"
      say: "So make a list this week. Every key you've got, what it opens, and who has it. It's a dull afternoon, and it might be the most useful one this year."
    - show: "That's the course"
      say: "You now know how things break. So go and build something that doesn't. And be the person on the team who asks, kindly, what if somebody lies?"
---
## Why

Something will leak one day: a laptop, a log file, a forgotten test server. These habits decide whether that is a small incident or a headline.

```guess
q: "A reports tool only reads data. Which database rights should it have?"
options:
  - "The same as the main app, that's simpler"
  - "Read access to the tables it needs"
  - "Administrator, in case something's missing"
answer: 1
why: "If someone breaks in, they get exactly the rights of the tool. You decide today how bad that day will be."
```

## What

- **Secret:** anything that gives access: passwords, API keys, private keys, tokens.
- **Least privilege:** the smallest set of permissions that does the job.
- **Row-level security (RLS):** rules inside the database about which rows each user may see or change.
- **Data minimisation:** don't collect or keep what you don't need.

## How

**Rotation without downtime**

1. Create key B while A still works.
2. Deploy B everywhere.
3. Check that nobody uses A.
4. Revoke A.

Better still, use short-lived credentials that a cloud platform issues automatically, so there's nothing permanent to steal.

**Database roles**

```sql
CREATE ROLE reporting LOGIN;
GRANT SELECT ON orders, products TO reporting;    -- read only, two tables
```

**Row-level security in Postgres**

```sql
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;    -- applies to the table's owner too

CREATE POLICY own_rows ON invoices
  USING      (customer_id = current_setting('app.user_id')::int)    -- which rows you see
  WITH CHECK (customer_id = current_setting('app.user_id')::int);   -- which rows you may write
```

The app sets the user at the start of each transaction with `SET LOCAL app.user_id = '7'`. `SET LOCAL` ends with the transaction, so a pooled connection doesn't carry the value to the next user.

**Test it:** connect as user A and try to read user B's rows. Keep that as an automated test.

## Gotcha

Superusers, and roles with `BYPASSRLS`, skip every policy. If your app connects as an administrator, RLS looks switched on and protects nothing. Connect with an ordinary role.
