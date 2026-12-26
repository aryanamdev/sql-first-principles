---
title: Checkout is slow, but the dashboard says it's fine
from: { name: Kavya Iyer, role: Head of Support }
free: true
brief: |
  Since Tuesday lots of people say checkout "hangs" for ages and some give up. Engineering says the dashboard looks normal, average response time is 220 ms. Who's right?
frame:
  kind: frame
  prompt: |
    How should you frame this?
  choices:
    - text: "The dashboard is the ground truth, so the complaints must be exaggerated."
      why: Many independent complaints since a specific day are real signal. The dashboard may be measuring the wrong thing.
    - text: "Find out whether a subset of checkouts is slow even though the average looks fine, which step is slow, and what changed on Tuesday."
      correct: true
      why: |
        An average can hide a slow tail. If 4% of checkouts take 10 seconds, the average barely moves but thousands of people suffer. "Since Tuesday" says look for a change.
    - text: "Buy bigger servers to make everything faster."
      why: Without knowing what's slow, more hardware is a guess.
  takeaway: |
    When users and dashboards disagree, the dashboard is usually measuring the wrong thing.
decisions:
  - kind: concept
    prompt: |
      Which measurement shows the problem users describe?
    choices:
      - text: "Average checkout latency per hour."
        why: That's what the dashboard shows, and it hides the slow tail.
      - text: "**p99 latency** (99% of checkouts finish within this time) and the share of checkouts taking over 5 seconds, split by step."
        correct: true
        why: |
          Percentiles show the experience of the slowest users. Splitting by step (hold seat, create payment, confirm) points to where the time goes.
      - text: "CPU usage on the app servers."
        why: Requests that wait on another service use almost no CPU. CPU can look perfect while users wait.
    takeaway: |
      Measure latency as percentiles, per step, from the user's point of view.
  - kind: tool
    prompt: |
      p99 is 9.8 seconds since Tuesday. To find which call is slow inside one checkout, what do you use?
    choices:
      - text: "Read the app's error logs."
        why: Slow requests often succeed, so they don't appear as errors.
      - text: "A **distributed trace** of slow checkouts, showing the time spent in each call (database, payment gateway, email service)."
        correct: true
        why: |
          A trace turns "it's slow" into "8.9 of the 9.8 seconds is waiting on the GST invoice service", which we started calling **synchronously** on Tuesday. The fix is then obvious: move it to the background queue, and give every external call a timeout.
      - text: "Ask customers which button they clicked."
        why: Useful for reproducing, but it can't show what happened inside the servers.
    takeaway: |
      Traces show where the time goes. Then look at what changed.
review:
  kind: ai
  prompt: |
    The AI assistant reported: *"Average checkout latency is 220 ms, well under our 1-second target. The complaints are likely due to users' slow internet. No action needed."* What's wrong?
  choices:
    - text: "Nothing, averages are the standard measure."
      why: Averages are standard, and that's why they hide problems.
    - text: "It used the average, which hides the slow tail (p99 is 9.8 s), and blamed users' networks without evidence. A trace shows the time is spent inside our system."
      correct: true
      why: |
        Server-side timings exclude the user's network entirely, so a 9.8 s p99 measured on our servers can't be the user's internet. The conclusion contradicts the data it should have checked.
    - text: "The target should be 500 ms, not 1 second."
      why: The target isn't the problem; the measurement is.
  takeaway: |
    Check the tail before declaring things fine, and don't blame users' networks for time measured on your servers.
memo:
  prompt: |
    Reply to Kavya: who's right, why the dashboard missed it, and what's changing.
  rubric:
    - Says clearly that the customers are right
    - Explains why the average hid it (a slow tail) in plain words
    - Names the cause found in the trace and the fix (move the invoice call to a background queue, add timeouts)
    - Describes the monitoring change (alert on p99 and slow-checkout rate, not the average)
  sample: |
    **The customers are right.** About 4% of checkouts have been taking 8 to 12 seconds since Tuesday.

    **Why the dashboard looked fine:** it shows the *average*. When 96% of checkouts take 0.2 s, a few slow ones barely move the average. The slowest 1% (our "p99") jumped from 1.1 s to 9.8 s.

    **The cause:** on Tuesday we started generating the GST invoice *during* checkout, and that service is sometimes very slow. Checkout waits for it.

    **The fix (today):** invoices are generated in the background after payment, and every external call now has a 2-second timeout.

    **So this doesn't hide again:** the dashboard and alerts now track the slowest 1% of checkouts and the share taking over 5 seconds.
---
**Data you have:** checkout p50 220 ms (unchanged), p99 1.1 s before Tuesday and 9.8 s since. Tuesday's release added a call to the GST invoice service inside the payment confirmation step.
