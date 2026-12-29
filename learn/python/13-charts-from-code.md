---
title: "Charts from code"
module: 3
minutes: 11
keyidea:
  - "Use `fig, ax = plt.subplots()` and call methods on `ax`. Then you always know which chart you're changing."
  - "The title says the **finding**. Label the axes with units, and take away everything else."
  - "Bars start at **zero**. Lines don't have to, but say so."
code:
  - title: "a chart from plain text"
    prompt: |
      Before you use a library, draw one yourself. Write `bars(data, width=20)`. `data` is a dict: name → value (0 or more). Return one line per name, the largest first:

      `Pune   ████████████████████ 400`

      - The names are padded to the length of the longest one, then a space.
      - The largest value gets `width` blocks (`█`), the others in proportion, **starting at zero**, rounded with `round`.
      - Then a space and the value. If all values are 0, draw no blocks.
    starter: |
      def bars(data, width=20):
          lines = []
          for name, value in data.items():
              lines.append(f"{name} {value}")
          return "\n".join(lines)

      print(bars({"Goa": 90, "Pune": 400, "Mumbai": 390}))
    solution: |
      def bars(data, width=20):
          if not data:
              return ""
          pad, top = max(map(len, data)), max(data.values())
          lines = []
          for name, value in sorted(data.items(), key=lambda x: x[1], reverse=True):
              blocks = round(width * value / top) if top else 0
              lines.append(f"{name:<{pad}} {'█' * blocks} {value}")
          return "\n".join(lines)

      print(bars({"Goa": 90, "Pune": 400, "Mumbai": 390}))
    tests: |
      L = bars({"Goa": 90, "Pune": 400, "Mumbai": 390}).split("\n")
      assert [l.split()[0] for l in L] == ["Pune", "Mumbai", "Goa"], "Sort from largest to smallest."
      assert L[0].count("█") == 20, "The largest value should get the full width of 20 blocks."
      assert L[1].count("█") == 20, "390 of 400 rounds to 20 blocks. Nearly equal values should look nearly equal, so start at zero."
      assert L[2].count("█") == 4, "90 of 400 is 4.5 blocks, and round gives 4."
      assert L[2].index("█") == 7 and L[0].index("█") == 7, "Pad the names so that all bars start in the same column."
      assert L[0] == "Pune   " + "█" * 20 + " 400", "The line should be: name, padding, blocks, a space, the value."
      assert bars({"A": 1, "B": 2}, width=10).split("\n")[1].count("█") == 5, "Use the parameter width."
      assert "█" not in bars({"A": 0}), "If everything is 0, draw no blocks, and don't divide by 0."
    hints:
      - "`max(map(len, data))` is the length of the longest name, and `f\"{name:<{pad}}\"` pads it."
      - "Number of blocks: `round(width * value / top)`."
      - "Handle `top == 0` before you divide."
reasoning:
  - kind: better
    prompt: "You're making a line chart with 12 cities, and nobody can follow it. What helps most?"
    choices:
      - text: "More different colours."
        why: "Nobody can tell 12 colours apart."
      - text: "Grey lines for all of them, one colour for the city you're talking about, and its name next to the line."
        correct: true
        why: "The eye finds the point at once, and the others give the context."
      - text: "A larger legend."
        why: "Then people look back and forth even more."
    takeaway: "Let the script draw, let the title speak, and start your bars at zero."
video:
  why:
    - show: "The third time this week"
      say: "You've made this chart by hand. Select the data, insert chart, change the colours, move the legend, write the title. And on Tuesday the numbers change. And you do it all again. If you've got to make a chart more than twice, let a script draw it."
  how:
    - show: "Paper and pen"
      say: "There are two words that confuse everybody. Figure and axes. The figure's the sheet of paper. The axes, that's one drawing on it. You can have four drawings on a single sheet. So first you take the paper, then you draw."
      points: ["Figure: the sheet of paper", "Axes: one drawing on it", "ax.bar, ax.plot, ax.set_title"]
      code: |
        fig, ax = plt.subplots(figsize=(7, 4))
        ax.barh(cities, sales)
        ax.set_title("Pune brings in half of our sales")
        fig.savefig("sales.png", dpi=200, bbox_inches="tight")
    - show: "Say it in the title"
      say: "Now, the most important line isn't the one that draws. It's the title. Don't write, sales by city. Anybody can see that. Write what they're supposed to notice. Pune brings in half. Then even the person who only glances at it has understood."
    - show: "Rub things out"
      say: "And then, rub things out. The frame. Half of the lines. The legend, if there's only one colour. All the bars in grey, and only the important one in teal. It feels as if you're making it emptier. In fact you're making it louder."
    - show: "Where does zero begin?"
      say: "And one rule that isn't about taste. If it's bars, start at zero. We compare how long they are. If you cut off the bottom, two percent looks like double. That's not a style, that's a fib."
  recap:
    - show: "Make one you like, and keep it"
      say: "So make one chart that you really like, and turn it into a function. From then on, each chart's a single line, and they all look as if they belong together."
---
## Why

A chart from code is made in the same way every time, for forty cities as easily as for one. When the numbers change, you run it again.

```guess
q: "Two bars show 98 and 100. The axis starts at 97. How much larger does the second bar look?"
options:
  - "2% larger"
  - "Three times as large"
  - "The same"
answer: 1
why: "The visible lengths are 1 and 3. We read bars by their length, so the picture says 200% more while the numbers say 2%."
```

## What

```python
import matplotlib.pyplot as plt

def bars(names, values, title, highlight=None, path="chart.png"):
    order = sorted(zip(values, names))
    values, names = zip(*order)
    colours = ["#0f766e" if n == highlight else "#c9ced3" for n in names]

    fig, ax = plt.subplots(figsize=(7, 0.45 * len(names) + 1))
    drawn = ax.barh(names, values, color=colours)
    ax.bar_label(drawn, fmt="{:,.0f}", padding=4)
    ax.set_title(title, loc="left", weight="bold")
    ax.spines[:].set_visible(False)
    ax.xaxis.set_visible(False)
    ax.tick_params(length=0)
    fig.savefig(path, dpi=200, bbox_inches="tight")
    plt.close(fig)
```

## How

| Question | Call |
|---|---|
| How does it change over time? | `ax.plot(days, sales)` |
| Who has more? | `ax.barh(names, values)`, sorted |
| How are the values spread? | `ax.hist(values, bins=30)` |
| Do two things go together? | `ax.scatter(x, y, alpha=0.4)` |

- Several small charts with the **same axis** (`plt.subplots(2, 3, sharey=True)`) beat one with six tangled lines.
- `plt.close(fig)` in a loop, or your script fills up the memory.
- On a server there's no screen: save files, don't call `plt.show()`.

## Gotcha

Matplotlib's older style (`plt.title(...)`, `plt.plot(...)`) works on "the current chart". With several charts, that soon becomes the wrong one. Many answers on the internet use it. Translate them to `ax.set_title(...)` and `ax.plot(...)`.
