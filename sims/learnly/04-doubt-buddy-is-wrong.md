---
title: Doubt Buddy gave a wrong answer
from: { name: Leela Thomas, role: Parent Support Lead }
brief: |
  A parent sent me a screenshot. Doubt Buddy explained a physics problem beautifully, and the answer was wrong. Her son learned it that way for the test. How often does this happen? What do I tell her?
frame:
  kind: frame
  prompt: |
    What do we need to find out first?
  choices:
    - text: Which model Doubt Buddy uses, and whether there's a newer one
      why: Without a way to measure it, we wouldn't know if a new one was better.
    - text: "How often its answers are wrong, for which kinds of question, and how often it's wrong **while sounding certain**"
      correct: true
      why: |
        One screenshot tells us that it can happen. We need a rate, and a pattern. A confident wrong answer does far more harm here than "I'm not sure, please ask your teacher".
    - text: How many parents have complained
      why: Most wrong answers are never noticed. The student simply learns something false.
  takeaway: |
    Complaints show that a problem exists. Only measuring shows how big it is.
decisions:
  - kind: better
    prompt: |
      How do you build the test set?
    choices:
      - text: Ask the model to write 200 physics questions with answers
        why: It would test itself with questions that it finds natural, and its answers may contain the same mistakes.
      - text: "Take 200 real student questions, with blurry photos and spelling mistakes, across subjects and levels. Remove names, and have two teachers agree on the right answers."
        correct: true
        why: |
          Real questions contain the difficulties that matter. Two teachers catch each other's mistakes. And removing names protects children whose questions we're reading.
      - text: Use 200 questions from the textbook
        why: They're clean and typed, and may well be in the model's training data. Results would look better than real life.
    takeaway: |
      Test with what users really send, not with what's easy to collect.
  - kind: better
    prompt: |
      Which rubric would two teachers apply in the same way?
    choices:
      - text: "Rate the quality of the answer from 1 to 10"
        why: One teacher's 7 is another teacher's 5. You couldn't tell a better version from a stricter teacher.
      - text: "Yes or no: is the final answer right? Is every step right? Did it say so when it wasn't sure? Is it suitable for this class?"
        correct: true
        why: |
          Each question can be checked, and the results tell you what to fix. "Right answer, wrong step" is a different problem from "wrong answer, very sure".
      - text: "Is it helpful? (yes/no)"
        why: The wrong answer in the screenshot was very "helpful". It just wasn't true.
    takeaway: |
      A good rubric asks small questions that have an answer.
  - kind: frame
    prompt: |
      Results: 91% right overall. Maths and chemistry 95%. Physics problems with a diagram: 68%, and it's nearly always certain. What do you do this week?
    choices:
      - text: "Switch Doubt Buddy off until it reaches 100%"
        why: It never will. Students would lose help that's right 95% of the time in most subjects.
      - text: "For physics questions with a diagram, send the question to a teacher and tell the student so. Keep the rest, and show 'check this step' where it's unsure."
        correct: true
        why: |
          The harm is concentrated in one place, so the fix can be too. A person takes over exactly where the model is weak, and the student knows who is answering.
      - text: "Add 'answers may be wrong' in small print"
        why: It protects us, not the student. Nobody reads it at midnight before a test.
    takeaway: |
      Find where it fails, and put a person there first.
review:
  kind: ai
  prompt: |
    The AI assistant evaluated the new version: *"I rated 200 answers and gave an average of 4.7 out of 5. Doubt Buddy is ready."* It's the same model that Doubt Buddy uses. What's wrong?
  choices:
    - text: 200 answers are too few.
      why: More of the same judgement wouldn't help.
    - text: "It marked its own homework. It'll miss the mistakes that it makes itself, and nobody has compared its ratings with a teacher's."
      correct: true
      why: |
        A model as judge can be useful, but only after you've checked that it agrees with people, especially on the **wrong** answers. If it calls most of those good, its 4.7 means nothing.
    - text: It should have used a 10-point scale.
      why: A finer scale doesn't make an unchecked judge trustworthy.
  takeaway: |
    Before you trust the judge, test the judge.
memo:
  prompt: |
    Write the reply that Leela can send to the parent. Honest, warm, and not a legal text.
  rubric:
    - Says sorry for the specific thing that happened, and gives the correct answer or offers it.
    - Is honest that the tool makes mistakes, and where.
    - Says what has changed, not only that we take it seriously.
    - Offers the student real help.
  sample: |
    Dear Mrs Fernandes,

    Thank you for sending us that screenshot. You're right: the answer Doubt Buddy gave Rohan was wrong, and I'm sorry that he learned it that way just before his test. Our physics teacher has written out the correct solution, and it's attached.

    Your message made us check more carefully. Doubt Buddy is right most of the time, but it's much weaker at physics problems with a diagram. **From today, those questions go to a teacher instead,** and Rohan will see that a person is answering.

    Mr Iyer would be happy to spend 20 minutes with Rohan on circuits this week. Would Thursday at 6 suit you?

    Warm regards,
    Leela
---
**Data you have:** anonymised questions and answers from the last 30 days, and four teachers who can each give you two hours.
