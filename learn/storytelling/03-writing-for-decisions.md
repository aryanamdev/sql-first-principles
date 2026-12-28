---
title: "Writing for decisions"
module: 2
minutes: 9
keyidea:
  - "Put the **answer first**, then the reasons, then the details. A busy reader may stop after one line."
  - "Include only **caveats that could change the decision**, and say how much they could change it."
  - "A one-page memo has a recommendation, the evidence, the risks and the next step with an owner and a date."
reasoning:
  - kind: better
    prompt: "Which opening line would you send to a busy director?"
    choices:
      - text: "\"This analysis examines refund trends using a cohort-based approach from January to June.\""
        why: "It describes your work, not what she should know or do."
      - text: "\"Refunds doubled in June, almost all from one supplier's chargers. I recommend pausing that supplier today.\""
        correct: true
        why: "The finding, the cause and the action, in two lines."
      - text: "\"There are several interesting findings regarding refunds, detailed below.\""
        why: "It makes her do the digging."
    takeaway: "If they stop reading after the first line, they should still know what to do."
video:
  why:
    - show: "The email with a twist ending"
      say: "You've had this email. It begins with, as you know. Then there's some background. Then what they tried. Then a table. And at the very bottom, under everything, there it is. So we think we should stop the campaign. You nearly missed it."
    - show: "We write in the order we worked"
      say: "We do that because it's the order we lived it. First I did this, then I found that. But your reader wasn't there. She's standing in a lift, with forty seconds. She wants the ending first."
  how:
    - show: "Answer first"
      say: "So start with the ending. We should stop the coupon. It cost nine lakh, and brought in almost nobody new. That's the first line. If she only reads that, she can already act."
      points: ["We should stop the coupon.", "It cost ₹9 lakh last month.", "8 in 10 users would have ordered anyway."]
    - show: "Then, how do you know?"
      say: "Next, give her the two or three strongest reasons. Not all eleven. If your three best reasons don't convince her, the other eight won't either. They'll only hide the good ones."
    - show: "Be honest, but be useful"
      say: "Now the caveats. New analysts do one of two things. They hide the doubts, or they list so many that nobody dares to do anything. So test each doubt. Could this change the decision? If not, it goes in the appendix."
      points: ["Could it change the decision?", "Yes: say it, and say how much", "No: leave it for the appendix"]
    - show: "Who does what, by when?"
      say: "And finish with a next step. Not, we should look into this. Say, Meera switches it off on Friday, and we check again in two weeks. A memo without a name and a date is just an opinion."
  recap:
    - show: "Cut it in half"
      say: "When you've finished, cut it. Take out as you know. Take out it's worth noting. Read what's left out loud. If you run out of breath, the sentence is too long."
    - show: "Give it to a stranger"
      say: "Then hand it to someone who knows nothing about it, for thirty seconds. Ask them, what should we do? If they know, send it."
---
## Why

Decisions are made by people with little time and no memory of your analysis. If they have to dig for your conclusion, many won't, and your work will not count.

```guess
q: "Your reader stops after the first sentence. Which first sentence should it have been?"
options:
  - "\"We analysed the data for March.\""
  - "\"We should stop the coupon: it cost ₹9 lakh and brought almost no new customers.\""
  - "\"As you know, coupons are important.\""
answer: 1
why: "Even if she reads nothing else, she knows what to do and why."
```

## What

A **one-page memo** has five parts:

| Part | Length | Answers |
|---|---|---|
| Recommendation | 1 to 2 sentences | What should we do? |
| Evidence | 2 to 3 points with numbers | How do you know? |
| Caveats | 1 to 3 | What could make this wrong? |
| Alternatives | 1 to 2 lines | What else did you consider? |
| Next step | 1 line | Who does what by when? |

## How

**Before**

> We looked at coupon usage in March across all cities using the orders table. We segmented users into new and existing. There were 24,000 redemptions...

**After**

> **Stop the FIRST50 coupon on Friday.** It cost ₹9 lakh in March, and 8 in 10 people who used it had already ordered before.
>
> - 24,000 redemptions, 19,200 by existing customers.
> - Cost per genuinely new customer: ₹188. Search ads: ₹95.
>
> **What could change this:** we can't see customers who used a second phone number. If one in five "new" customers were repeats, the cost rises to ₹234, which makes the case stronger.
>
> **Next step:** Meera turns it off on 3 April. I'll report on new customers on 17 April.

Habits that help:

- Round numbers: "about ₹9 lakh", not "₹9,02,341.50".
- Give each number a comparison.
- Prefer verbs: "refunds doubled", not "a doubling of refunds was observed".
- One idea per paragraph, with its first sentence carrying the point.

## Gotcha

Answer first does not mean hiding uncertainty. "We should probably stop it, and one more week of data would settle it" is a clear answer. "It depends" is not, unless you say on what.
