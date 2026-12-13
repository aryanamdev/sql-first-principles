# How First Principles works

AI can write a query in two seconds. What it can't do is decide which question to ask, notice when the data is lying, or tell a manager what to do. That's the job, and that's what you practise here.

## The two halves

**1. Learn the logic** (the SQL course). 64 short lessons, from "what is a database" to cohort retention and query plans. Each lesson:

- **Watch** a 1 to 2 minute narrated animation: why the idea exists, then what happens row by row.
- **Read** the idea in small steps: why, what, how, and the common trap.
- **Predict** the result before you run it. Guessing first is how intuition forms.
- **Practise** on real, messy data. Your answer is graded by comparing results, so any correct query passes.
- **Think**: a reasoning challenge. Which query is better, why is this one wrong, which tool fits.

**2. Do the job** (job simulations). You join a company: **Fetchly** (10-minute grocery delivery) as a Junior Data Analyst, or **Paywise** (UPI payments) as a Risk & Data Analyst. Requests arrive from people in ops, finance, support and growth. They're vague, like real ones. Each ticket has four stages:

1. **Frame it.** Decide what the question really means and which metric answers it.
2. **Query it.** Work with the company's data in the browser and submit your answer.
3. **Review the AI.** The team's AI assistant already answered, and it's wrong in a way that would cost money. Find out why.
4. **Write the memo.** Answer first, then evidence, then what to do. Check it against the rubric, then compare with how a senior analyst answered.

## Your proof of work

Every ticket you close appears on your **proof-of-work page**: the request, your memo, your query, and the AI mistake you caught. Sign in, choose a link (for example `/p/your-name`) and publish it. Put that link on your resume and LinkedIn. Recruiters see how you think, not just a certificate.

You can make the page private again at any time.

## Start here

- New to SQL: start with the SQL course, Level 0. It assumes nothing.
- Know some SQL already: jump into the Fetchly simulation, then Paywise. If a ticket feels hard, the hints point you to the right lesson's idea.

## Tips

- Read the company's welcome note. It tells you where the data is messy (time zones, missing values, split refunds).
- Run small exploring queries before you answer. `SELECT * FROM orders LIMIT 10` is never wasted.
- When a number surprises you, drill down one level (city to store, month to week) before you believe it.
- Everything runs in your browser. You can't break anything; each run starts from clean data.

## FAQ

**Do I need to install anything?** No. A real Postgres database runs inside your browser tab.

**Is it free?** During early access, yes: every lesson and every ticket. Later the first tickets of each simulation stay free.

**Do I need an account?** No. Your progress is saved in this browser. Sign in with GitHub or Google to keep it across devices and to publish your proof page.

**Can I use ChatGPT?** Yes, like at work. But you'll notice the simulation is built around the mistakes AI makes. Your job is to know when it's wrong.

**Are the companies real?** No. Fetchly, Paywise, their banks and their people are fictional. The data is generated, but modelled on the problems real analysts in quick commerce and payments face.

**Is this a certificate?** No. It's better: evidence of your work that anyone can open and read.

**How do I delete my data?** Profile → Delete account removes your account, progress and proof page. See the [privacy notice](/privacy).
