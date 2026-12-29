---
title: "Shortest paths with Dijkstra"
module: 4
minutes: 11
keyidea:
  - "When edges have different costs, always continue with the place that's **cheapest to reach so far**."
  - "A **heap** delivers this place. Once it's taken out, its distance is final."
  - "That only works without **negative** costs."
code:
  - title: "cheapest with at most k changes"
    prompt: |
      Write

      - `cheapest(graph, start, goal)`: the lowest cost, or `None`. `graph` is a dict: node → list of `(neighbour, price)`.
      - `cheapest_with_limit(graph, start, goal, max_rides)`: the same with at most `max_rides` edges.
    starter: |
      import heapq

      city = {
          "home":    [("station", 200), ("market", 20)],
          "market":  [("station", 30), ("park", 5)],
          "park":    [("station", 10)],
          "station": [],
      }

      def cheapest(graph, start, goal):
          return None

      def cheapest_with_limit(graph, start, goal, max_rides):
          return None

      print("cheapest:", cheapest(city, "home", "station"))
      for k in (1, 2, 3): print("at most", k, "rides:", cheapest_with_limit(city, "home", "station", k))
    solution: |
      import heapq

      city = {
          "home":    [("station", 200), ("market", 20)],
          "market":  [("station", 30), ("park", 5)],
          "park":    [("station", 10)],
          "station": [],
      }

      def cheapest(graph, start, goal):
          done, heap = set(), [(0, start)]
          while heap:
              cost, node = heapq.heappop(heap)
              if node == goal:
                  return cost
              if node in done:
                  continue
              done.add(node)
              for nxt, price in graph[node]:
                  if nxt not in done:
                      heapq.heappush(heap, (cost + price, nxt))
          return None

      def cheapest_with_limit(graph, start, goal, max_rides):
          done, heap = set(), [(0, start, 0)]
          while heap:
              cost, node, rides = heapq.heappop(heap)
              if node == goal:
                  return cost
              if (node, rides) in done or rides == max_rides:
                  continue
              done.add((node, rides))
              for nxt, price in graph[node]:
                  heapq.heappush(heap, (cost + price, nxt, rides + 1))
          return None

      print("cheapest:", cheapest(city, "home", "station"))
      for k in (1, 2, 3): print("at most", k, "rides:", cheapest_with_limit(city, "home", "station", k))
    tests: |
      assert cheapest(city, "home", "station") == 35, "Via the market and the park it costs 20 + 5 + 10 = 35."
      assert cheapest(city, "station", "home") is None, "There's no way back from the station: None."
      assert cheapest(city, "home", "home") == 0, "If you're already there, it costs 0."
      circle = {"a": [("b", 1)], "b": [("a", 1), ("c", 5)], "c": []}
      assert cheapest(circle, "a", "c") == 6, "With a circle, remember which nodes are done."
      assert [cheapest_with_limit(city, "home", "station", k) for k in (1, 2, 3)] == [200, 50, 35], "With at most 1, 2 and 3 rides: 200, 50 and 35."
      assert cheapest_with_limit(city, "home", "station", 0) is None, "Without any rides you don't get there."
      trap = {"a": [("b", 1), ("c", 10)], "b": [("c", 1)], "c": [("d", 1)], "d": []}
      assert cheapest_with_limit(trap, "a", "d", 2) == 11, "At c, the cheap way (2) has used up its rides. The expensive one (10) still has one left. So the number of rides belongs to the state: (node, rides)."
      grid = {(r, c): [((r + a, c + b), 1 + (r * 7 + c * 3) % 5) for a, b in ((0, 1), (1, 0)) if r + a < 60 and c + b < 60] for r in range(60) for c in range(60)}
      import time; t = time.perf_counter(); cheapest(grid, (0, 0), (59, 59))
      assert time.perf_counter() - t < 2, "Correct, but too slow for 3,600 places. Skip nodes that are already done."
    hints:
      - "Put `(cost, node)` into the heap. The smallest cost comes out first."
      - "If the node has been done already, `continue`."
      - "For the limit, put `(cost, node, rides)` into the heap, and remember the pair `(node, rides)` as done."
reasoning:
  - kind: bug
    prompt: "A route planner marks places as \"done\" when they're first discovered. Sometimes it suggests routes that are too expensive. Why?"
    choices:
      - text: "The heap is broken."
        why: "It does what it's supposed to."
      - text: "The first way found isn't necessarily the cheapest. A place is final only when it comes out of the heap."
        correct: true
        why: "In BFS, both are the same, because every step costs the same. Here they aren't."
      - text: "Prices have to be whole numbers."
        why: "Decimals work just as well."
    takeaway: "Always go on from the cheapest place, and tick it off when it comes out."
video:
  why:
    - show: "The bus that costs less"
      say: "From home to the station. Directly by taxi, two hundred rupees. Or by bus to the market for twenty, and from there for another thirty. More stops, but much cheaper. If you only count the stops, like last time, you take the taxi. So we have to learn to count the money."
  how:
    - show: "Spilled water, but thicker"
      say: "Imagine water again. Only this time, some roads are thick mud, and others are smooth. It still spreads, but not evenly. And still, wherever it arrives first, it's arrived by the cheapest way."
    - show: "Who's the nearest?"
      say: "So we keep a list. Places that I know of, and what it costs to get there. Then I always take the cheapest from the list. And here comes the clever thought. Nothing can beat that one any more. Every other way would have to go through a place that's already more expensive. So it's final. Tick."
      points: ["Market: 20 → final", "Station by bus: 20 + 30 = 50", "Station by taxi: 200 → too late"]
    - show: "A better offer"
      say: "Then I look around from there. Could I get to the neighbours more cheaply this way? If so, I write down the better price. Then again, the cheapest. And again. And you already know who gives me the cheapest one quickly. The heap."
    - show: "No gifts, please"
      say: "And it breaks if a road gives you money. Then a place that's further away could suddenly become cheaper, and my tick was wrong. For things like that there's another method. It's slower, but it can deal with gifts."
  recap:
    - show: "You use this every day"
      say: "When your phone says, in four hundred metres, turn left, then it's this idea, with a few shortcuts on top. A Dutchman came up with it in a café, in about twenty minutes, without pen and paper."
---
## Why

In real networks, not every step costs the same: kilometres, minutes, prices, delays. "Fewest steps" and "cheapest way" are then two different questions.

```guess
q: "Dijkstra takes place X out of the heap for the first time, with cost 50. Can a cheaper way to X still turn up later?"
options:
  - "Yes, if you're unlucky"
  - "No, as long as no edge has negative costs"
  - "Only in large graphs"
answer: 1
why: "All the others in the heap already cost at least 50. From there, it can only get more expensive. That's the heart of the proof."
```

## What

```python
import heapq

def dijkstra(graph, start):
    best, heap = {}, [(0, start)]
    while heap:
        cost, node = heapq.heappop(heap)
        if node in best:
            continue                       # an older, more expensive entry
        best[node] = cost
        for nxt, price in graph[node]:
            if nxt not in best:
                heapq.heappush(heap, (cost + price, nxt))
    return best
```

| Method | For | Cost |
|---|---|---|
| BFS | All steps equal | `O(V + E)` |
| **Dijkstra** | Costs ≥ 0 | `O(E log V)` |
| Bellman-Ford | Negative costs too, finds negative circles | `O(V × E)` |
| Floyd-Warshall | All pairs, small graphs | `O(V³)` |
| A* | One goal with an estimate of the distance left | Usually much faster than Dijkstra |

`V` stands for nodes, `E` for edges.

## How

- **Only one goal?** Stop as soon as it's taken **out** of the heap, not as soon as it first appears.
- **The route itself:** remember for each node where you came from.
- **Extra rules** ("at most 2 changes", "one discount voucher"): make them part of the node. Then a state is `(city, changes so far)`.
- **A*** adds an optimistic estimate, for example the distance as the crow flies. It must never be too large, or the result may be wrong.

## Gotcha

If you mark nodes as done when you **put them into** the heap, as with BFS, you'll get wrong results. The first way that you find isn't always the cheapest here. Mark them when you take them out.
