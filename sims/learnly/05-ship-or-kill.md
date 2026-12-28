---
title: Ship it or kill it?
from: { name: Sana Mirza, role: Group Product Manager }
brief: |
  Study Rooms: quiet video rooms where students do homework together. The team has worked on it for three months and loves it. The six-week trial is over. I need your recommendation tomorrow, ship or kill. I'll back you either way.
frame:
  kind: frame
  prompt: |
    How do you make this decision fairly?
  choices:
    - text: By how much the team has already put into it
      why: Those three months are spent whichever way we decide. Only what comes next counts.
    - text: "By comparing the result with what we **said** before the trial that we'd need, and with what else the team could do next"
      correct: true
      why: |
        The bar was set when nobody had fallen in love with the answer. And every month spent here is a month not spent on something else.
    - text: By how many students say they like it
      why: Students who used it and stayed will like it. You'd be asking only the people for whom it worked.
  takeaway: |
    Decide against the bar you set beforehand, and forget what it already cost.
decisions:
  - kind: concept
    prompt: |
      The plan said: ship if it raises students completing 3+ classes a week by at least 3 points. The trial was randomised, with 6,000 students in each group. Result: +0.4 points, with a range from -1.4 to 2.2. How do you read this?
    choices:
      - text: "It works a little, so it's worth shipping"
        why: It may do nothing at all. And even the best case in the range is below the 3 points we said we'd need.
      - text: "The whole range is below 3 points. We can be fairly sure that it doesn't do what we hoped."
        correct: true
        why: |
          This isn't "we don't know". The trial was big enough to give a clear answer, and the answer is that any effect is smaller than we need.
      - text: "We should run it for another six weeks"
        why: More data would narrow the range around a small number. It's very unlikely to reach 3.
    takeaway: |
      Compare the whole range with the smallest effect worth having. That tells you whether "no clear effect" means "small" or "unknown".
  - kind: bug
    prompt: |
      The team points out: "Students who used a room at least twice completed 71% of their classes, against 48% for the others!" Why doesn't that change your mind?
    choices:
      - text: "Because 71% is still too low"
        why: The level isn't the problem.
      - text: "Because the keen students are the ones who use rooms. They'd have completed more classes anyway."
        correct: true
        why: |
          That comparison mixes what rooms do with who chooses them. The randomised groups were alike from the start, and there the gap almost disappears.
      - text: "Because they counted the classes wrongly"
        why: The count is right. The comparison isn't.
    takeaway: |
      "People who use it do better" is nearly always true, and nearly never proof.
  - kind: frame
    prompt: |
      One thing stands out: students preparing for boards, about 8% of all students, used the rooms almost every night. It wasn't a group you'd named in the plan. What do you do with that?
    choices:
      - text: "Ship it for board students now"
        why: Heavy use isn't the result we were after, and this group was noticed afterwards. It could be luck, or simply the most motivated students.
      - text: "Stop the general version. Suggest one small, planned test for board students, with a bar set in advance."
        correct: true
        why: |
          It's an interesting idea that came from the data, so it needs new data to confirm it. A small test costs weeks, not months.
      - text: "Leave it out of the memo, because it confuses the message"
        why: Sana should know. Hiding an awkward detail costs you trust when someone else finds it.
    takeaway: |
      A surprise in the data is a question for the next test, not an answer from this one.
review:
  kind: ai
  prompt: |
    The AI assistant drafted the recommendation: *"Study Rooms showed positive momentum and strong engagement among power users. We recommend continued investment to unlock its potential."* What's wrong with it?
  choices:
    - text: It's too short.
      why: Two sentences could be plenty, if they said something.
    - text: "It hides the result. It never says that the goal was missed, and its words could be written about any project."
      correct: true
      why: |
        "Positive momentum" is +0.4 points with a range that includes zero. A reader would come away believing the opposite of what the trial showed.
    - text: It should mention the team's hard work.
      why: That's kind, and belongs in the memo. But the problem is that it avoids the truth.
  takeaway: |
    If a sentence could be written about any project, it says nothing about this one.
memo:
  prompt: |
    Write the recommendation to Sana, knowing that the team will read it too.
  rubric:
    - The first line gives the decision.
    - Gives the result against the bar that was set beforehand.
    - Deals honestly with the "users do better" argument.
    - Is respectful to the team and says what was learned.
    - Has a next step with a person and a date.
  sample: |
    **I recommend that we stop Study Rooms in its current form.**

    We said we'd ship it if it raised weekly completion by 3 points. It raised it by 0.4, and the best case in the data is 2.2. The trial was well run and large enough to be clear about this.

    **What about students who loved it?** Those who used rooms often do complete more classes. But they were keener to begin with. In the randomised comparison, the difference almost disappears.

    **What we learned:** students will turn up to study quietly next to each other, which we didn't know. Board students came nearly every night. We hadn't planned to look at them, so it's a hint, not a result.

    **Next step:** Ishita writes a one-page plan by 20 January for a four-week test with board students only, and we agree on the bar before it starts. The rest of the team moves to the practice-problem project on Monday.

    The team built this quickly and tested it honestly. Because of that, we know after six weeks and not after a year.
---
**Data you have:** the original trial plan, the randomised result, usage per student, and the list of projects waiting for a team.
