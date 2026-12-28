---
title: "Graphs: things and their connections"
module: 4
minutes: 12
keyidea:
  - "A **graph** is nodes and edges. Store it as an **adjacency list**: for each node, its neighbours."
  - "**BFS** explores in rings and finds the fewest steps. **DFS** goes deep first, and suits cycles and dependencies."
  - "**Dijkstra** finds the cheapest path when edges have costs. **Topological sort** orders tasks that depend on each other."
code:
  - title: "fewest steps"
    prompt: |
      Write `fewest_steps(graph, start, goal)` with BFS. `graph` is a dict: node → list of neighbours. Return the number of steps, or `None` if there's no way.
    starter: |
      from collections import deque

      metro = {"A": ["B", "C"], "B": ["D"], "C": ["D", "E"], "D": ["F"], "E": ["F"], "F": [], "Z": []}

      def fewest_steps(graph, start, goal):
          return None

      print(fewest_steps(metro, "A", "F"))
    solution: |
      from collections import deque

      metro = {"A": ["B", "C"], "B": ["D"], "C": ["D", "E"], "D": ["F"], "E": ["F"], "F": [], "Z": []}

      def fewest_steps(graph, start, goal):
          queue, seen = deque([(start, 0)]), {start}
          while queue:
              node, steps = queue.popleft()
              if node == goal:
                  return steps
              for nxt in graph[node]:
                  if nxt not in seen:
                      seen.add(nxt)
                      queue.append((nxt, steps + 1))
          return None

      print(fewest_steps(metro, "A", "F"))
    tests: |
      assert fewest_steps(metro, "A", "F") == 3, "A to F takes 3 steps, for example A, B, D, F."
      assert fewest_steps(metro, "A", "A") == 0, "You're already there: 0 steps."
      assert fewest_steps(metro, "A", "Z") is None, "Z can't be reached, so return None."
      assert fewest_steps({"a": ["b"], "b": ["a", "c"], "c": []}, "a", "c") == 2, "With a circle in the graph, remember where you've been, or you'll never finish."
    hints:
      - "A queue of `(node, steps)`, starting with `(start, 0)`."
      - "Mark a node as seen when you **add** it to the queue."
reasoning:
  - kind: tool
    prompt: "A build system must compile 300 modules. Some modules need others to be compiled first. What finds a valid order, and what else does it tell you?"
    choices:
      - text: "BFS from any module gives the order."
        why: "BFS from one module orders by distance and ignores whether every requirement is met."
      - text: "Topological sort. If it can't place every module, there is a circular dependency."
        correct: true
        why: "It repeatedly takes a module whose requirements are done. Modules left over at the end need each other."
      - text: "Dijkstra, with compile time as the cost."
        why: "That finds a cheapest path between two nodes, not an order for all of them."
    takeaway: "Name the nodes and the edges first. The algorithm usually follows from the question."
video:
  why:
    - show: "A friend of a friend"
      say: "You want to meet someone, and you wonder, do I know anybody who knows them? You ask your friends. No luck. So they ask their friends. In a few rounds, you've reached half of the city. You've just searched a graph."
    - show: "It's everywhere once you see it"
      say: "A graph is just things, with lines between them. People and friendships. Cities and roads. Web pages and links. Subjects you have to pass before other subjects. Once you can see the lines, you can use the same three or four tricks on all of them."
  how:
    - show: "Write down who's next to whom"
      say: "To store one, you make a list for each thing. Who is it connected to? That's it. Nothing clever."
      code: |
        roads = {
          "Pune":   ["Mumbai", "Nashik"],
          "Mumbai": ["Pune", "Surat"],
          "Nashik": ["Pune", "Surat"],
        }
    - show: "Ripples in a pond"
      say: "Now, how do you explore it? One way is like dropping a stone into a pond. First everything one step away. Then everything two steps away. It's called breadth first. And because it goes out in rings, the first time you reach a place, you've used the fewest steps."
      points: ["Uses a queue", "Goes out in rings", "First arrival = fewest steps"]
    - show: "Walking a maze"
      say: "The other way is how you'd walk through a maze. Pick a path, and keep going until you hit a wall. Then back up to the last corner, and try the other way. That's depth first. It's great for asking, is there a loop in here?"
      points: ["Uses a stack, or recursion", "Goes deep, then backs up", "Good for finding loops"]
    - show: "Leave breadcrumbs"
      say: "And in both of them, leave breadcrumbs. Mark where you've been. Forget that, and you'll walk happily in circles until your battery dies. It's the number one bug."
    - show: "When roads aren't equal"
      say: "But fewest steps isn't the same as quickest. Two long roads can be slower than five short ones. So when lines have a cost, we always go to the closest place we haven't visited yet, counting from the start. That's Dijkstra's method, and it uses the heap you just learned."
    - show: "Socks before shoes"
      say: "And last, getting dressed. Socks before shoes. Shirt before tie. To find an order that works, start with anything that isn't waiting for something else. Do it, cross it off, and see what's free now. If you get stuck, someone's written a circle. Your shoes are waiting for your socks, and your socks are waiting for your shoes."
      points: ["Start with what waits for nothing", "Do it, cross it off", "See what is free now", "Stuck means a cycle"]
  recap:
    - show: "Ask what the dots are"
      say: "So when a problem feels tangled, ask two things. What are the dots? What are the lines? Often you'll find that it's one of these four, wearing a costume."
    - show: "Try your own map"
      say: "Draw the metro map of your city, or your group of friends, and do the ripples by hand. Five minutes, and you'll have it for life."
---
## Why

Routes, social networks, build systems, course prerequisites and fraud rings look different, but all ask about connections. A few graph algorithms answer most of them.

```guess
q: "BFS starts at your friends, then goes to friends of friends. What's certain when it reaches somebody for the first time?"
options:
  - "It has found the way with the fewest steps"
  - "It has found the cheapest way in kilometres"
  - "It has seen everybody"
answer: 0
why: "BFS goes outwards in rings, so nobody can be reached with fewer steps. If the steps have different costs, you need Dijkstra."
```

## What

- **Node (vertex):** a thing. **Edge:** a connection. Edges may have a **direction** (follows) and a **weight** (kilometres).
- **Adjacency list:** node → neighbours. Memory `O(V + E)`. Best for most graphs, because most have few edges per node.
- **Adjacency matrix:** a V × V grid. Instant "is there an edge?", but `O(V²)` memory.

| Question | Algorithm | Cost |
|---|---|---|
| Fewest steps | BFS | `O(V + E)` |
| Can I reach it? Is there a cycle? | DFS or BFS | `O(V + E)` |
| Cheapest path, no negative costs | Dijkstra | `O((V + E) log V)` |
| Order with dependencies | Topological sort | `O(V + E)` |

## How

**BFS**

```python
from collections import deque

def fewest_steps(graph, start, goal):
    queue, seen = deque([(start, 0)]), {start}
    while queue:
        node, steps = queue.popleft()
        if node == goal: return steps
        for nxt in graph[node]:
            if nxt not in seen:
                seen.add(nxt)          # mark when adding, not when visiting
                queue.append((nxt, steps + 1))
    return None
```

**Dijkstra** is the same shape with a heap instead of a queue, always taking the node with the smallest total cost so far. It is correct because, with no negative costs, no later path can make that node cheaper.

**Topological sort (Kahn's algorithm):**

1. Count the incoming edges of each node.
2. Put all nodes with zero in a queue.
3. Take one, output it, and subtract one from each node it points to. Add any that reach zero.
4. If nodes are left over at the end, there is a cycle.

## Gotcha

Dijkstra gives wrong answers with negative costs, because "closest so far" is no longer final. Use Bellman-Ford there. And BFS gives fewest **steps**, not least **distance**, unless every edge costs the same.
