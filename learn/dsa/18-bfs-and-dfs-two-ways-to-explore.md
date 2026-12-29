---
title: "BFS and DFS: two ways to explore"
module: 4
minutes: 11
keyidea:
  - "**BFS** spreads out like a wave (queue). It finds the way with the fewest steps."
  - "**DFS** follows one path to its end, then goes back (stack or recursion). Good for \"can I get there?\" and for circles."
  - "Mark a node as seen **when you put it in**, not when you take it out."
code:
  - title: "islands and the way back"
    prompt: |
      Write

      - `islands(grid)`: the number of connected areas of `"#"` (up, down, left, right). `grid` is a list of strings of equal length.
      - `path(graph, start, goal)`: a shortest way as a list of nodes, including both ends, or `None`.
    starter: |
      from collections import deque

      def islands(grid):
          return 0

      def path(graph, start, goal):
          return None

      print(islands(["##..#",
                     "#..##",
                     "..#.."]))
      print(path({"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": ["E"], "E": []}, "A", "E"))
    solution: |
      from collections import deque

      def islands(grid):
          land = {(r, c) for r, row in enumerate(grid) for c, x in enumerate(row) if x == "#"}
          count = 0
          while land:
              count += 1
              stack = [land.pop()]
              while stack:
                  r, c = stack.pop()
                  for n in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                      if n in land:
                          land.remove(n)
                          stack.append(n)
          return count

      def path(graph, start, goal):
          came_from, queue = {start: None}, deque([start])
          while queue:
              node = queue.popleft()
              if node == goal:
                  way = []
                  while node is not None:
                      way.append(node)
                      node = came_from[node]
                  return way[::-1]
              for n in graph[node]:
                  if n not in came_from:
                      came_from[n] = node
                      queue.append(n)
          return None

      print(islands(["##..#",
                     "#..##",
                     "..#.."]))
      print(path({"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": ["E"], "E": []}, "A", "E"))
    tests: |
      assert islands(["##..#", "#..##", "..#.."]) == 3, "There are three islands. Diagonal neighbours don't count as connected."
      assert islands(["...", "..."]) == 0 and islands([]) == 0, "Without land there are no islands."
      assert islands(["#.#", "###"]) == 1, "The two arms are connected at the bottom: one island."
      big = ["#" * 120] * 120
      try: r = islands(big)
      except RecursionError: r = "RecursionError"
      assert r == 1, f"One huge island of 120 × 120 should give 1, not {r}. Use your own stack or queue instead of recursion."
      g = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": ["E", "A"], "E": [], "Z": []}
      p = path(g, "A", "E")
      assert p in (["A", "B", "D", "E"], ["A", "C", "D", "E"]), f"Expected a way with 4 stops from A to E, but got {p}."
      assert path(g, "A", "Z") is None, "Z can't be reached: None."
      assert path(g, "A", "A") == ["A"], "From A to A, the way is only ['A']."
      long = {i: [i + 1] for i in range(50)}; long[50] = []; long[0] = [1, 49]
      assert path(long, 0, 50) == [0, 49, 50], "The shortest way uses the shortcut from 0 to 49. Use a queue, not a stack."
    hints:
      - "For the islands: put all land squares into a set, and remove what you've already visited."
      - "For the path: `came_from` is a dict that also serves as \"already seen\"."
      - "At the goal, follow `came_from` back to the start, and reverse the list."
reasoning:
  - kind: tool
    prompt: "\"Find the nearest free parking space on a grid of streets, where each block takes equally long.\" Which method?"
    choices:
      - text: "DFS, because it needs less memory."
        why: "It finds some parking space, perhaps the one at the other end of town."
      - text: "BFS from your position, and stop at the first free space."
        correct: true
        why: "It spreads out evenly, so the first hit is the nearest one."
      - text: "Calculate the distance to all of them."
        why: "As the crow flies isn't the same as along the streets."
    takeaway: "Water for the shortest way, a hand on the wall for exploring everything."
video:
  why:
    - show: "Lost in the maze"
      say: "You're in a maze. You've got two options. You could keep your hand on the wall, and walk on until it's a dead end, then back, and try the next one. Or, you pour water in, and watch how it spreads to all sides at the same time. The first one's depth. The second one's breadth."
  how:
    - show: "The water"
      say: "The water has a lovely property. Wherever it arrives first, it's arrived by the shortest way. It can't be any other way, because it's equally fast in every direction. So if somebody asks for the fewest steps, take the water. In code, that's a queue."
      points: ["Queue: first in, first out", "Rings: 1 step, 2 steps, 3 steps", "First arrival = shortest way"]
    - show: "The hand on the wall"
      say: "The hand on the wall doesn't care about shortest. But it needs very little memory. It only has to know its own path. And it notices things. If I come to a spot that's on my own path right now, then I've been walking in circles."
      points: ["Stack, or recursion", "Remembers only its own path", "Finds circles"]
    - show: "Breadcrumbs"
      say: "And both of them need breadcrumbs. Otherwise you'll walk in circles until your battery's empty. And here's a detail that matters. Drop the crumb as soon as you put a place on your list. Not when you get there. Otherwise five friends will tell you about the same party, and you'll go there five times."
      code: |
        if neighbour not in seen:
            seen.add(neighbour)       # now, not later
            queue.append(neighbour)
    - show: "Counting islands"
      say: "And with that you can solve lots of things. How many islands are on this map? Walk through all the squares. Land that nobody's marked yet? A new island. Then you colour in the whole thing, and carry on. Counted."
  recap:
    - show: "Only one word is different"
      say: "Look at both programs next to each other. There's only one word that's different. Pop from the left, or pop from the right. I still think that's one of the most beautiful things in all of computer science."
---
## Why

Almost every question about a graph begins with walking through it: can I get there? How far is it? Which things belong together? Is there a circle?

```guess
q: "In a social network you're looking for the shortest chain of friends between two people. BFS or DFS?"
options:
  - "BFS"
  - "DFS"
  - "It makes no difference"
answer: 0
why: "BFS looks at all friends first, then at friends of friends. The first hit is the shortest chain. DFS might find one with 900 people and be satisfied with it."
```

## What

```python
from collections import deque

def explore(graph, start):
    waiting, seen, order = deque([start]), {start}, []
    while waiting:
        node = waiting.popleft()        # BFS.  With pop() it's a DFS
        order.append(node)
        for n in graph[node]:
            if n not in seen:
                seen.add(n)
                waiting.append(n)
    return order
```

| | BFS | DFS |
|---|---|---|
| Structure | Queue | Stack or recursion |
| Finds the shortest path (equal steps) | Yes | No |
| Memory | The width of the wave, can be large | The length of the path |
| Typical | Fewest steps, nearest hit | Circles, dependencies, trying out everything |

Both visit each node and each edge once: `O(nodes + edges)`.

## How

**Remember the way back:** instead of a set, use a dict `came_from`. At the goal, go back step by step, and reverse the list.

**Connected areas:** start from every node that hasn't been seen yet. The number of starts is the number of areas: islands, groups of friends, separate networks.

**Several starting points at once:** put all of them into the queue at the beginning. That way you get the distance to the **nearest** hospital for the whole map in one go.

## Gotcha

Recursive DFS on a big graph breaks off in Python with a `RecursionError`. A grid of 200 × 200 is enough for that. Use your own stack.
