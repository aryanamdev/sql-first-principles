# Curriculum

Every track is a curriculum for a job, not a bundle of subjects. The source of truth is [`src/catalog.ts`](../src/catalog.ts); the app renders it at `/tracks` and `/tracks/<slug>`.

## How a curriculum is built

1. **Start from the job.** List what entry-level job posts and hiring managers ask for on day one, not what a syllabus traditionally covers.
2. **Order by need.** Phases follow the order a working professional uses the skills: understand the question, get the data, check it, communicate it, then do the job.
3. **One goal per phase.** Each phase states the one thing you can do at the end of it.
4. **Every unit says why.** If we cannot write one sentence on why a unit is in the track, it is cut.
5. **Share courses, slice them.** Courses are reused between tracks. A track can take only some levels of a course (the Product track takes SQL levels 0 to 2, the Backend track takes the engineering level). Nobody is made to sit through a subject in full because it happens to be the one we built first.
6. **End in work experience.** Every track finishes with job simulations and a proof-of-work page.

## Tracks

### Data Analyst (open) · 16 weeks at ~8 h/week

| Phase | Goal | Units |
|---|---|---|
| Think like an analyst | Know what the business wants before touching data | Metrics & business sense; Spreadsheets for analysis |
| Get the data | Answer any question the database can answer, correctly | SQL levels 0 to 2; SQL levels 3 and 5 (advanced analytics) |
| Trust the numbers | Separate signal from noise | Statistics you actually use |
| Make it land | Get a decision out of analysis | Dashboards & data storytelling |
| Work experience | Do the job | Fetchly, Paywise, Stayloop job simulations |
| Stretch | Stand out once the core is solid | Python for data |

Why this shape: entry-level posts consistently ask for SQL, spreadsheets, one BI tool, basic statistics and communication, with Python as a differentiator; hiring managers increasingly test framing the right question and checking outputs, which is why business sense comes first and simulations close the track. Google's Data Analytics certificate follows a similar ask, prepare, process, analyse, share, act arc.

### Backend Engineer (open) · 24 weeks at ~10 h/week

| Phase | Goal | Units |
|---|---|---|
| Problem solving | Correct code, then cheap code | Data structures & algorithms |
| How the web works | Understand every hop of a request | Networking & HTTP; Building APIs |
| Data | Keep data correct and fast | SQL levels 1 and 2; SQL level 4 (schema, transactions, indexes) |
| Production | Ship code others can trust | Web security |
| Scale | Systems bigger than one machine | System design; Distributed systems |

Why: backend roadmaps (roadmap.sh and 2026 guides) agree on the internet and HTTP, one language, relational databases, APIs, auth, caching, security, testing, observability, queues and scaling. Interviews in India for SDE-1 still lead with DSA, so it comes first.

### AI-era Product & Ops Analyst (open) · 14 weeks at ~8 h/week

| Phase | Goal | Units |
|---|---|---|
| Product sense | Decide what is worth building and how to know it worked | Product sense & experiments; Metrics & business sense |
| Self-serve data | Answer your own questions | SQL levels 0 to 2; Statistics you actually use |
| Working with AI | Use models well and catch them when wrong | Working with Claude; How LLMs work; AI engineering: RAG, agents and evals |
| Make it land | Turn analysis into a decision | Dashboards & data storytelling |
| Work experience | Do the job | Learnly job simulation |

Why: posts for product and AI-ops roles put core craft (metrics, prioritisation, communication) first, then LLM fluency and evaluation, then SQL and analytics. Evaluation (rubrics, golden datasets, LLM-as-judge, error analysis) is described as the bottleneck for teams shipping AI features, so it is a unit of its own.

## Courses

| Course | Status | Used by |
|---|---|---|
| SQL from First Principles | Live | All three tracks, different levels |
| Metrics & Business Sense | Live | Data Analyst, Product |
| Spreadsheets for Analysis | Live | Data Analyst |
| Statistics You Actually Use | Live | Data Analyst, Product |
| Dashboards & Data Storytelling | Live | Data Analyst, Product |
| Python for Data | Live | Data Analyst (stretch) |
| Data Structures & Algorithms | Live | Backend |
| Networking & HTTP | Live | Backend |
| Building APIs | Live | Backend |
| Web Security | Live | Backend |
| System Design | Live | Backend |
| Distributed Systems | Live | Backend |
| Working with Claude | Live | Product |
| How LLMs Work | Live | Product |
| AI Engineering: RAG & Agents | Live | Product |
| Product Sense & Experiments | Live | Product |

Every course is open. SQL, Engineering Foundations, System Design, Working with Claude, How LLMs Work, AI Engineering, Python for Data, Data Structures & Algorithms and Statistics have about one lesson per topic. The others still have one overview lesson per module, covering all of the module's topics: APIs, Networking, Security, Distributed Systems, Business, Spreadsheets, Storytelling and Experiments. Splitting those is the next step, in that order.

## Sources

- [Coursera: in-demand data analyst skills (2026)](https://www.coursera.org/articles/in-demand-data-analyst-skills-to-get-hired)
- [dev.to: data analyst skills, analysis of 2,500 postings](https://dev.to/gnana_6392e836fd500a957dc/data-analyst-skills-companies-want-in-2026-2500-posting-analysis-2518)
- [DataCamp: how to get hired in analytics](https://www.datacamp.com/resources/webinars/how-to-get-hired-in-analytics)
- [Google Data Analytics Professional Certificate](https://www.coursera.org/professional-certificates/google-data-analytics)
- [roadmap.sh backend roadmap](https://roadmap.sh/backend)
- [Bell-SW: backend developer roadmap 2026](https://bell-sw.com/videos/backend-developer-roadmap-2026-what-you-need-to-know/)
- [Reforge: AI evals course](https://www.reforge.com/courses/ai-evals)
- [KDnuggets: roadmap to becoming an AI product manager in 2026](https://kdnuggets.com/the-roadmap-to-becoming-an-ai-product-manager-in-2026)
- [GrowthX: AI product skills 2026](https://growthx.club/blog/ai-product-skills-2026)

Most of these are training providers or job-post analyses, not employer surveys, so treat them as direction, and revisit every six months with real job posts from the colleges we work with.
