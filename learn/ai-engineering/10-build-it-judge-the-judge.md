---
title: "Build it: judge the judge"
module: 2
minutes: 13
keyidea:
  - "Before you trust an AI judge, compare it with people on the same 50 to 100 answers."
  - "Overall agreement misleads when bad answers are rare. Look at **how many bad ones it catches** and how often it raises a false alarm."
  - "Improve the judge with yes/no questions, definitions and examples. Then check it again."
code:
  - title: "measure the judge"
    prompt: |
      Write `judge_report(pairs)`. Each pair is `(human, judge)`, and each value is `"good"` or `"bad"`. Return a dict with `accuracy`, `recall` and `precision`, treating `"bad"` as what we want to catch. If a division would be by zero, use `0`.
    starter: |
      def judge_report(pairs):
          return {"accuracy": 0, "recall": 0, "precision": 0}

      pairs = [("good", "good")] * 36 + [("bad", "good")] * 6 + [("good", "bad")] * 2 + [("bad", "bad")] * 6
      print(judge_report(pairs))
    solution: |
      def judge_report(pairs):
          caught = sum(h == "bad" and j == "bad" for h, j in pairs)
          really_bad = sum(h == "bad" for h, _ in pairs)
          called_bad = sum(j == "bad" for _, j in pairs)
          agree = sum(h == j for h, j in pairs)
          share = lambda a, b: a / b if b else 0
          return {"accuracy": share(agree, len(pairs)), "recall": share(caught, really_bad), "precision": share(caught, called_bad)}

      pairs = [("good", "good")] * 36 + [("bad", "good")] * 6 + [("good", "bad")] * 2 + [("bad", "bad")] * 6
      print(judge_report(pairs))
    tests: |
      r = judge_report(pairs)
      assert abs(r["accuracy"] - 0.84) < 1e-9, "42 of 50 agree, so accuracy is 0.84."
      assert abs(r["recall"] - 0.5) < 1e-9, "It caught 6 of the 12 really bad answers, so recall is 0.5."
      assert abs(r["precision"] - 0.75) < 1e-9, "It said 'bad' 8 times and was right 6 times, so precision is 0.75."
      lazy = judge_report([("good", "good")] * 95 + [("bad", "good")] * 5)
      assert lazy == {"accuracy": 0.95, "recall": 0, "precision": 0}, "A judge that never says 'bad': accuracy 0.95, recall 0, and precision 0 (avoid dividing by zero)."
    hints:
      - "Count four things: agreements, really bad, called bad, and caught (both say bad)."
      - "`sum(condition for ...)` counts how often a condition is true."
      - "Write a small helper that returns 0 when the divisor is 0."
reasoning:
  - kind: frame
    prompt: "A judge for a health information bot has 97% accuracy, 40% recall on dangerous answers and 90% precision. Is it ready?"
    choices:
      - text: "Yes, 97% is excellent."
        why: "Dangerous answers are rare, so accuracy is high almost automatically."
      - text: "No. It misses 6 of 10 dangerous answers. Improve recall first, even at the cost of more false alarms, and let people check what it flags."
        correct: true
        why: "Here a miss does harm, and a false alarm costs a minute of someone's time."
      - text: "No, because precision should be 100%."
        why: "90% is fine. Missing the dangerous ones is the problem."
    takeaway: "Ask what it misses before you admire what it gets right."
video:
  why:
    - show: "The smoke alarm that never rings"
      say: "I've got a smoke alarm with a wonderful record. It's right on ninety nine days out of a hundred. Do you want to buy it? Well, there's one fire every hundred days, and it doesn't ring for that one either. It never rings. It's a very accurate piece of plastic."
  how:
    - show: "Agreement isn't enough"
      say: "That's the trap with an AI judge. If most answers are good, a judge that says good to everything agrees with you nearly always. Ninety percent! And it hasn't caught a single bad one. So never look only at agreement."
    - show: "Two questions"
      say: "Ask two questions instead. Of the answers that really were bad, how many did it catch? And when it shouted, bad, how often was it right? The first one's about missing things. The second one's about crying wolf."
      points: ["Of the bad ones, how many caught?", "When it says bad, how often is it right?", "Both, not just one"]
    - show: "Teach it better"
      say: "If it's missing things, make your question sharper. Not, is this good? Ask, does the reply state a fact that isn't in the source? Show it two examples. Then measure again. You're now testing the tester."
    - show: "Watch its taste"
      say: "And it has a taste of its own. Judges often like long answers, and confident ones, and sometimes the one that's listed first. So swap the order now and then, and see if it changes its mind."
  recap:
    - show: "Now build it"
      say: "The exercise is a few lines of counting. But it'll change how you read every accuracy number for the rest of your life."
---
## Why

People can't read thousands of answers a day, so a model does the first pass. If it's blind to certain mistakes, your numbers look great while users suffer.

```guess
q: "100 answers, 5 of them bad. A judge says \"good\" to all of them. What's its accuracy?"
options:
  - "5%"
  - "50%"
  - "95%"
answer: 2
why: "It agrees with people on the 95 good ones. And it's worthless, because it catches 0 of the 5 bad ones. When problems are rare, accuracy hides everything."
```

## What

| | Really bad | Really good |
|---|---|---|
| Judge says bad | caught | false alarm |
| Judge says good | **missed** | fine |

- **Recall** (of bad answers) = caught ÷ all really bad.
- **Precision** = caught ÷ everything it called bad.

Which one matters more depends on the cost. For invented medical facts, missing one is terrible, so aim for high recall. For style, false alarms only annoy people.

## How

1. Two people label 50 to 100 answers, with plenty of bad ones among them.
2. If the two people disagree a lot, the rubric is unclear. Fix that first.
3. Run the judge, then compute recall and precision.
4. Read every disagreement. Sometimes the judge is right.
5. Sharpen the rubric, then test on **new** examples.
6. Repeat this whenever you change the judge's model or prompt.

## Gotcha

A judge from the same model family may share the blind spots of the model it's judging. For important decisions, use a different model as judge, and keep a weekly human sample.
