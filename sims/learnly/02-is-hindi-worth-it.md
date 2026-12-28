---
title: How big is Hindi?
from: { name: Pooja Agarwal, role: Founder }
free: true
brief: |
  Everyone tells me we should launch classes in Hindi. India has 250 million school students! How big is this for us, roughly? I'm seeing investors on Thursday.
frame:
  kind: frame
  prompt: |
    What size does Pooja need to know?
  choices:
    - text: The number of school students in India
      why: It's an impressive number that has nothing to do with next year. Most of them aren't in classes 9 to 12, and many can't pay for or reach online classes.
    - text: "How many paying students we could realistically win in the **first year**, and what they'd leave after costs"
      correct: true
      why: |
        A decision needs a number that we could be held to. Start with people who have the problem, whom we can reach, and who would pay.
    - text: How many people speak Hindi
      why: Speaking Hindi isn't the same as needing a paid maths class in it.
  takeaway: |
    Size the part of the market that you could really win, not the largest number you can find.
decisions:
  - kind: better
    prompt: |
      Which way of estimating is the most convincing?
    choices:
      - text: "1% of 250 million students = 2.5 million students"
        why: The famous 1%. Nobody can say where it comes from, or how you'd get there.
      - text: "Start from what we know: 9,000 people a month visit our site and leave after choosing Hindi in the language menu. If they signed up at our usual rate of 4%, that's about 360 a month"
        correct: true
        why: |
          It's built from people who already came to us and wanted this. Every step can be checked and argued about. It's small, and that's useful to know.
      - text: "Copy the market size from a competitor's press release"
        why: You can't check it, and it was written to impress.
    takeaway: |
      Build estimates from the bottom up, using steps that somebody could disagree with.
  - kind: concept
    prompt: |
      360 new students a month, each leaving ₹600 a month after teaching costs, staying 5 months on average. A Hindi team would cost ₹9 lakh a month. What does this say?
    choices:
      - text: "It's profitable from the first month"
        why: In month one, 360 students leave ₹2.2 lakh. That's far below the ₹9 lakh it costs.
      - text: "From existing visitors alone it levels off at about 1,800 students and ₹10.8 lakh a month: just above the cost, after around five months. It depends on whether we can reach more people."
        correct: true
        why: |
          With 360 joining a month and staying 5 months, about 1,800 are active at a time. 1,800 × ₹600 = ₹10.8 lakh. So it's close to break-even, and the most important guess is how many more we can reach.
      - text: "It can never pay off"
        why: It roughly breaks even with visitors we already have, before spending anything on marketing.
    takeaway: |
      New customers per month × months they stay ≈ how many you have at a time. It's the quickest check for any subscription.
review:
  kind: ai
  prompt: |
    The AI assistant prepared a slide for the investors: *"Hindi: a ₹90,000 crore opportunity (250 million students × ₹3,600 a year)."* What do you tell Pooja?
  choices:
    - text: The multiplication is wrong.
      why: 250 million × ₹3,600 is ₹90,000 crore. The arithmetic is fine.
    - text: "It assumes every school student in India becomes a customer, including six-year-olds. An experienced investor will stop trusting the other slides too."
      correct: true
      why: |
        A number like that doesn't make us look big. It makes us look careless. A small, honest number with a clear path to a bigger one is far stronger.
    - text: It should be in dollars.
      why: The currency isn't what's wrong with it.
  takeaway: |
    An honest small number beats an impressive one that nobody believes.
memo:
  prompt: |
    Write Pooja a short answer that she can use on Thursday.
  rubric:
    - Leads with a realistic number and says how it was built.
    - Names the assumption that matters most.
    - Suggests a cheap test before building a full team.
    - Gives her one sentence she can say to investors.
  sample: |
    **From people who already visit us, Hindi would bring about 360 students a month and roughly break even after five months.** To be worth much more, we'd have to reach people who don't know us yet.

    **How I got there:** 9,000 visitors a month choose Hindi and leave. At our usual 4%, that's 360 sign-ups. They stay about 5 months, so around 1,800 at a time, each leaving ₹600 a month. That's ₹10.8 lakh, against a team cost of ₹9 lakh.

    **The guess that matters most** is the 4%. We've never sold in Hindi, so it could be 2% or 6%.

    **A cheap way to find out:** one teacher, one subject, two batches, for six weeks.

    **For Thursday:** "9,000 people a month ask us for Hindi and we send them away. We're testing it with two batches in January."
---
**Data you have:** website visits per language choice, the usual sign-up rate, contribution per student, and the average number of months that students stay.
