---
title: "Drawing a graph in code"
module: 4
minutes: 10
keyidea:
  - "A graph is things (**nodes**) and connections (**edges**). Edges can have a direction and a weight."
  - "Usually store it as an **adjacency list**: node → its neighbours."
  - "First decide what a node is and what an edge is. Then many problems turn out to be known ones."
code:
  - title: "from edges to a graph"
    prompt: |
      Write

      - `build(nodes, edges, directed=False)`: a dict node → sorted list of neighbours, without duplicates. Nodes without connections get an empty list.
      - `most_connected(graph)`: the node with the most neighbours. If there's a tie, the one that comes first alphabetically. `None` for an empty graph.
    starter: |
      def build(nodes, edges, directed=False):
          graph = {}
          for a, b in edges:
              graph[a] = [b]           # loses earlier neighbours, and only knows one direction
          return graph

      def most_connected(graph):
          return None

      g = build(["Asha", "Ben", "Chitra", "Dev"], [("Asha", "Ben"), ("Asha", "Chitra"), ("Ben", "Asha")])
      print(g)
      print(most_connected(g))
    solution: |
      def build(nodes, edges, directed=False):
          graph = {n: set() for n in nodes}
          for a, b in edges:
              graph[a].add(b)
              if not directed:
                  graph[b].add(a)
          return {n: sorted(others) for n, others in graph.items()}

      def most_connected(graph):
          return min(graph, key=lambda n: (-len(graph[n]), n), default=None)

      g = build(["Asha", "Ben", "Chitra", "Dev"], [("Asha", "Ben"), ("Asha", "Chitra"), ("Ben", "Asha")])
      print(g)
      print(most_connected(g))
    tests: |
      g = build(["Asha", "Ben", "Chitra", "Dev"], [("Asha", "Ben"), ("Asha", "Chitra"), ("Ben", "Asha")])
      assert g.get("Asha") == ["Ben", "Chitra"], "Asha knows Ben and Chitra, each of them once."
      assert g.get("Chitra") == ["Asha"], "Friendship goes both ways: Chitra knows Asha."
      assert g.get("Dev") == [], "Dev has no connections, but he belongs in the graph with an empty list."
      d = build("abc", [("a", "b"), ("c", "a"), ("a", "c")], directed=True)
      assert d == {"a": ["b", "c"], "b": [], "c": ["a"]}, "In a directed graph, an edge counts only from a to b."
      assert most_connected(g) == "Asha", "Asha has the most neighbours."
      assert most_connected({"z": ["a"], "b": ["a"], "a": []}) == "b", "In a tie, take the first one alphabetically."
      assert most_connected({}) is None, "An empty graph has no node: None."
    hints:
      - "Start with all nodes: `{n: set() for n in nodes}`."
      - "A set prevents duplicates. Sort at the end."
      - "Sort by two things at once: `key=lambda n: (-len(graph[n]), n)`."
reasoning:
  - kind: concept
    prompt: "You have rows such as \"to assemble the engine, you first need the pistons\". What are the nodes and edges?"
    choices:
      - text: "The nodes are the workers."
        why: "They don't appear in the sentence."
      - text: "The nodes are the steps, and a directed edge says \"must be done before\"."
        correct: true
        why: "Now \"in which order?\" is a known problem: topological sort. And \"is there a contradiction?\" means \"is there a circle?\"."
      - text: "It isn't a graph."
        why: "Whenever things depend on each other, it's one."
    takeaway: "Say what the dots are and what the lines are, and half of the work is done."
video:
  why:
    - show: "Six handshakes"
      say: "They say that you know everybody in the world through six handshakes. You know someone, who knows someone. Draw a dot for each person, and a line for each friendship. Then you've got a graph. And your whole life's full of them, once you begin to look."
  how:
    - show: "Dots and lines"
      say: "Cities and roads. Pages and links. Courses, and which one you need before the other. Even a chess board. Each position's a dot, and each move's a line. So if you can do graphs, you can suddenly solve a surprising number of things."
      points: ["Cities, roads", "People, friendships", "Tasks, \"must come before\"", "Positions, moves"]
    - show: "One way or both?"
      say: "Two questions for each line. Is it one way? On Instagram I can follow you without you following me. On Facebook, it's always both. And does it have a price? Kilometres, minutes, rupees."
    - show: "An address book for each dot"
      say: "And how do you store it? Not as a picture. You give each dot a little address book, with only its own neighbours in it. That's a dict of lists. For a million people with two hundred friends each, that's fine. A table with everybody against everybody would have a million times a million boxes, nearly all of them empty."
      points: ["Address books: only real connections", "Table: n × n boxes, mostly empty"]
      code: |
        graph = {"Pune": ["Mumbai", "Nashik"], "Mumbai": ["Pune"], "Nashik": ["Pune"]}
    - show: "The one with no friends"
      say: "And please don't forget those without any friends. If you build it only from the list of connections, then a lonely dot isn't in it at all. And then you wonder why there's one missing."
  recap:
    - show: "Translate first"
      say: "The hardest part of a graph problem isn't the algorithm. It's noticing that it is one. So always ask, what are my dots, and what are my lines?"
---
## Why

Routes, networks, dependencies, recommendations: they're all about connections. Once a problem is written as a graph, you can use methods that have been known for 60 years.

```guess
q: "A graph has 1 million nodes with 10 neighbours on average. How much does an adjacency matrix (n × n) need, compared with a list?"
options:
  - "About the same"
  - "A trillion boxes against about 10 million entries"
  - "Half as much"
answer: 1
why: "The matrix has a box for every possible pair, and 99.999% are empty. It's only worth it for small or very dense graphs."
```

## What

| Form | "Are a and b connected?" | "All of a's neighbours" | Memory |
|---|---|---|---|
| List of edges | `O(edges)` | `O(edges)` | small |
| **Adjacency list** | `O(neighbours)` | direct | nodes + edges |
| Adjacency list with sets | `O(1)` | direct | a bit more |
| Matrix | `O(1)` | `O(n)` | `n²` |

| Property | Example |
|---|---|
| Undirected | Friendship, road in both directions |
| Directed | Following, links, prerequisites |
| Weighted | Distance, price, time |
| Without circles | Order of tasks (DAG), family tree |

**Degree:** how many neighbours a node has.

## How

Often the graph is hidden, and you calculate the neighbours only when you need them:

```python
def neighbours(row, col):                  # on a grid
    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        r, c = row + dr, col + dc
        if 0 <= r < ROWS and 0 <= c < COLS and grid[r][c] != "#":
            yield r, c
```

**In a database:** a table `edges(from_id, to_id)` with an index on both columns. For a few steps, a recursive CTE is enough. Special graph databases pay off when long paths are your daily business.

## Gotcha

In an undirected graph, every edge has to be entered **twice**, once for each side. If you forget one, you can get there, but not back again, and the mistake shows up much later.
