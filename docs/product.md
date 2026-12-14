# Product

## In one line

First Principles gives final-year students the experience placements ask for: learn the logic behind each tool, work a simulated job at a real-feeling company, and leave with a public proof-of-work page.

## The problem

- Entry-level roles ask for experience. Students can't get experience without the role.
- Syntax is now a commodity. Any AI writes a decent JOIN in two seconds. What employers lack in juniors is **judgement**: turning a vague question into a metric, knowing which data can't be trusted, catching the AI's subtle mistake, and writing a recommendation a manager will act on.
- Courses teach syntax and hand out certificates nobody checks. Free content (YouTube, practice sites, ChatGPT) already covers syntax well.

## Who it's for (first customer)

**Final-year students** (B.Tech, BCA, MBA) preparing for placements, especially in tier-2 and tier-3 colleges. They pay for outcomes (interviews, offers), and their colleges pay to improve placement numbers.

Not yet: career switchers and working professionals. Same product, different messaging; we add them once the student story is proven.

## What we sell

Not "a course", not "an LMS". We sell **simulated job experience with proof**.

### The method (every module, every subject)

1. **Why it exists.** The problem people had before this idea was invented.
2. **See it move.** A short narrated animation of the mechanism.
3. **Build intuition.** Predict before you run; choose between approaches and explain why ("Think" exercises).
4. **The real job.** A stakeholder ticket where the concept is needed but never named.
5. **Review the AI.** AI-written work with a costly flaw. Catch it before it ships.
6. **Leave with proof.** The memo, the query and the catch, on a shareable page.

The method is the brand. Subjects are just what we point it at.

### What's built today

| Piece | Status |
|---|---|
| SQL from first principles: 64 lessons, 194 graded exercises, 64 reasoning challenges, narrated animated videos, notes, cheat sheet, patterns | Live |
| Job simulation 1: **Fetchly** (10-minute grocery delivery), Junior Data Analyst, 6 tickets | Live |
| Job simulation 2: **Paywise** (UPI payments), Risk & Data Analyst, 6 tickets | Live |
| Proof-of-work page (private, or public at `/p/<name>`) | Live |
| Accounts (GitHub, Google), progress sync | Live |
| Role tracks page: Data Analyst (open), Backend Engineer and AI-era Product & Ops Analyst (coming soon) | Live |
| More companies (travel, edtech) | Announced |
| Pricing page, Razorpay checkout, Track Pass gating (switched off until Razorpay keys are set) | Built |
| College dashboard, human/AI memo review | Not built |

### Role tracks

Each track has its own curriculum: phases, each with one goal, made of units that say why they are there. Full curricula, the reasoning and sources are in [curriculum.md](curriculum.md); the app shows them at `/tracks`.

| Track | Phases |
|---|---|
| **Data Analyst** (open) | Think like an analyst → Get the data → Trust the numbers → Make it land → Work experience → Stretch |
| Backend Engineer | Problem solving → How the web works → Data → Production → Scale |
| AI-era Product & Ops Analyst | Product sense → Self-serve data → Working with AI → Make it land |

Rule: no new track opens until the previous one has paying learners and hiring stories.

## Why we win

- Against free practice sites and courses: they grade syntax. We grade judgement (framing, sanity checks, AI review, memo) on messy, realistic data.
- Against ChatGPT: it explains concepts for free, but can't give you a company, ambiguity, graded decisions or proof an employer can open.
- Every published proof page is marketing: it carries our name to recruiters and LinkedIn.

## Business model (plan)

| Tier | Who pays | What they get | Price (India) |
|---|---|---|---|
| Free | Nobody | All SQL lessons, the "why" and "see it" of every module, first 2 tickets of every simulation | ₹0 |
| Track pass | Learner | One full role track with its simulation and proof page | ₹2,999 to ₹5,999 one-time |
| Premium / cohort | Learner | Human memo review, mock stakeholder meeting, resume and LinkedIn rewrite | ₹15,000 to ₹25,000 |
| Colleges | Placement cell | Licences for a batch, readiness dashboard | ₹500 to ₹1,500 per student per year |
| Employers (later) | Companies hiring | Branded simulations, access to top performers | Later, at volume |

One-time pricing for learners, not subscriptions. During early access every ticket is free.

## Go to market

1. Founder-led content: weekly LinkedIn and YouTube breakdowns of a real business question and where ChatGPT gets it wrong. The animations double as Reels and Shorts.
2. Hand-pick 20 to 30 learners, coach them, get them interviews. Ten "I got hired" stories before any ad spend.
3. One college pilot in person (free, 2 weeks, measured before and after), then a case study for the next 20.

## What we measure (next 90 days)

| Metric | Target |
|---|---|
| Learners starting the free simulation | 200 |
| Activation: share finishing ticket 2 | 30% or more |
| Paying learners | 30 at ₹1,999 or more |
| College pilots signed | 1 |
| Learners with interviews from their proof page | 3 |
| Time to build a new simulation | Documented, then halved |

## Open questions

- Payments are built but off: needs a Razorpay account, keys and the [go-live checklist](payments.md).
- Memo feedback is self-assessed against a rubric today. AI review is deferred on purpose; human review is the premium tier.
- Production time per module: measure on the next company and record it in the [authoring guide](authoring.md).
