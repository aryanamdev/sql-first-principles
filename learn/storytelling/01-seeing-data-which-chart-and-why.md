---
title: "Seeing data: which chart, and why"
module: 0
minutes: 9
keyidea:
  - "Choose the chart from the **question**: compare, change over time, spread, relationship or share."
  - "People judge **position and length** well, and angle, area and colour shades badly."
  - "Bars start at **zero**. Use colour to point at one thing, not to decorate."
reasoning:
  - kind: better
    prompt: "You must show that customer satisfaction fell from 82% to 78% over six months, and that delivery delays are the main reason people give. What works best?"
    choices:
      - text: "One pie chart per month."
        why: "Readers would have to compare angles across six pies to see a 4-point change."
      - text: "A line for satisfaction over the six months, and beside it sorted bars of the reasons, with \"late delivery\" coloured."
        correct: true
        why: "Each chart answers one question. The line shows the change, the bars compare the reasons, and colour points at the main one."
      - text: "Bars for satisfaction with the axis starting at 75%."
        why: "It would make a 4-point fall look like a collapse, because bar length would no longer mean anything."
    takeaway: "One question, one chart, one thing highlighted."
video:
  why:
    - show: "The nine-slice pie"
      say: "Somebody puts a pie chart on the screen. Nine slices, nine colours, and a little legend at the side. And the whole room goes quiet, because everybody's busy matching colours. By the time you've worked it out, they've moved on to the next slide."
    - show: "Your eyes have favourites"
      say: "It isn't your fault. Your eyes are brilliant at some things, like seeing which of two bars is longer. And they're terrible at others, like comparing the angle of two slices. A good chart asks your eyes to do what they're already good at."
  how:
    - show: "Start with the question"
      say: "So don't open the chart menu and wander around. Say your question first. Which is biggest? That's bars. How's it changing? That's a line. Do these two go together? Dots. Is everyone similar, or all over the place? A histogram."
      points: ["Which is biggest: sorted bars", "How is it changing: a line", "Do they go together: dots", "How spread out: a histogram"]
    - show: "Bars must start at zero"
      say: "One rule you should never break. Bars start at zero. A bar says, I'm this long, so I'm this much. Chop off the bottom, and ninety eight looks half the size of a hundred. That's a small lie, and people do notice."
    - show: "Lines can zoom in"
      say: "Lines are different. A line is about the slope, not the height. So it's all right to zoom in. A patient's temperature on a scale that begins at zero would tell the doctor nothing at all."
    - show: "Use colour like a highlighter"
      say: "And colour. Think of a highlighter pen. If you highlight the whole page, you've highlighted nothing. Make everything grey, and then give one bar a colour. Now everyone looks there first, and you didn't have to say a word."
      points: ["Everything else: grey", "The one that matters: colour", "Check it works in black and white"]
  recap:
    - show: "Say it before you draw it"
      say: "Here's a trick. Finish this sentence before you make the chart. This shows that. If you can't finish it, you don't need a chart yet. If you can, you've just written your title."
    - show: "Squint"
      say: "And when it's done, lean back and squint at it. Whatever you still see, that's what your audience will remember."
---
## Why

A chart is a machine for answering one question quickly. The wrong type makes the reader work it out, and most won't.

```guess
q: "Which of these is easiest for the eye to compare accurately?"
options:
  - "The areas of two circles"
  - "The angles of two pie slices"
  - "The lengths of two bars from the same line"
answer: 2
why: "We judge position and length well, angles and areas badly. That's why bars beat pies for almost every comparison."
```

## What

| Question | Chart |
|---|---|
| Which is bigger? | Sorted horizontal bars |
| How did it change over time? | Line |
| Are two things related? | Scatter plot |
| How is it spread? | Histogram or box plot |
| What share of the whole? | One stacked bar, or a pie with 2 to 3 slices |
| What is the exact number? | A table, or just the number |

Research on perception (Cleveland and McGill, 1984) found that people read **position on a common scale** most accurately, then length, then angle, then area and colour shade.

## How

**Honest axes:**

- Bars start at zero, because their length is the message.
- Lines may start elsewhere, because the slope is the message. Label the axis clearly.
- Avoid two different vertical axes. By stretching one, you can make any two lines "match".
- Keep time evenly spaced, including the months with no data.

**Colour with a purpose:**

- **Highlight:** grey for all, one strong colour for the point.
- **Categories:** at most five or six, and the same colour for the same thing on every chart.
- **Amounts:** light to dark in one hue.
- About 1 man in 12 has some form of colour blindness, most often red-green. Add labels or shapes too.

**Declutter:** remove 3D, heavy gridlines and legends you can replace with a direct label.

## Gotcha

A map is tempting whenever data has places in it. But a large empty state fills the eye while a tiny crowded city vanishes. Unless location itself is the point, sorted bars are clearer.
