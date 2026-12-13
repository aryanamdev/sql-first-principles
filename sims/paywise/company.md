---
name: Paywise
tagline: UPI payments for 60 merchants across Bangalore, Mumbai, Delhi and Pune, from kirana stores to travel agents.
industry: Fintech · UPI payments
dataset: payments
role: Risk & Data Analyst
manager: { name: Kavitha Rao, role: Lead Data Analyst }
---
Welcome to Paywise. You're joining as a **Risk & Data Analyst**, on my team.

We move money for merchants, so mistakes here are expensive: a wrong success rate goes into an investor deck, a missed fraud pattern becomes chargebacks, a wrong fee number goes into the books. Engineering, risk, finance, sales and product will all send you questions. Answer the question they **need** answered, show your evidence, and say what to do.

What you need to know about our data:

- A **checkout** is one customer trying to pay. It can take several **attempts**: a failed UPI payment is often retried within a minute or two. `payments` has one row per attempt (`checkout_id`, `attempt`).
- Every timestamp is stored in **UTC**. The business runs on **India time** (`AT TIME ZONE 'Asia/Kolkata'`).
- The payer's bank is on `payers.bank_code`. When a bank has trouble, its customers' payments fail no matter which merchant they pay.
- We earn a fee (**MDR**) on every **successful** payment. Fees are in `pricing`, by plan, and they change over time: the standard plan went from 1.50% to 2.00% on **15 Feb 2024**.
- A **chargeback** is a customer disputing a payment with their bank. Too many, and the card networks and banks come after us.
- Ticket sizes vary wildly. Some kirana stores take wholesale payments a hundred times their usual amount.

Our AI assistant drafts analyses for people across the company. Check its work before anyone acts on it.
