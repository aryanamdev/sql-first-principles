---
title: "Build it: a tool the model can use"
module: 1
minutes: 14
keyidea:
  - "The **description** is the instruction: what the tool does, when to use it, when not to, and what comes back."
  - "**Never trust the arguments.** Your code checks types, limits and permissions before it does anything."
  - "Return short, useful results. Errors should say how to fix the call."
code:
  - title: "get_order, with good manners"
    prompt: |
      Write `get_order(args, user)`. `args` comes from the model, `user` comes from your login. Always return a dict:

      - `order_id` missing or not an `int`: `{"error": ...}` with a message that contains the word `number`.
      - The order doesn't exist **or** belongs to someone else: `{"error": ...}` containing `not found`. The same message for both, so nobody can find out which orders exist.
      - Otherwise: only `status` and `eta`.
    starter: |
      ORDERS = {
          4412: {"owner": "meera", "status": "shipped", "eta": "Friday", "card": "4111..."},
          981:  {"owner": "ravi",  "status": "packed",  "eta": "Monday", "card": "5500..."},
      }

      def get_order(args, user):
          return ORDERS[args["order_id"]]

      print(get_order({"order_id": 4412}, "meera"))
    solution: |
      ORDERS = {
          4412: {"owner": "meera", "status": "shipped", "eta": "Friday", "card": "4111..."},
          981:  {"owner": "ravi",  "status": "packed",  "eta": "Monday", "card": "5500..."},
      }

      def get_order(args, user):
          order_id = args.get("order_id")
          if type(order_id) is not int:
              return {"error": f"order_id must be a number, got {order_id!r}. Ask the customer for it."}
          order = ORDERS.get(order_id)
          if order is None or order["owner"] != user:
              return {"error": "Order not found for this customer. Check the number with them."}
          return {"status": order["status"], "eta": order["eta"]}

      print(get_order({"order_id": 4412}, "meera"))
    tests: |
      assert get_order({"order_id": 4412}, "meera") == {"status": "shipped", "eta": "Friday"}, "Meera's order should return only status and eta. Card numbers must never leave the tool."
      r = get_order({"order_id": "last one"}, "meera")
      assert "number" in r.get("error", ""), "A text instead of a number should return an error that says it must be a number."
      assert "number" in get_order({}, "meera").get("error", ""), "A missing order_id should return the same kind of error, not crash."
      a, b = get_order({"order_id": 981}, "meera"), get_order({"order_id": 1}, "meera")
      assert "not found" in a.get("error", ""), "Someone else's order should look 'not found'."
      assert a == b, "Use exactly the same message for 'not yours' and 'doesn't exist'."
    hints:
      - "`args.get(\"order_id\")` returns `None` if it's missing. Check with `type(x) is not int`."
      - "Use `ORDERS.get(order_id)`, so that an unknown id doesn't crash."
      - "Build a new dict with just the two fields."
reasoning:
  - kind: better
    prompt: "Your bot often calls `get_data` when it should call `fetch_info`. What is the best fix?"
    choices:
      - text: "Add \"choose the right tool\" to the prompt."
        why: "It doesn't know which one is right. That's the problem."
      - text: "Rename them by what they do (`get_order_status`, `search_help_articles`) and say in each description when to use it and when not."
        correct: true
        why: "The name and description are all the model has to go on."
      - text: "Switch to a larger model."
        why: "Even a brilliant new colleague couldn't choose between \"data\" and \"info\"."
    takeaway: "Write a tool description as if a new colleague will use it tonight, with nobody to ask."
video:
  why:
    - show: "A drawer with no labels"
      say: "You start a new job in a kitchen. There are forty drawers, and not one label. Where's the salt? You open six of them, and by then the onions have burned. The model's in the same kitchen. All it has are your labels."
  how:
    - show: "Write the label for a stranger"
      say: "So write a proper one. Not, gets data. Say, look up one order of this customer by its number. Use it when they ask about delivery. Don't use it for refunds. Now even somebody who started this morning would open the right drawer."
      points: ["What it does", "When to use it", "When not to", "What comes back"]
    - show: "Then check the note"
      say: "Then a call comes in. Give me order forty four twelve. Wait a second. Is that a number? Does it belong to this customer? The model isn't wicked, but it can be confused, or someone may have talked it into something. So your code checks. Always."
    - show: "Say no helpfully"
      say: "And if something's wrong, don't just say error. Say, order id has to be a number, you sent last one, please ask the customer. Then it'll fix it on the next try. A bare error, and it'll simply do the same thing again."
    - show: "Send back a little"
      say: "Send back only what's needed. Not the whole record with ninety fields. The status and the date. Everything you send back takes up room on that desk, and you pay for it."
  recap:
    - show: "Now build it"
      say: "You'll write one with all of the checks. It's plain Python. There's nothing magical about tools. They're just functions with good manners."
---
## Why

The model decides which tool to call from the name and description alone. And your code runs with real permissions, so a careless tool can expose or change things it shouldn't.

```guess
q: "The model calls `get_order(order_id=981)`, and that order belongs to another customer. Whose job is it to stop this?"
options:
  - "The model's: it should know better"
  - "The prompt's: \"only look up the user's own orders\""
  - "Your code's: the function checks the owner before returning anything"
answer: 2
why: "A prompt lowers the chance, code removes the possibility. The user's identity must come from your login session, never from the model's arguments."
```

## What

A tool for the Claude API:

```python
{
  "name": "get_order",
  "description": (
      "Look up one order of the current customer by its number. "
      "Use it for questions about status or delivery date. "
      "Don't use it for refunds. Returns status and delivery date."),
  "input_schema": {
    "type": "object",
    "properties": {"order_id": {"type": "integer", "description": "For example 4412"}},
    "required": ["order_id"],
  },
}
```

Adding `"strict": true` makes calls follow the schema. It guarantees the **shape**, not that the value is sensible or allowed.

## How

1. A few clear tools instead of many overlapping ones.
2. Names that say what they do: `search_orders`, `cancel_order`.
3. Validate, then authorise, then act.
4. Tools that change something should be safe to repeat, and the risky ones need a person's approval.
5. Return only useful fields, and helpful errors.
6. Test with real requests, and read which tool was chosen.

## Gotcha

Two tools with similar descriptions confuse the model as much as they'd confuse a person. If a new colleague would ask "which one do I use?", merge them or explain the difference in both descriptions.
