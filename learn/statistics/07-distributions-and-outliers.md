---
title: "Distributions and outliers"
module: 0
minutes: 11
keyidea:
  - "Draw a **histogram** before you calculate anything. The shape decides which numbers make sense."
  - "Two humps usually mean **two groups** in one pot. Separate them."
  - "An outlier is a **question**: mistake, different kind of thing, or a real extreme? Don't delete it out of habit."
code:
  - title: "find the suspicious ones"
    prompt: |
      Write two functions:

      - `histogram(xs, width)`: a dict from the start of each box to the number of values in it. A box contains `start ≤ x < start + width`, and starts are multiples of `width`. Only boxes with values, in order.
      - `outliers(xs)`: the values outside `Q1 − 1.5 × IQR` and `Q3 + 1.5 × IQR`, in their original order. Use `statistics.quantiles(xs, n=4, method="inclusive")` for Q1 and Q3.
    starter: |
      import statistics

      def histogram(xs, width):
          return {}

      def outliers(xs):
          mean, sd = statistics.mean(xs), statistics.stdev(xs)
          return [x for x in xs if abs(x - mean) > 3 * sd]      # finds nothing here. Why?

      orders = [310, 420, 380, 290, 350, 405, 330, 370, 80000]
      print(histogram(orders, 100))
      print(outliers(orders))
    solution: |
      import statistics

      def histogram(xs, width):
          boxes = {}
          for x in sorted(xs):
              start = x // width * width
              boxes[start] = boxes.get(start, 0) + 1
          return boxes

      def outliers(xs):
          q1, _, q3 = statistics.quantiles(xs, n=4, method="inclusive")
          low, high = q1 - 1.5 * (q3 - q1), q3 + 1.5 * (q3 - q1)
          return [x for x in xs if x < low or x > high]

      orders = [310, 420, 380, 290, 350, 405, 330, 370, 80000]
      print(histogram(orders, 100))
      print(outliers(orders))
    tests: |
      assert histogram([5, 12, 19, 20], 10) == {0: 1, 10: 2, 20: 1}, "5 → box 0, 12 and 19 → box 10, 20 → box 20."
      assert list(histogram([35, 5, 12], 10)) == [0, 10, 30], "Return the boxes in order, from the smallest start."
      assert histogram([], 10) == {}, "No values, no boxes."
      assert outliers(orders) == [80000], "80,000 should be found. It inflates the standard deviation so much that it hides behind it. Quartiles aren't affected."
      assert outliers([10, 11, 12, 13, 14]) == [], "Nothing is unusual in 10, 11, 12, 13, 14."
      assert outliers([-900, 10, 11, 12, 13, 14, 900]) == [-900, 900], "Look on both sides, and keep the original order."
    hints:
      - "`x // width * width` gives you the start of the box."
      - "The middle value of the three quartiles is the median. You don't need it here."
reasoning:
  - kind: frame
    prompt: "A colleague has removed \"the top 1% as outliers\" from the revenue report. What do you ask?"
    choices:
      - text: "\"Why not the top 2%?\""
        why: "The percentage isn't the problem."
      - text: "\"Who are they? What share of our revenue do they bring in?\""
        correct: true
        why: "In many businesses, a few customers bring in a large part of the money. Removing them removes the business."
      - text: "Nothing, that's common practice."
        why: "Common, yes. But here it changes the answer to the question."
    takeaway: "Look at the shape first, and ask outliers who they are."
video:
  why:
    - show: "The average guest"
      say: "A restaurant has two kinds of guests. Families at seven o'clock, and students at eleven. On average, they come at nine. So the owner puts all his staff on at nine. And stands there, in an empty room, with six waiters. The average guest didn't exist."
  how:
    - show: "Stack them up"
      say: "If he'd drawn a picture, he'd have seen it at once. You make little boxes. Seven to eight, eight to nine, and so on. And for each guest, you put a brick in the box. Now you don't have a number, you have a landscape. That's a histogram."
      points: ["One box per hour", "One brick per guest", "Two hills: two groups"]
    - show: "Typical landscapes"
      say: "You'll soon recognise the landscapes. A hill in the middle, that's height, or measurement errors. A steep start and a long slope to the right, that's money, waiting, followers. And two hills, that's two stories in one table."
      points: ["One hill: mean works well", "Long slope: use the median", "Two hills: split first"]
    - show: "The lonely brick"
      say: "And then there's a single brick, far off to the right. An order for eighty thousand rupees. What do you do? Please don't just throw it away. Ask who it is. Perhaps somebody typed a zero too many. Perhaps it's a company that orders lunch for everyone. And perhaps that's your most important customer."
    - show: "Three answers"
      say: "So there are three answers. A mistake? Correct it, or take it out and say so. Something of a different kind? Look at it separately. Real, just large? Then it stays, and you choose numbers that can cope with it."
      points: ["Mistake: fix or remove, and say so", "Different kind: look separately", "Real: keep it, use the median"]
  recap:
    - show: "Look first"
      say: "So look first, then calculate. It takes ten seconds, and it's the only way to notice that there are two hills."
---
## Why

Mean and standard deviation describe a single, fairly even hill. Real data often looks different. If you calculate first, you get a tidy number for something that doesn't exist.

```guess
q: "The histogram of delivery times has one hill at 20 minutes and one at 55. What's the best next step?"
options:
  - "Report the average, 37 minutes"
  - "Find out what separates the two groups"
  - "Delete everything above 40 minutes"
answer: 1
why: "Hardly any order takes 37 minutes. Perhaps one hill is city and the other suburbs, or bikes and cars. Each group deserves its own number."
```

## What

| Shape | Typical examples | Describe it with |
|---|---|---|
| Bell (normal) | Heights, measurement errors, averages | Mean, standard deviation |
| Long tail to the right | Income, order values, waiting times | Median, p75, p95 |
| Two humps | Mixed groups | Separate, then each one |
| Pile at one value | Zeros, a minimum order of ₹99 | Share of the pile, then the rest |

**The IQR rule** marks suspicious values: everything below `Q1 − 1.5 × IQR` or above `Q3 + 1.5 × IQR`, where `IQR = Q3 − Q1`. It uses the middle half, so the outliers themselves can't shift the limit much.

## How

1. Draw the histogram with **several bin widths**. Too few bins hide humps, too many show only noise.
2. With a long tail, also try a logarithmic axis.
3. Look at the 10 largest and 10 smallest rows, as whole rows.
4. For each suspicious value, decide: mistake, different kind or real.
5. Report both if it matters: "₹412 with the wholesale order, ₹386 without".

## Gotcha

The IQR rule finds *unusual* values, not *wrong* ones. In data with a long tail, it marks many perfectly normal rich customers. Deleting everything it marks makes your report clean and wrong.
