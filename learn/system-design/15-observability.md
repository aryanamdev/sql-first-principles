---
title: "Observability: logs, metrics and traces"
module: 3
minutes: 9
keyidea:
  - You can't fix what you can't see. **Observability** is being able to answer "what is happening and why?" from the outside.
  - '**Metrics** are numbers over time (requests, errors, latency). **Logs** are records of events. **Traces** follow one request across services.'
  - Alert on what users feel, such as error rate and slow requests (latency percentiles like p99), not on every internal number.
reasoning:
  - kind: concept
    prompt: |
      A dashboard shows **average** checkout latency is a healthy 180 ms. Yet support is flooded with "checkout is stuck" complaints. What should you look at?
    choices:
      - text: "Nothing. The average proves checkout is fast."
        why: An average hides the slow tail. If 97% of requests take 100 ms and 3% take 3 seconds, the average still looks fine.
      - text: "The p99 latency (the time within which 99% of requests finish), then traces of the slowest requests."
        correct: true
        why: |
          Percentiles show the tail that users actually complain about. A trace of one slow checkout then shows which step, such as a payment call or a slow query, took the time.
      - text: "The server's CPU graph."
        why: CPU might be fine while requests wait on a slow dependency. Start from what the user experiences.
    takeaway: |
      Averages hide pain. Watch percentiles and errors, and use traces to find where the time went.
video:
  why:
    - show: "The doctor can't open you up"
      say: "When you feel ill, the doctor doesn't open you up to have a look. She takes your temperature, listens to your chest, and asks when it started. She works from signs. In production, that's all you get, too."
    - show: "No debugger in production"
      say: "In production you can't pause the program and look around. When something breaks at two in the morning, all you have is what the system recorded."
    - show: "So record the right things"
      say: "Observability is designing the system so those records exist, and answer the question: what is happening, and why?"
  how:
    - show: "Metrics, logs, traces"
      say: "Metrics are numbers over time, like requests and errors. Logs are records of events. And traces follow one request across every service, so the slow step stands out."
      code: |
        API 12ms → orders 30ms → payment 2900ms
    - show: "Averages hide pain"
      say: "Watch latency as percentiles, not averages. If three percent of checkouts take three seconds, the average still looks healthy. The ninety-ninth percentile doesn't."
    - show: "Alert on what users feel"
      say: "And alert on symptoms users feel, like error rate and slow requests. Too many alerts teach people to ignore the one that matters."
    - show: "Write logs for a tired person"
      say: "When you write a log line, think of someone reading it at two in the morning. Something went wrong isn't any help. Payment failed, for this order, because the bank didn't answer in time. Now they can do something."
  recap:
    - show: "See it from outside"
      say: "You can't fix what you can't see."
    - show: "Percentiles and traces"
      say: "Watch percentiles and errors, give every request an id, and use traces to find where the time went."
    - show: "Before you ship"
      say: "Before you ship something, ask, if this breaks tonight, how will I know? And if the answer is, a customer will tell me, you're not finished."
---
## Why

In production you can't attach a debugger or add print statements and rerun. When something breaks at 2 am, or slowly gets worse over a week, the only way to understand it is through what the system recorded. Observability is designing the system so those recordings exist and answer your questions.

```guess
q: "The average response time is 200 ms, and users still complain. How can that be?"
options:
  - "They're impatient"
  - "A small group waits several seconds, and the average hides it"
  - "The measurement is wrong"
answer: 1
why: "Look at p95 and p99. They show how the unlucky ones are doing, and those are the ones who complain."
```

## What

Three kinds of signal:

- **Metrics:** numbers sampled over time. Requests per second, error rate, latency, queue length, database connections. Cheap to store, great for graphs and alerts.
- **Logs:** a record of individual events, ideally **structured** (fields, not just sentences):
  ```
  {"level":"error","msg":"payment failed","order_id":1001,"bank":"Ganga","ms":3021}
  ```
- **Traces:** one request's journey across services, as a timeline of spans: API 12 ms → orders service 30 ms → payment gateway 2,900 ms. The slow part is obvious.

## How

Start with the **four golden signals** for every service:

1. **Latency:** how long requests take, as percentiles (p50, p95, p99), not averages.
2. **Traffic:** how much demand there is.
3. **Errors:** the share of requests that fail.
4. **Saturation:** how full the system is (CPU, memory, queue depth, connection pool).

Then:

- Give every request an **id** and include it in every log line and trace, so you can follow one user's problem end to end.
- **Alert on symptoms users feel** ("error rate above 2% for 5 minutes", "p99 above 1 s"), and link each alert to a dashboard and a short runbook.
- Set **SLOs** (service level objectives), like "99.9% of checkouts succeed within 2 s each month". They turn "is it fine?" into a number.

## Gotcha

Too many alerts are as bad as none. If people get paged for things that fix themselves, they learn to ignore pages, and miss the real one. Every alert should be urgent, actionable and rare.
