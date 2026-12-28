---
title: Understand the domain before the code
module: 0
minutes: 9
keyidea:
  - The **domain** is the real-world business your software serves, meaning its people, words, rules and money.
  - Learn a new domain by asking who the users are, what they pay for, what can go wrong, and what words mean.
  - Most expensive bugs are not coding mistakes. They are **misunderstood rules** of the domain.
reasoning:
  - kind: bug
    prompt: |
      A food-delivery company asks for "the number of orders last month". An engineer counts every row in the `orders` table and reports **2,410**. The operations head says the real number is **2,144**. What most likely went wrong?
    choices:
      - text: "The database lost some rows."
        why: Possible, but rare. Databases are very good at not losing rows. Look for a meaning problem before a storage problem.
      - text: "The engineer counted cancelled orders too. In this business, 'an order' means a delivered order."
        correct: true
        why: |
          In most delivery businesses, a cancelled order isn't revenue and isn't counted. The table holds every attempt; the business counts only completed ones. The query was correct code with the wrong meaning.
      - text: "The query was too slow and timed out."
        why: A timeout would give an error, not a different number.
    takeaway: |
      Before you count anything, ask what the word means in this business. "Order", "user" and "active" have different definitions in every company.
video:
  why:
    - show: "What is an order?"
      say: "Let me ask you something that sounds silly. What's an order? If someone pays, and then cancels a minute later, was that an order? Ask sales, and it's yes. Ask finance, and it's no. Now, which one did you just put in your dashboard?"
    - show: "Perfect code, wrong thing"
      say: "You can write perfect code and still build the wrong thing. A delivery dashboard that counts cancelled orders as sales. A payment app that rounds money the wrong way."
    - show: "These are domain errors"
      say: "None of those are programming mistakes. The engineer simply didn't understand the business. That business, its people, words, rules and money, is called the domain."
  how:
    - show: "Ask six questions"
      say: "So in your first week anywhere, ask. Who are the users? How does the business make money? What are the three most important numbers, and exactly how is each one defined?"
    - show: "And three more"
      say: "What can go wrong, and what does it cost? What words do people use, and what do they mean? And what changed recently? Changes explain most surprises in data."
    - show: "Say it back"
      say: "Then, before any query or feature, say the request back in the business's own words. So you want delivered orders, in Mumbai, by week, in India time? Half of all bugs die in that one sentence."
    - show: "Ask the person nearest the problem"
      say: "And talk to the person who's closest to it. Not the manager's manager. The person who packs the boxes knows things that aren't written down anywhere."
  recap:
    - show: "Words have local meanings"
      say: "Order, user and active mean something different in every company. Ask before you count."
    - show: "Domain bugs are the costly ones"
      say: "And most expensive bugs aren't coding mistakes. They're misunderstood rules of the business."
    - show: "Be the one who asks"
      say: "You're allowed to ask basic questions in your first month. After a year, it gets embarrassing. So use it while you've got it."
---
## Why

You can write perfect code and still build the wrong thing. A payment app that rounds money the wrong way, a hospital system that confuses "admitted" with "registered", a delivery dashboard that counts cancelled orders as sales. None of these are programming errors. They are **domain** errors: the engineer did not understand the business.

In the job simulations on Day Zero, almost every trap is a domain trap. The SQL is the easy part.

```guess
q: "Sales says there were 1,200 orders yesterday, finance says 1,080. Who's wrong?"
options:
  - "Sales"
  - "Finance"
  - "Possibly nobody: they may define \"order\" differently"
answer: 2
why: "One may count cancelled orders, the other not. Ask for the definition before you look for the bug."
```

## What

The **domain** is the real-world world your software lives in:

- **People:** who uses it, who pays for it, who is affected by it. (Customers, riders, store managers, finance.)
- **Words:** the vocabulary, and what each word *precisely* means here. ("Active user" might mean logged in this week, or paid this month.)
- **Rules:** what is allowed and what must never happen. (A refund can't exceed the payment. A rider can carry one order at a time.)
- **Money:** how the business earns, what each customer is worth, what each mistake costs.

## How

When you join a team, or start a project, ask these questions in your first week. Write down the answers.

1. **Who are the users, and what do they come to do?** Describe one real user's day.
2. **How does the business make money?** Per order, per subscription, a fee per payment?
3. **What are the three most important numbers**, and exactly how is each one defined?
4. **What can go wrong**, and what does each failure cost? (A late delivery, a failed payment, a fraud.)
5. **What words do people use**, and what do they mean? Keep a glossary.
6. **What changed recently?** A new store, a new price, a new law. Changes explain most surprises in data.

A good habit: before writing any query or feature, say the request back in the business's own words. *"So you want the number of delivered orders in Mumbai, by week, in India time?"* Half of all bugs die in that sentence.

## Gotcha

Don't trust the column name. A column called `status` or `active` tells you *that* something is recorded, not *what it means*. Ask someone who works with it every day, or read how the value gets written.
