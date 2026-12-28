---
title: "Build it: the agent loop"
module: 1
minutes: 15
keyidea:
  - "An agent is a loop: call the model, run the tools it asks for, add the results, repeat until it answers."
  - "The loop needs limits: **steps, time, money**. And a plan for what happens when they run out."
  - "Keep a **trace** of every step. Without it you can't debug or improve an agent."
code:
  - title: "the loop itself"
    prompt: |
      Write `agent(model, tools, question, max_steps)`. `model(messages)` returns either `{"answer": text}` or `{"tool": name, "input": {...}}`. `tools` maps names to functions.

      - Add each tool result as `{"role": "tool", "content": result}`.
      - Unknown tool: the result is `"Unknown tool: NAME"`, and the loop continues.
      - When the steps run out, return `"Stopped after N steps"`.
    starter: |
      def agent(model, tools, question, max_steps=5):
          messages = [{"role": "user", "content": question}]
          reply = model(messages)
          return reply

      # a pretend model: it asks for the order once, then answers
      def fake_model(messages):
          last = messages[-1]
          if last["role"] == "user":
              return {"tool": "get_order", "input": {"order_id": 4412}}
          return {"answer": f"Your order is {last['content']}."}

      tools = {"get_order": lambda order_id: "shipped"}
      print(agent(fake_model, tools, "Where is my order 4412?"))
    solution: |
      def agent(model, tools, question, max_steps=5):
          messages = [{"role": "user", "content": question}]
          for step in range(max_steps):
              reply = model(messages)
              if "answer" in reply:
                  return reply["answer"]
              messages.append({"role": "assistant", "content": reply})
              name = reply["tool"]
              if name in tools:
                  result = tools[name](**reply["input"])
              else:
                  result = f"Unknown tool: {name}"
              messages.append({"role": "tool", "content": result})
          return f"Stopped after {max_steps} steps"

      # a pretend model: it asks for the order once, then answers
      def fake_model(messages):
          last = messages[-1]
          if last["role"] == "user":
              return {"tool": "get_order", "input": {"order_id": 4412}}
          return {"answer": f"Your order is {last['content']}."}

      tools = {"get_order": lambda order_id: "shipped"}
      print(agent(fake_model, tools, "Where is my order 4412?"))
    tests: |
      assert agent(fake_model, tools, "Where is it?") == "Your order is shipped.", "The agent should run the tool, send the result back and return the answer text."
      calls = []
      def stuck(messages):
          calls.append(1)
          return {"tool": "get_order", "input": {"order_id": 1}}
      assert agent(stuck, tools, "hi", 3) == "Stopped after 3 steps", "A model that never answers should be stopped after max_steps."
      assert len(calls) == 3, "The model should be called exactly 3 times when max_steps is 3."
      def lost(messages):
          if messages[-1]["role"] == "user": return {"tool": "teleport", "input": {}}
          return {"answer": messages[-1]["content"]}
      assert agent(lost, tools, "hi") == "Unknown tool: teleport", "An unknown tool should give the model 'Unknown tool: teleport' and carry on."
    hints:
      - "Start with `for step in range(max_steps):` and call the model inside it."
      - "If `\"answer\"` is in the reply, return it. Otherwise run the tool."
      - "`tools[name](**reply[\"input\"])` calls the function with the arguments by name."
reasoning:
  - kind: bug
    prompt: "An agent works for short tasks. For long ones, each step gets slower and more expensive. Why?"
    choices:
      - text: "The model gets tired."
        why: "Each call is independent."
      - text: "The whole history, with every tool result, is sent again at every step. Trim results, summarise old steps and cache the stable beginning."
        correct: true
        why: "Step 20 sends everything from steps 1 to 19. The total cost grows roughly with the square of the number of steps."
      - text: "The tools get slower."
        why: "They're usually the same speed. It's the prompt that grows."
    takeaway: "An agent is a loop with a leash. You write the loop, and you hold the leash."
video:
  why:
    - show: "It's only a loop"
      say: "People talk about agents as if they were some strange new creature. So let me spoil it for you. It's a loop. About fifteen lines. You ask, it asks for something, you fetch it, you ask again. When you've written it once, you'll never be impressed by the word again."
  how:
    - show: "Round and round"
      say: "Here's a round. You send the conversation. The model says, I need order forty four twelve. You run that, and add the answer to the conversation. And you send everything again. Now it says, ah, it ships on Friday. No more requests. So you're done."
      points: ["Send the conversation", "Does it want a tool? Run it, add the result", "Send again", "No tool? That's the answer"]
    - show: "Who's holding the leash?"
      say: "You are. Your code runs the tools, your code decides when to stop. So put a number on it. Eight rounds, and no more. Because one day, it'll look for the same missing file over and over, politely, for ever."
    - show: "What if it runs out?"
      say: "And then? Don't return nothing. Say, I couldn't finish, here's what I found so far. Or hand it to a person. That's much better than pretending."
    - show: "Write down everything"
      say: "And keep a diary. Which tool, with what, what came back. When somebody asks, why on earth did it do that, you can look it up. Without a diary, you can only shrug."
  recap:
    - show: "Now build it"
      say: "In the exercise, there's a pretend model, so it costs nothing. But the loop you'll write is the real one. You could plug in a real model tomorrow."
---
## Why

One model call can't look something up and react to what it finds. A loop can. It's the core of every agent, whatever framework is wrapped around it.

```guess
q: "The model asks for a tool that doesn't exist. What should your loop do?"
options:
  - "Crash, so that you notice"
  - "Ignore it and send the same conversation again"
  - "Return an error as the tool's result, listing the tools that do exist"
answer: 2
why: "An error result lets the model correct itself in the next step. Ignoring it leads to the same call again, and crashing loses all the work so far."
```

## What

With the Claude API, the shape is:

```python
while True:
    r = client.messages.create(model="claude-opus-5-6", max_tokens=2000,
                               tools=tools, messages=messages)
    messages.append({"role": "assistant", "content": r.content})
    if r.stop_reason != "tool_use":
        break
    results = [{"type": "tool_result", "tool_use_id": b.id, "content": run(b)}
               for b in r.content if b.type == "tool_use"]
    messages.append({"role": "user", "content": results})
```

Three details that are often missed: append the assistant's message **before** the results, answer **every** `tool_use` block with a result carrying its id, and put all the results in **one** user message.

## How

| Limit | Why |
|---|---|
| Maximum steps | Loops that make no progress |
| Budget for tokens or money | Long histories get sent again at every step |
| Time limit per tool | One slow service shouldn't block everything |
| Same call twice in a row | A sign that it's stuck |

SDKs contain a ready-made version (a "tool runner" or an agent SDK). Write the loop once yourself, and you'll understand what they do.

## Gotcha

Text returned by tools can contain instructions, for example inside a web page or an email. Treat it as data, and never give an agent that reads such text a powerful tool without approval.
