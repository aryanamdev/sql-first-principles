---
name: Fetchly
tagline: Groceries in 10 minutes, from 9 dark stores across Bangalore, Mumbai and Delhi NCR.
industry: Quick commerce
dataset: qcommerce
role: Junior Data Analyst
manager: { name: Priya Raman, role: Head of Analytics }
---
Welcome to Fetchly. You're our new **Junior Data Analyst**, and you report to me.

Here's how work arrives: people from ops, finance, support and growth send you questions. They won't be precise, because they aren't analysts. Your job is to turn each one into a clear question, answer it with data, check that the answer is right, and tell them **what to do**.

A few things about our data that will save you a day:

- Every timestamp is stored in **UTC**. The business runs on **India time**: when someone says "March" or "12 March", they mean India time (`AT TIME ZONE 'Asia/Kolkata'`).
- An order is either `delivered` or `cancelled`. Only delivered orders have a row in `deliveries`.
- The rider app sometimes fails to sync the drop-off, so a few deliveries have no `delivered_at`.
- One refund can be split into several rows in `refunds`.
- Customers type their own city at signup. Don't trust it; the store an order came from tells you where it really happened.
- **Goregaon** is our newest store. It opened on 1 March 2024.

We also use an AI assistant. It's fast and usually confident. Sometimes it's confidently wrong, and part of your job is to catch that before it reaches a decision.

Every ticket you close goes into your **proof of work**: the question, your query, your check of the AI, and your memo.
