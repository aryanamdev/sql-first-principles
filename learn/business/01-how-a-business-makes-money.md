---
title: "How a business makes money"
module: 0
minutes: 10
keyidea:
  - "**Contribution** is what one sale leaves after the costs that sale causes. Revenue is not profit."
  - "**CAC** is the cost of winning a customer, **LTV** the contribution they bring over their lifetime, **payback** how long until you get CAC back."
  - "The business model decides which number matters: transactions, subscriptions and marketplaces each live or die by a different one."
reasoning:
  - kind: frame
    prompt: "A grocery app's orders doubled this quarter, and so did its losses. The CEO asks for a plan to \"grow faster so we become profitable\". What do you check first?"
    choices:
      - text: "The contribution of one order: what is left after product, delivery, payment fees and discounts."
        correct: true
        why: "If one order loses money, more orders lose more money. If it makes money, the loss comes from fixed costs, and growth really can help. The answer decides the whole plan."
      - text: "How many app downloads there were."
        why: "Downloads don't pay for anything. They come before the question of whether an order makes money."
      - text: "Total revenue compared with last year."
        why: "You already know it doubled. Revenue says nothing about what each order costs."
    takeaway: "Before asking how to get more orders, ask what one more order leaves behind."
video:
  why:
    - show: "The busiest stall on the street"
      say: "There's a samosa stall near a station, and it's packed from morning till night. Everybody assumes the owner's rich. One evening he sits down with a notebook, and finds he loses one rupee on every samosa. So the busier he gets, the poorer he gets."
    - show: "Busy isn't the same as healthy"
      say: "Plenty of companies are that stall. Lots of orders, lots of excitement, and a small loss on each one. As an analyst, you may be the first person to notice. So let's learn to see it."
  how:
    - show: "Follow one order"
      say: "Take one food order. The customer pays four hundred rupees. Sounds good. But most of that goes to the restaurant. Then you pay the rider, then the payment fee, then the discount. What's left at the end is what the business really lives on."
      points: ["Customer pays ₹400", "Restaurant gets ₹300", "Rider costs ₹45", "Payment fee ₹8, discount ₹30", "Left over: ₹17"]
    - show: "Now add the cost of finding them"
      say: "That was one order. But how did this customer find you? You probably paid for an advert. If it cost three hundred and forty rupees to win them, and each order leaves seventeen, they need to order twenty times before you've even broken even."
      points: ["Cost to win a customer: ₹340", "Left per order: ₹17", "Orders to break even: 20"]
    - show: "Three kinds of business"
      say: "Then ask what kind of business it is. A shop makes money on each sale. A subscription makes money if people stay. And a marketplace takes a small slice, so it needs a huge number of sales, and it has to keep both sides happy."
      points: ["Transaction: margin per sale", "Subscription: how long people stay", "Marketplace: share of each sale"]
    - show: "Growth makes it louder"
      say: "And growth doesn't fix a bad order. People say, we'll make it up in volume. You won't. If you lose a rupee on each, selling a million of them just means losing a million rupees."
  recap:
    - show: "One order at a time"
      say: "So when you join any company, find one single order, and follow the money until there's nothing left to subtract. It'll teach you more than the annual report."
    - show: "Try it tonight"
      say: "Try it with something you know. Your barber, your tuition class, the tea stall. What does one more customer really leave behind?"
---
## Why

Teams celebrate revenue because it is easy to see. But a company can grow revenue every month and still be heading for zero, because each sale costs more than it brings in. If you know how money flows through one sale, you know which numbers are worth measuring.

```guess
q: "A food order brings in ₹400 from the customer. How much is typically left for the platform after the restaurant, rider, fees and discount?"
options:
  - "About ₹200"
  - "About ₹100"
  - "Under ₹50, sometimes less than nothing"
answer: 2
why: "Most of the money goes to others. In the example below, ₹17 is left. That's why small changes in delivery cost decide between profit and loss."
```

## What

**Revenue** is what customers pay you for your product. **Variable costs** happen because of a sale (ingredients, delivery, payment fees). **Fixed costs** happen anyway (rent, salaries). What a sale leaves after variable costs is its **contribution**.

| One food order | ₹ |
|---|---|
| Customer pays | 400 |
| Restaurant's share | -300 |
| Rider | -45 |
| Payment fee | -8 |
| Discount | -30 |
| **Contribution** | **17** |

A marketplace would report only its own share as revenue. The ₹400 is **gross order value** (GOV or GMV), a common source of confusion.

**Unit economics** compares one customer's cost with their value:

- **CAC** (customer acquisition cost) = sales and marketing spend ÷ new customers won.
- **LTV** (lifetime value) = contribution per order × orders over their lifetime.
- **Payback** = CAC ÷ contribution per month.

## How

1. Pick the **unit**: one order, one subscription, one booking.
2. List every cost that would vanish if that unit did not happen.
3. Divide acquisition spend by **new** customers only, not all customers.
4. Compare. With a CAC of ₹340 and ₹17 per order, a customer must order 20 times to break even. If the typical customer orders 8 times, growth makes the loss bigger.

| Model | Earns when | Watch |
|---|---|---|
| Transaction (shop) | Something is sold | Margin per sale, repeat purchases |
| Subscription (streaming) | People stay | Churn, payback |
| Marketplace (rides) | Both sides meet | Take rate, supply and demand balance |

## Gotcha

LTV is a forecast, not a fact. A young company with six months of data that claims a five-year lifetime is guessing. Use the behaviour you have actually seen, and say how long that is.
