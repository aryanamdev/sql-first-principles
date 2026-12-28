// The catalogue: courses (one subject each) and role tracks (a curriculum that pulls in courses,
// practice and job simulations in the order a working professional needs them).
// Curricula are based on what entry-level job posts ask for (see docs/curriculum.md for sources).
import type { IconName } from './ui/Icon'

export type Course = {
  slug: string
  title: string
  tagline: string
  icon: IconName
  status: 'live' | 'soon'
  hue: number // accent hue for the course card
  why: string // the problem this subject exists to solve
  outcomes?: string[]
  syllabus: { title: string; topics: string[] }[]
}

export const COURSES: Course[] = [
  {
    slug: 'foundations', title: 'Engineering Foundations', icon: 'layers', status: 'live', hue: 160,
    tagline: 'Start here. How engineers think, how computers and the internet work, the logic of programming, and how real software gets built.',
    why: 'Every tool you will learn sits on the same few ideas. Learn them once, from the ground up, and every later course makes sense.',
    syllabus: [
      { title: 'Thinking like an engineer', topics: ['What engineers actually do', 'First principles thinking', 'Understanding the domain'] },
      { title: 'How computers work', topics: ['Bits and encodings', 'CPU, memory and disk', 'Programs, processes, threads'] },
      { title: 'The logic of programming', topics: ['Values and state', 'Decisions and loops', 'Functions', 'Algorithms and cost'] },
      { title: 'Data', topics: ['Lists, maps and records', 'Files, formats and databases'] },
      { title: 'How the internet works', topics: ['Clients, servers, HTTP', 'Opening a website, step by step'] },
      { title: 'How software is built', topics: ['Frontend, backend, database, APIs', 'Git, tests and shipping'] },
    ],
  },
  {
    slug: 'sql', title: 'SQL from First Principles', icon: 'database', status: 'live', hue: 222,
    tagline: 'From your first SELECT to cohort retention, window functions and query plans, on real, messy business data.',
    why: 'Most business facts live in relational databases. SQL is how you ask them questions without waiting for an engineer.',
    outcomes: [
      'Answer real business questions with SELECT, joins and aggregates',
      'Think in the order Postgres actually runs your query',
      'Use window functions, CTEs and recursive queries with confidence',
      'Design schemas, write safe transactions and read EXPLAIN plans',
      'Build retention cohorts, funnels, MRR and anomaly detection',
    ],
    syllabus: [
      { title: 'Foundations', topics: ['What a database is', 'Tables, rows and keys', 'A query is a question'] },
      { title: 'Beginner', topics: ['SELECT and WHERE', 'NULL logic', 'Sorting', 'Text and date functions'] },
      { title: 'Intermediate', topics: ['Aggregates and GROUP BY', 'Every kind of JOIN', 'Subqueries', 'CASE and UNION'] },
      { title: 'Advanced', topics: ['CTEs and recursion', 'Window functions', 'Time buckets, pivots, streaks'] },
      { title: 'Engineering', topics: ['Schema design', 'Constraints and writes', 'Transactions', 'Indexes, JSONB, views'] },
      { title: 'Master', topics: ['Analytics case studies', 'Query optimisation', 'Interview problems'] },
    ],
  },
  {
    slug: 'business', title: 'Metrics & Business Sense', icon: 'target', status: 'live', hue: 28,
    tagline: 'How a business makes money, which numbers describe it, and how to turn a vague ask into one clear question.',
    why: 'A correct query that answers the wrong question is worthless. Analysts are paid for choosing what to measure.',
    syllabus: [
      { title: 'How businesses make money', topics: ['Revenue, cost and margin', 'Unit economics: CAC, LTV, payback', 'Marketplaces, subscriptions, transactions'] },
      { title: 'Metrics that mean something', topics: ['Defining a metric precisely', 'North star and input metrics', 'Ratios, rates and their denominators', 'Vanity metrics and Goodhart\'s law'] },
      { title: 'Framing a vague question', topics: ['What decision will this change?', 'Breaking a metric into a tree', 'Hypotheses before queries'] },
      { title: 'Funnels, cohorts and retention', topics: ['Funnel drop-off', 'Cohort tables', 'Churn and its many definitions'] },
    ],
  },
  {
    slug: 'spreadsheets', title: 'Spreadsheets for Analysis', icon: 'table', status: 'live', hue: 140,
    tagline: 'Excel and Google Sheets the way analysts use them: cleaning, lookups, pivots and quick models.',
    why: 'Nearly every team still shares numbers in a spreadsheet. It is the fastest way to check a result and the way most stakeholders read one.',
    syllabus: [
      { title: 'Cells are a tiny program', topics: ['References, relative and absolute', 'Formulas as functions of other cells', 'Why one typed number breaks a model'] },
      { title: 'Cleaning', topics: ['Text, dates and numbers stored as text', 'Duplicates and blanks', 'Splitting and trimming'] },
      { title: 'Lookups and joins', topics: ['XLOOKUP and INDEX/MATCH', 'What a lookup has in common with a JOIN', 'Missing matches'] },
      { title: 'Summaries', topics: ['Pivot tables', 'SUMIFS and COUNTIFS', 'Charts a manager can read'] },
      { title: 'Small models', topics: ['Inputs, assumptions, outputs', 'Scenarios', 'Sanity checks'] },
    ],
  },
  {
    slug: 'statistics', title: 'Statistics You Actually Use', icon: 'chart', status: 'live', hue: 300,
    tagline: 'Averages, spread, samples and uncertainty: enough statistics to know when a number is real and when it is noise.',
    why: 'Data is a sample of a messy world. Statistics tells you how much to trust a difference before someone spends money on it.',
    syllabus: [
      { title: 'Describing data', topics: ['Mean, median and when each lies', 'Spread: range, variance, percentiles', 'Distributions and outliers'] },
      { title: 'Samples and uncertainty', topics: ['Why a sample varies', 'Standard error from first principles', 'Confidence intervals'] },
      { title: 'Comparing groups', topics: ['Is this difference real?', 'p-values without the myths', 'Multiple comparisons'] },
      { title: 'Relationships', topics: ['Correlation', 'Simpson\'s paradox', 'Correlation is not causation'] },
      { title: 'Experiments', topics: ['A/B test design', 'Sample size and power', 'Peeking and other ways to fool yourself'] },
    ],
  },
  {
    slug: 'storytelling', title: 'Dashboards & Data Storytelling', icon: 'film', status: 'live', hue: 12,
    tagline: 'Choose the right chart, build a dashboard people open twice, and write a memo that ends in a decision.',
    why: 'An insight nobody acts on did not happen. The last step of analysis is making someone else understand it in one minute.',
    syllabus: [
      { title: 'Seeing data', topics: ['Which chart answers which question', 'Axes, scales and honest charts', 'Colour with a purpose'] },
      { title: 'Dashboards', topics: ['One audience, one decision', 'Metric definitions on the page', 'A BI tool: Power BI or Looker Studio'] },
      { title: 'Writing for decisions', topics: ['Answer first', 'Caveats that matter', 'The one-page memo'] },
      { title: 'Presenting', topics: ['Telling the story of a number', 'Handling the hard question'] },
    ],
  },
  {
    slug: 'python', title: 'Python for Data', icon: 'code', status: 'live', hue: 50,
    tagline: 'Python and pandas for the jobs SQL and spreadsheets do badly: files, APIs, automation and quick statistics.',
    why: 'Some work is repetitive or too big for a sheet. A short script does it the same way every time.',
    syllabus: [
      { title: 'Python basics for analysts', topics: ['Values, lists, dicts', 'Functions and loops', 'Reading errors'] },
      { title: 'pandas', topics: ['DataFrames as tables', 'Filtering, grouping, merging', 'The SQL you already know, in pandas'] },
      { title: 'Getting data', topics: ['CSV, Excel and JSON', 'Calling an API', 'Querying a database from Python'] },
      { title: 'Automating the boring parts', topics: ['A weekly report script', 'Charts with matplotlib'] },
    ],
  },
  {
    slug: 'dsa', title: 'Data Structures & Algorithms', icon: 'layers', status: 'live', hue: 152,
    tagline: 'Arrays, hash maps, trees and graphs from the ground up: why each one exists and which problem it makes cheap.',
    why: 'Every program stores and finds things. The structure you choose decides whether that takes a millisecond or an hour.',
    syllabus: [
      { title: 'Cost', topics: ['Counting steps: Big-O', 'Memory and time trade-offs'] },
      { title: 'Linear structures', topics: ['Arrays and dynamic arrays', 'Linked lists', 'Stacks and queues', 'Two pointers and sliding windows'] },
      { title: 'Hashing', topics: ['How a hash map finds things in one step', 'Collisions', 'Sets and counting problems'] },
      { title: 'Trees', topics: ['Binary search trees', 'Heaps and priority queues', 'B-trees: why databases use them'] },
      { title: 'Graphs', topics: ['Representing a graph', 'BFS and DFS', 'Shortest paths', 'Topological sort'] },
      { title: 'Techniques', topics: ['Recursion', 'Binary search on answers', 'Greedy', 'Dynamic programming'] },
    ],
  },
  {
    slug: 'networking', title: 'Networking & HTTP', icon: 'terminal', status: 'live', hue: 205,
    tagline: 'What happens between typing a URL and seeing a page: DNS, TCP, TLS, HTTP and CDNs.',
    why: 'Every backend is a program that talks over a network. Most production bugs are about that conversation.',
    syllabus: [
      { title: 'Getting a packet there', topics: ['IP addresses and routing', 'TCP vs UDP', 'Ports'] },
      { title: 'Names', topics: ['DNS lookups step by step', 'Caching and TTLs'] },
      { title: 'Secure channels', topics: ['TLS handshake', 'Certificates and trust'] },
      { title: 'HTTP', topics: ['Requests, responses, status codes', 'Headers and caching', 'HTTP/2 and HTTP/3', 'WebSockets'] },
      { title: 'At scale', topics: ['Load balancers', 'CDNs', 'Latency budgets'] },
    ],
  },
  {
    slug: 'apis', title: 'Building APIs', icon: 'code', status: 'live', hue: 175,
    tagline: 'Design, build and test HTTP APIs that other teams can depend on.',
    why: 'An API is a promise to other programs. Breaking it, or making it ambiguous, breaks someone else\'s product.',
    syllabus: [
      { title: 'Resources and verbs', topics: ['REST from first principles', 'Status codes that mean something', 'Validation at the boundary'] },
      { title: 'Correctness', topics: ['Idempotency keys', 'Pagination', 'Concurrency and race conditions'] },
      { title: 'Auth', topics: ['Sessions vs tokens', 'Password hashing', 'Permissions'] },
      { title: 'Living with it', topics: ['Versioning', 'Testing: unit, integration, contract', 'Logs, metrics and traces'] },
      { title: 'Shipping', topics: ['Containers', 'CI/CD', 'Config and secrets'] },
    ],
  },
  {
    slug: 'security', title: 'Web Security', icon: 'lock', status: 'live', hue: 0,
    tagline: 'Auth, sessions, injection, XSS and secrets: how attacks work, so you can design them out.',
    why: 'Attackers read your code more carefully than your users do. Knowing how an attack works is the only way to prevent it by design.',
    syllabus: [
      { title: 'Trust boundaries', topics: ['Never trust input', 'The OWASP Top 10, explained'] },
      { title: 'Injection', topics: ['SQL injection and parameters', 'Command and template injection'] },
      { title: 'The browser', topics: ['XSS', 'CSRF', 'CORS and CSP'] },
      { title: 'Identity', topics: ['Storing passwords', 'Sessions, JWTs and their traps', 'OAuth in plain words'] },
      { title: 'Secrets and data', topics: ['Keys and rotation', 'Least privilege', 'Row-level security'] },
    ],
  },
  {
    slug: 'system-design', title: 'System Design', icon: 'chart', status: 'live', hue: 28,
    tagline: 'Caches, queues, replicas and shards: the trade-offs behind systems that stay up under real load.',
    why: 'One server is easy. Systems get hard when traffic, data and failure arrive at the same time.',
    syllabus: [
      { title: 'Estimating', topics: ['Requirements first', 'Back-of-the-envelope numbers'] },
      { title: 'Building blocks', topics: ['Caching', 'Queues and background work', 'Load balancers, stateless servers', 'CDNs and object storage'] },
      { title: 'Scaling data', topics: ['Replication', 'Partitioning and sharding', 'SQL vs NoSQL, honestly', 'Consistency and CAP'] },
      { title: 'Reliability', topics: ['Timeouts, retries, idempotency', 'Rate limiting, graceful degradation', 'Logs, metrics, traces'] },
      { title: 'Case studies', topics: ['URL shortener', 'Payments ledger', 'Rate limiter', 'Chat app', 'News feed', 'Notifications', 'Ride matching'] },
    ],
  },
  {
    slug: 'distributed', title: 'Distributed Systems', icon: 'database', status: 'live', hue: 45,
    tagline: 'Consistency, consensus, retries and idempotency: why things break when there is more than one machine.',
    why: 'Networks drop messages and clocks disagree. Distributed systems is the study of staying correct anyway.',
    syllabus: [
      { title: 'Failure', topics: ['Partial failure', 'Timeouts are guesses', 'Exactly-once is a myth'] },
      { title: 'Time and order', topics: ['Clocks and ordering', 'Logical clocks'] },
      { title: 'Consistency', topics: ['CAP and PACELC', 'Isolation levels', 'Eventual consistency'] },
      { title: 'Agreement', topics: ['Leader election', 'Raft, step by step'] },
      { title: 'Patterns', topics: ['Idempotency', 'Sagas and outbox', 'Event sourcing'] },
    ],
  },
  {
    slug: 'claude', title: 'Working with Claude', icon: 'terminal', status: 'live', hue: 16,
    tagline: 'Prompting, projects, skills, Claude Code, the API and MCP: how to get real work done with AI, and how to check it.',
    why: 'AI can do much of the typing. The people who do well are the ones who can give it a clear task, the right context and a way to prove the result.',
    syllabus: [
      { title: 'Working in the AI era', topics: ['What changes and what does not', 'Delegate, check, decide', 'Choosing a model and effort'] },
      { title: 'Prompting well', topics: ['Goal, context, format, limits', 'Examples and structure', 'Long documents and sources', 'Improving a prompt with tests'] },
      { title: 'Claude for everyday work', topics: ['Projects, files and artifacts', 'Skills and connectors', 'Checking what it says'] },
      { title: 'Claude Code', topics: ['The agent loop in your repository', 'CLAUDE.md, plans and checks', 'Skills, hooks, permissions, subagents'] },
      { title: 'Building with the API', topics: ['Messages, roles and state', 'Structured outputs', 'Tools and the agent loop', 'Prompt caching and cost'] },
      { title: 'MCP', topics: ['Why a common protocol', 'Servers, tools, resources, prompts', 'Security'] },
      { title: 'Using AI responsibly', topics: ['Privacy and secrets', 'Honesty about AI help', 'Proving your own skill'] },
    ],
  },
  {
    slug: 'llms', title: 'How LLMs Work', icon: 'bolt', status: 'live', hue: 268,
    tagline: 'Tokens, embeddings, attention and sampling, explained from first principles, so you know what the model can and cannot do.',
    why: 'You will work next to models every day. Knowing how they produce text tells you when to trust them.',
    syllabus: [
      { title: 'Text as numbers', topics: ['Tokens', 'Embeddings and meaning as distance'] },
      { title: 'Predicting the next token', topics: ['Attention, intuitively', 'Training vs inference', 'Why models hallucinate'] },
      { title: 'Controlling output', topics: ['Sampling and temperature', 'Context windows', 'Prompts and system instructions'] },
      { title: 'Limits', topics: ['Cost and latency', 'Bias and privacy', 'What fine-tuning changes'] },
    ],
  },
  {
    slug: 'ai-engineering', title: 'AI Engineering: RAG & Agents', icon: 'target', status: 'live', hue: 190,
    tagline: 'Retrieval, vector search, tool calling and evaluation: building reliable products on top of models.',
    why: 'A model alone does not know your data and cannot act. Products wrap it with retrieval, tools and checks.',
    syllabus: [
      { title: 'Context', topics: ['Giving a model the right information', 'Chunking and vector search', 'RAG end to end'] },
      { title: 'Tools and agents', topics: ['Tool calling', 'Agent loops', 'When not to use an agent'] },
      { title: 'Evaluation', topics: ['Golden datasets', 'Rubrics and LLM-as-judge', 'Error analysis on traces'] },
      { title: 'Production', topics: ['Guardrails', 'Cost and latency budgets', 'Prompt injection'] },
    ],
  },
  {
    slug: 'experiments', title: 'Product Sense & Experiments', icon: 'bell', status: 'live', hue: 330,
    tagline: 'Understand users, decide what to build, and test whether it worked.',
    why: 'Most product ideas do not move the metric they were built for. Experiments are how teams find out cheaply.',
    syllabus: [
      { title: 'Users and problems', topics: ['Jobs to be done', 'Talking to users', 'Prioritising'] },
      { title: 'Metric trees', topics: ['From goal to input metrics', 'Guardrail metrics'] },
      { title: 'Experiments', topics: ['Designing an A/B test', 'Reading results', 'When you cannot run one'] },
      { title: 'Writing', topics: ['PRDs and one-pagers', 'Decision memos'] },
    ],
  },
]

export const minutes = (exercises: number) => 6 + exercises * 4 // rough reading + practice time per lesson

// Role tracks: what learners actually want to become.
// A unit is live when it points at a live course (optionally a subset of its levels) or a job simulation.
export type Unit = { title: string; why: string; course?: string; levels?: number[]; sim?: string }
export type Phase = { title: string; goal: string; units: Unit[] }
export type Track = {
  slug: string; title: string; status: 'live' | 'soon'; pitch: string
  weeks: number; hoursPerWeek: number
  jobs: string[] // job titles this prepares you for
  outcomes: string[]
  phases: Phase[]
  capstone: string
}

export const TRACKS: Track[] = [
  {
    slug: 'data-analyst', title: 'Data Analyst', status: 'live', weeks: 16, hoursPerWeek: 8,
    pitch: 'Turn vague business questions into metrics, queries and decisions a manager acts on.',
    jobs: ['Data Analyst', 'Business Analyst', 'Product Analyst (junior)', 'MIS / Reporting Analyst'],
    outcomes: [
      'Turn a vague request into a precise question and a metric',
      'Pull and clean data with SQL and spreadsheets',
      'Know when a difference is real and when it is noise',
      'Present an answer as a chart and a one-page memo',
      'Show recruiters closed tickets from real-style companies',
    ],
    phases: [
      {
        title: 'Think like an analyst', goal: 'Know what the business wants before touching data.',
        units: [
          { title: 'Thinking like an engineer', course: 'foundations', levels: [0], why: 'First principles and understanding the domain: the habits every analyst ticket depends on.' },
          { title: 'Metrics & business sense', course: 'business', why: 'Choosing what to measure is the job. Everything else is tooling.' },
          { title: 'Spreadsheets for analysis', course: 'spreadsheets', why: 'The fastest way to look at data and the format stakeholders read.' },
        ],
      },
      {
        title: 'Get the data', goal: 'Answer any question the database can answer, correctly.',
        units: [
          { title: 'SQL: foundations to intermediate', course: 'sql', levels: [0, 1, 2], why: 'Filtering, joining and aggregating cover most day-to-day requests.' },
          { title: 'SQL: advanced analytics', course: 'sql', levels: [3, 5], why: 'Cohorts, retention and running totals are where analysts earn trust.' },
        ],
      },
      {
        title: 'Trust the numbers', goal: 'Separate signal from noise before anyone acts on it.',
        units: [{ title: 'Statistics you actually use', course: 'statistics', why: 'Averages lie, samples vary and correlation fools people. This is the defence.' }],
      },
      {
        title: 'Make it land', goal: 'Get a decision out of your analysis.',
        units: [{ title: 'Dashboards & data storytelling', course: 'storytelling', why: 'An insight nobody understands in a minute does not change anything.' }],
      },
      {
        title: 'Work experience', goal: 'Do the job, with vague tickets and an AI that is sometimes wrong.',
        units: [
          { title: 'Fetchly: quick commerce', sim: 'fetchly', why: 'Deliveries, refunds, cancellations and a coupon that may not have worked.' },
          { title: 'Paywise: UPI payments', sim: 'paywise', why: 'Outages, success rates, chargebacks and a pricing change.' },
          { title: 'Stayloop: hotel bookings', sim: 'stayloop', why: 'Occupancy, cancellations, discounts and what a booking is really worth.' },
        ],
      },
      {
        title: 'Stretch', goal: 'Skills that set you apart once the core is solid.',
        units: [
          { title: 'Python for data', course: 'python', why: 'Automate the weekly report and handle data too big for a sheet.' },
          { title: 'System design for analysts', course: 'system-design', levels: [0, 2], why: 'Where data really lives: replicas, lag and shards explain why a dashboard and the app disagree.' },
        ],
      },
    ],
    capstone: 'A public proof-of-work page with at least 8 closed tickets: each with the question you framed, your query, the AI mistake you caught and your memo.',
  },
  {
    slug: 'backend', title: 'Backend Engineer', status: 'live', weeks: 24, hoursPerWeek: 10,
    pitch: 'Data structures as engineering decisions, APIs, and systems that stay up. Interview-ready at the end.',
    jobs: ['Backend Engineer (SDE-1)', 'Software Engineer', 'Platform Engineer (junior)'],
    outcomes: [
      'Pick data structures by their cost, and explain why in an interview',
      'Build and test an HTTP API that handles retries and concurrency',
      'Model data, write safe transactions and index for real queries',
      'Design out the common security holes',
      'Sketch a system that survives load and partial failure',
    ],
    phases: [
      {
        title: 'Foundations', goal: 'Understand the machine, the network and the logic before any framework.',
        units: [{ title: 'Engineering foundations', course: 'foundations', why: 'Computers, programming logic, data, the internet and how software ships: the base everything else stands on.' }],
      },
      {
        title: 'Problem solving', goal: 'Write code that is correct, then make it cheap.',
        units: [{ title: 'Data structures & algorithms', course: 'dsa', why: 'Every feature stores and finds things. Interviews test exactly this.' }],
      },
      {
        title: 'How the web works', goal: 'Understand every hop of a request.',
        units: [
          { title: 'Networking & HTTP', course: 'networking', why: 'A backend is a program that talks over a network. Most outages start there.' },
          { title: 'Building APIs', course: 'apis', why: 'Your API is a promise to other programs: validation, idempotency, auth, tests.' },
        ],
      },
      {
        title: 'Data', goal: 'Store data so it stays correct and fast.',
        units: [
          { title: 'SQL: the essentials', course: 'sql', levels: [1, 2], why: 'You will read and write queries daily, and review the ones an ORM generates.' },
          { title: 'SQL: schema, transactions and indexes', course: 'sql', levels: [4], why: 'Constraints, isolation and indexes are what keep data correct under load.' },
        ],
      },
      {
        title: 'Production', goal: 'Ship code that other people can trust.',
        units: [
          { title: 'Web security', course: 'security', why: 'Injection, XSS and broken auth are still the most common breaches.' },
          { title: 'Working with Claude: Claude Code and the API', course: 'claude', levels: [1, 3, 4, 5], why: 'Teams expect you to work with a coding agent and to review what it writes.' },
        ],
      },
      {
        title: 'Scale', goal: 'Reason about systems bigger than one machine.',
        units: [
          { title: 'System design', course: 'system-design', why: 'Caches, queues and replicas: the trade-offs every senior interview asks about.' },
          { title: 'Distributed systems', course: 'distributed', why: 'Retries, ordering and consistency when the network lies.' },
        ],
      },
      {
        title: 'Work experience', goal: 'Do the job, with vague problems and an AI that is sometimes wrong.',
        units: [{ title: 'Tixly: event ticketing', sim: 'tixly', why: 'A flash sale, double-sold seats, double charges, bots and a slow checkout. Design it, defend it, write the note.' }],
      },
    ],
    capstone: 'Six design tickets at Tixly, an event-ticketing company: survive a flash sale, stop double-sold seats and double charges, beat ticket bots, find a slow checkout, design reminders. Each ends in a design note on your proof page.',
  },
  {
    slug: 'ai-product', title: 'AI-era Product & Ops Analyst', status: 'live', weeks: 14, hoursPerWeek: 8,
    pitch: 'Metrics, experiments and AI tools: judge what AI produces and turn it into decisions.',
    jobs: ['Product Analyst', 'Associate Product Manager', 'Business / Strategy Ops', 'AI Operations Analyst'],
    outcomes: [
      'Break a product goal into metrics and test ideas with experiments',
      'Pull your own numbers instead of waiting for an analyst',
      'Explain what an LLM can and cannot do, and why',
      'Evaluate an AI feature with a rubric and a golden dataset',
      'Write a decision memo a team can act on',
    ],
    phases: [
      {
        title: 'How software works', goal: 'Follow engineers in any discussion.',
        units: [
          { title: 'Engineering foundations: the essentials', course: 'foundations', levels: [0, 4, 5], why: 'Thinking like an engineer, how the internet works and how apps are built, without the deep internals.' },
          { title: 'System design trade-offs', course: 'system-design', levels: [0, 1, 3], why: 'Caches, queues and graceful degradation: the trade-offs behind every "why is this hard?" from engineers.' },
        ],
      },
      {
        title: 'Product sense', goal: 'Decide what is worth building and how to know if it worked.',
        units: [
          { title: 'Product sense & experiments', course: 'experiments', why: 'Most ideas do not move their metric. Experiments find out cheaply.' },
          { title: 'Metrics & business sense', course: 'business', why: 'Funnels, cohorts and unit economics are the language of every product review.' },
        ],
      },
      {
        title: 'Self-serve data', goal: 'Answer your own questions.',
        units: [
          { title: 'SQL: enough to self-serve', course: 'sql', levels: [0, 1, 2], why: 'Filtering, joins and GROUP BY answer most product questions without a ticket to the data team.' },
          { title: 'Statistics you actually use', course: 'statistics', why: 'Reading an A/B test correctly is worth more than running ten of them.' },
        ],
      },
      {
        title: 'Working with AI', goal: 'Use models well and catch them when they are wrong.',
        units: [
          { title: 'Working with Claude', course: 'claude', why: 'Briefing, checking and automating with an AI is now part of nearly every job on this list.' },
          { title: 'How LLMs work', course: 'llms', why: 'Knowing how text is produced tells you when to trust it.' },
          { title: 'AI engineering: RAG, agents and evals', course: 'ai-engineering', why: 'Evaluation is the bottleneck for every team shipping an AI feature.' },
        ],
      },
      {
        title: 'Make it land', goal: 'Turn analysis into a decision.',
        units: [{ title: 'Dashboards & data storytelling', course: 'storytelling', why: 'Memos and one-pagers are how product decisions get made.' }],
      },
      {
        title: 'Work experience', goal: 'Do the job, with vague requests and an AI that is sometimes wrong.',
        units: [{ title: 'Learnly: live classes', sim: 'learnly', why: 'A vague completion problem, an A/B test someone wants to stop early, an AI doubt-solver that needs a rubric, and a ship-or-kill call.' }],
      },
    ],
    capstone: 'Five product tickets at Learnly, a live-classes company: frame a completion problem, size an opportunity, read an A/B test, set the bar for an AI doubt-solver, and recommend ship or kill.',
  },
]

/** Is this unit open to learners today? */
export const unitLive = (u: Unit) => !!u.sim || COURSES.find((c) => c.slug === u.course)?.status === 'live'
