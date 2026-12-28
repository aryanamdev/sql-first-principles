---
title: Students are leaving class early
from: { name: Arvind Menon, role: Head of Teaching }
free: true
brief: |
  Kids are leaving before the end of class. Teachers are upset. Can we add badges and a leaderboard so they stay? The other apps all have them.
frame:
  kind: frame
  prompt: |
    What's the best first step?
  choices:
    - text: Compare badge designs in other learning apps
      why: That accepts the solution before anyone has looked at the problem.
    - text: "Find out **who** leaves, **when** in the class, and what was happening then"
      correct: true
      why: |
        "Leaving early" could be boredom, a bad connection, dinner time or a lesson that's too hard. Each one needs something different, and badges fix hardly any of them.
    - text: Ask students whether they'd like badges
      why: Most will say yes, and you still won't know why they leave.
  takeaway: |
    A request usually arrives dressed as a solution. Go back one step to the problem.
decisions:
  - kind: concept
    prompt: |
      You look at last month's classes. 30% of students leave early. Two thirds of them leave in the 5 minutes after minute 40, when the teacher starts the practice problems. Students on slow connections leave no more often than others. What does this point to?
    choices:
      - text: "Something about the practice part: it may be too hard, or students may not know what to do"
        correct: true
        why: |
          The timing is the clue. If boredom or tiredness were the reason, people would drift away gradually. They leave together, at the same moment in the lesson.
      - text: Classes should be 40 minutes long
        why: Then you'd remove the practice, which is where they learn. It hides the symptom.
      - text: The video quality is poor
        why: Connection speed makes no difference in the data, so this one is unlikely.
    takeaway: |
      Look at when something happens. Timing often points to the cause.
  - kind: better
    prompt: |
      Before building anything, you can talk to a few students. Which question is best?
    choices:
      - text: "Would you stay if there were badges?"
        why: It's about an imagined future, and it suggests the answer.
      - text: "Tell me about the last class you left early. What was happening just before?"
        correct: true
        why: |
          It asks for one real event. You'll hear things like "I didn't understand the first problem, and everyone could see me doing nothing".
      - text: "Why don't you like practice problems?"
        why: It tells them what the problem is, before they've said a word.
    takeaway: |
      Ask about the last time it happened, not about your idea.
review:
  kind: ai
  prompt: |
    The AI assistant suggests this success metric for the project: *"average minutes in class, up 10%"*. What's the problem?
  choices:
    - text: Minutes can't be measured reliably.
      why: They can. Students' joining and leaving times are recorded.
    - text: "Longer isn't the goal. A teacher could simply overrun, or a student could leave the tab open. Measure students who take part in the practice and complete the class, and watch quiz results."
      correct: true
      why: |
        The metric has to be hard to improve without helping anyone. Taking part in practice is close to learning. Minutes are not.
    - text: 10% is too ambitious.
      why: The size of the target isn't the issue. It's the wrong thing to aim at.
  takeaway: |
    Ask how someone could hit the target without helping the student. If it's easy, choose a better one.
memo:
  prompt: |
    Reply to Arvind. He wants badges. Tell him what you found, and what you'd try first.
  rubric:
    - Starts with the finding (most leave when the practice begins), not with a no.
    - Explains gently why badges probably won't help.
    - Proposes one small thing to try, with a number that would show it works.
    - Mentions a guardrail or a limit of the evidence.
  sample: |
    **Most students who leave early go in the same five minutes: right when the practice problems begin.** It's two thirds of them. That doesn't look like boredom. It looks like getting stuck.

    We spoke to six of them. Four said that they didn't know how to start, and that they felt watched. A leaderboard could make that worse.

    **What I'd try first:** begin the practice with one easy problem that the teacher solves together with the class, in 10 classes over two weeks.

    **We'll know it works if** the share of students who answer at least one practice problem goes from 58% to 65%, and quiz results don't fall.

    Six conversations are a hint, not proof. That's why I'd like to test it before we change every class. Could you suggest three teachers who'd enjoy trying it?
---
**Data you have:** last month's joining and leaving times for 1,200 classes, connection quality per student, and permission to talk to students together with a parent.
