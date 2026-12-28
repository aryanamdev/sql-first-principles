---
title: "Funnels, cohorts and retention"
module: 3
minutes: 11
keyidea:
  - "A **funnel** shows where people drop off between steps. Count people, in order, within a fixed time window."
  - "A **cohort** is a group that started at the same time. Following it separates real improvement from new sign-ups hiding losses."
  - "**Churn** has several honest definitions (customers or revenue, contract or behaviour). Choose one and state it."
reasoning:
  - kind: concept
    prompt: "Monthly active users rose 20% this year. For every cohort, retention after one month fell, from 45% in January to 30% in October. What is going on?"
    choices:
      - text: "The product is improving, because active users are up."
        why: "Active users mixes new and old. The cohorts show that each new group stays less."
      - text: "New sign-ups are hiding a worsening product. When sign-ups slow, active users will fall."
        correct: true
        why: "More people come in through the front door while a growing share leave through the back. The cohort view shows it early, while there is time to fix it."
      - text: "The two numbers contradict each other, so one is wrong."
        why: "Both can be true. They measure different things."
    takeaway: "Totals tell you how many came. Cohorts tell you whether they had a reason to stay."
video:
  why:
    - show: "Party by the door"
      say: "Imagine you're throwing a party, and you stand by the front door, counting people coming in. Fifty, sixty, seventy. Brilliant party. But you never look at the back door, where everyone's quietly leaving after ten minutes."
    - show: "Totals hide the back door"
      say: "Total users is counting at the front door. It keeps going up, and it feels wonderful. To know whether people are enjoying themselves, you've got to watch both doors."
  how:
    - show: "The funnel: where do they stop?"
      say: "First, where do people give up on the way in? A thousand open the app. Four hundred look at a product, a hundred and twenty add it to the basket, ninety pay. Don't just look for the smallest number. Look for the step where you're losing people that you could've kept."
      points: ["Open the app: 1,000", "View a product: 400", "Add to basket: 120", "Pay: 90"]
    - show: "The cohort: do they stay?"
      say: "Then, once they're in, do they stay? Take everyone who joined in January and follow only them. After a month, forty in a hundred are left. Now do February. Forty five. March, fifty two. Something you did is working."
      points: ["January: 40% still here after a month", "February: 45%", "March: 52%"]
    - show: "What does leaving mean?"
      say: "And what does leaving even mean? With a gym membership, it's easy. They cancel. But nobody cancels a grocery app. They just go quiet. So you have to decide how long is too long. For groceries, maybe thirty days. For flights, thirty days is nothing."
      points: ["They cancel: contract churn", "They go quiet: behaviour churn", "Customers lost, or money lost?"]
    - show: "One big customer"
      say: "Here's one more twist. You lose ten small customers, and keep one huge one. By heads, that's a disaster. By money, you hardly noticed. Both numbers are true. So say which one you're using."
  recap:
    - show: "Look at the shape"
      say: "When you look at a retention curve, don't stare at a single point. Ask if it flattens. If it goes flat, some people have found a reason to stay. If it slides all the way to zero, nobody has."
    - show: "Find the back door"
      say: "So for any product you use this week, ask yourself, where's the back door? And who's counting there?"
---
## Why

Total users almost always goes up, because it includes everyone who ever joined. It can rise while the product gets worse. To see the truth you need to know where people stop, and whether they come back.

```guess
q: "Total users grew every month this year. Can the product be getting worse?"
options:
  - "Yes: many new sign-ups can hide that people leave faster"
  - "No, growth shows that people like it"
answer: 0
why: "The total counts everyone who ever joined. Only following each month's group shows whether they stay."
```

## What

**Funnel:** the share of people who reach each step.

| Step | People | From previous step |
|---|---|---|
| Open app | 1,000 | |
| View product | 400 | 40% |
| Add to basket | 120 | 30% |
| Pay | 90 | 75% |

**Cohort table:** one row per starting month, one column per month since.

| Joined | Month 0 | Month 1 | Month 2 |
|---|---|---|---|
| Jan | 100% | 40% | 31% |
| Feb | 100% | 45% | 36% |
| Mar | 100% | 52% | not yet |

Read across to see one group fade. Read **down** to see whether newer groups do better.

**Churn** is the opposite of retention: the share you lose in a period.

## How

- **Fix the window.** "Paid within 7 days of opening." Without one, older users always look better, because they had more time.
- **Count people once.** One person who adds 10 items is one person.
- **Choose a churn definition** that fits how often people naturally use the product:

| Product | Reasonable definition of lost |
|---|---|
| Streaming plan | Cancelled or payment failed |
| Grocery app | No order in 30 days |
| Flight booking | No booking in 12 months |

- **Say whether it is customers or revenue.** Losing 10 of 100 customers is 10% customer churn. If those 10 paid 2% of the money, it is 2% revenue churn.

## Gotcha

Never fill a future cell with 0%. March customers haven't had a month 2 yet. Leave it blank, or the newest cohorts will always look like a collapse.
