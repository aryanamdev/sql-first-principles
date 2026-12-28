---
title: The test is winning, let's ship it!
from: { name: Kabir Anand, role: Growth Manager }
brief: |
  Day 3 of our reminder test and it's already winning: 46% vs 42% on track for 3+ classes, p = 0.04!! Can we stop now and send it to everyone? Exams start next week and I don't want to waste time.
frame:
  kind: frame
  prompt: |
    The plan said: 14 days, 2,400 students per group. What's the real question here?
  choices:
    - text: Whether 0.04 is below 0.05
      why: It is. But that rule only holds for one look, at the planned end.
    - text: "Whether a result on day 3 of 14 can be trusted, when we've looked every day and nobody has had a full week yet"
      correct: true
      why: |
        The metric is about classes **per week**. On day 3 nobody has finished a week. And checking every day makes lucky leads much more likely to look real.
    - text: Whether reminders annoy students
      why: Important, and we should watch it. But it isn't what decides whether day 3 is enough.
  takeaway: |
    Before reading a result, check that the measurement could already be finished.
decisions:
  - kind: concept
    prompt: |
      Kabir looks at the result every day, and plans to stop the first time p is below 0.05. If the reminder does nothing at all, what happens over 14 days?
    choices:
      - text: He has a 5% chance of a false alarm, as usual
        why: That's the chance for a single look. He takes up to 14.
      - text: "His chance of a false alarm is several times higher than 5%, because every look is another chance to get lucky"
        correct: true
        why: |
          The numbers wander up and down. The more often you look, the more likely you are to catch them at a high point. With daily looks for two weeks, it's roughly 20% or more.
      - text: He can't have a false alarm, because the test is randomised
        why: Randomising makes the groups fair. It doesn't remove luck.
    takeaway: |
      Peeking is fine. Stopping because of what you see is what breaks the test.
  - kind: better
    prompt: |
      It's day 14: 44.1% against 42.3%. The difference is 1.8 points, with a range from -1.0 to 4.6. Unsubscribing from messages rose from 1% to 3%. What do you recommend?
    choices:
      - text: "Ship it. It's positive."
        why: The range includes zero and slightly below. And three times as many families have switched off our messages, including the important ones.
      - text: "Don't ship this version. The gain isn't clear, and the cost is. Try fewer, better reminders next."
        correct: true
        why: |
          The guardrail decides here. When a family unsubscribes, we also lose class changes and payment notices, and they rarely come back.
      - text: "Reminders don't work. Never try again."
        why: We tested one version. The range still allows a useful effect of up to 4.6 points.
    takeaway: |
      An unclear win with a clear cost is not a win.
review:
  kind: ai
  prompt: |
    The AI assistant adds: *"Among class 11 girls in Rajasthan the effect was +19 points (p = 0.01). Recommend targeting this segment."* It had checked 48 segments. What do you say?
  choices:
    - text: Great, let's start with that group.
      why: Out of 48 groups, a couple will look amazing by chance alone.
    - text: "With 48 segments you'd expect about two false alarms even if nothing works. It's an idea for the next test, not a result."
      correct: true
      why: |
        5% of 48 is 2.4. The assistant looked everywhere and reported the best one. Finding a surprising group is only interesting if it shows up again in new data.
    - text: Ask for the p-value to three decimals.
      why: More decimals don't change how many places it looked.
  takeaway: |
    When somebody shows you the best of many, ask how many there were.
memo:
  prompt: |
    Write to Kabir on day 3. He's excited and in a hurry. Say no in a way that he can accept.
  rubric:
    - Acknowledges the good sign and his deadline.
    - Explains why day 3 isn't enough, without jargon.
    - Says when there will be an answer and what happens then.
    - Offers something useful for the meantime.
  sample: |
    Kabir, that's a promising start, and I can see why you want it out before the exams.

    **I'd still let it run until the 14th.** We're counting classes per week, and nobody in the test has had a full week yet. Early leads often shrink. If we stop on a lucky day, we'll message 40,000 families for nothing.

    **On the 15th you'll have a clear answer from me by noon.** If it's up by 2 points or more, and unsubscribes stay under 1.5%, we'll send it to everyone the same day.

    **In the meantime:** exams start next week, so could you prepare the message for that now? Then we lose no time if it works.
---
**Data you have:** daily results per group, the written test plan, and unsubscribe rates.
