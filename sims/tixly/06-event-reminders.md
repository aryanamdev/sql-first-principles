---
title: Remind everyone before the show
from: { name: Sana Qureshi, role: Product Manager }
free: true
brief: |
  We want to send a reminder to every ticket holder 3 hours before their show: SMS plus email with the entry QR code. Big shows have 40,000 attendees. Also the OTP for login must never get slow because of this. Can you design it?
frame:
  kind: frame
  prompt: |
    What are the real requirements behind this request?
  choices:
    - text: "Send 40,000 messages as fast as possible."
      why: Speed alone isn't the goal. The messages must be timely, not duplicated, respect opt-outs, and must not hurt OTPs.
    - text: "Deliver one reminder per ticket holder around the 3-hour mark, never twice, respecting opt-outs, without slowing critical messages like OTPs."
      correct: true
      why: |
        That's the full shape: a scheduled bulk job, deduplication, preferences, and isolation from critical traffic.
    - text: "Build a new SMS provider integration."
      why: We already have providers. The design is about scheduling, queuing and isolation.
  takeaway: |
    Turn "send X" into the real requirements: timing, exactly-once, preferences and impact on other traffic.
decisions:
  - kind: better
    prompt: |
      How should 40,000 reminders be produced for a show?
    choices:
      - text: "At show time minus 3 hours, the web server loops over all ticket holders and calls the SMS provider for each."
        why: A request that runs for many minutes ties up a server, stops halfway if it crashes, and can't be retried safely.
      - text: "A scheduled job creates one reminder job per ticket on a **bulk queue**, each with an idempotency key like `reminder:{ticket_id}`; workers send them at the provider's allowed rate."
        correct: true
        why: |
          Jobs survive crashes and retry independently. The key makes a resent job harmless ("already sent"). Workers pace themselves to provider limits, so 40,000 messages flow over a few minutes instead of overwhelming anything.
      - text: "Ask customers to set their own phone reminders."
        why: That's not designing the feature.
    takeaway: |
      Bulk work goes through a queue of small, idempotent jobs, not one long loop.
  - kind: tool
    prompt: |
      Login OTPs use the same SMS provider. How do you guarantee reminders never delay them?
    choices:
      - text: "Send reminders at night when fewer people log in."
        why: Reminders are tied to show times, so you can't choose the hour freely.
      - text: "Separate queues and workers: `sms.critical` for OTPs with reserved provider capacity, `sms.bulk` for reminders that only use what's left."
        correct: true
        why: |
          Isolation means bulk traffic can never sit in front of an OTP. Even if 40,000 reminders are waiting, OTP workers keep sending at full speed.
      - text: "Make the OTP code valid for 30 minutes instead of 5."
        why: That weakens security to hide a design problem.
    takeaway: |
      Critical and bulk traffic get separate lanes.
review:
  kind: ai
  prompt: |
    The AI assistant's design: *"Put all SMS (OTPs, reminders, promotions) into one queue, processed in order, with 20 workers. Retry any failed send up to 5 times."* What's the most important flaw?
  choices:
    - text: "20 workers is too few."
      why: More workers don't fix the ordering problem.
    - text: "One shared queue means a big reminder batch sits in front of OTPs, and blind retries can send duplicates when a provider times out after actually sending."
      correct: true
      why: |
        Two failures in one design: no isolation for critical messages, and retries without idempotency. Separate queues fix the first; idempotency keys plus checking delivery status fix the second.
    - text: "Retries should be 3 times, not 5."
      why: The count matters less than whether a retry is safe.
  takeaway: |
    Look for shared lanes and unsafe retries in any messaging design.
memo:
  prompt: |
    Write the design note for Sana: how reminders work, how OTPs stay fast, and how you prevent duplicates.
  rubric:
    - Describes the scheduled job creating one queued reminder per ticket
    - Explains separate critical and bulk queues and why OTPs stay fast
    - Explains how duplicates are prevented (idempotency key per ticket, status check before retry)
    - Mentions opt-outs and what happens if a provider is down
  sample: |
    **How it works:**
    - Every 5 minutes, a scheduler finds shows starting in about 3 hours and puts one **reminder job per ticket** on a bulk queue. Each job is keyed `reminder:<ticket id>`, so it can only ever be sent once.
    - Workers send SMS and email at the rate our providers allow. 40,000 reminders go out over about 5 minutes.
    - People who opted out of SMS get email only.

    **OTPs stay fast:** they have their own queue and workers with reserved capacity. Reminders never wait in front of them.

    **No duplicates:** before retrying a failed send, a worker checks the provider's status for that message. If our main SMS provider is down, jobs wait and retry, then fail over to our backup provider after 10 minutes.

    **Ready to build:** about 4 days of work, plus a test with a 40,000-ticket show in staging.
---
**Data you have:** the SMS provider allows 200 messages per second per account. A typical big show has 25,000 to 40,000 attendees. OTP volume peaks at about 30 per second.
