---
title: "Tools and agents"
module: 1
minutes: 10
keyidea:
  - "With **tool calling**, the model asks for an action by name with arguments. **Your code** decides whether to run it."
  - "An **agent** is a loop: look, decide, act, look at the result, repeat. Give it limits and a clear way to finish."
  - "Use the **simplest thing that works**: one call, then a fixed workflow, and an agent only when the steps can't be known in advance."
reasoning:
  - kind: tool
    prompt: "Every night, a job should read new invoices, extract five fields, check them against the order and flag mismatches. A colleague proposes an autonomous agent. What do you suggest?"
    choices:
      - text: "Yes, since agents are the modern approach."
        why: "Being modern isn't a requirement. Here it adds cost and unpredictability."
      - text: "A fixed workflow: one model call to extract the fields, ordinary code to compare them, and a list for a person to review."
        correct: true
        why: "The steps are known in advance. Code compares numbers exactly, and each step can be tested on its own."
      - text: "No AI at all, because invoices are too varied."
        why: "Reading varied layouts is precisely where a model helps."
    takeaway: "Use a model where you need judgement, code where you need certainty, and an agent only where you can't write down the steps."
video:
  why:
    - show: "Brilliant, but locked in a room"
      say: "Imagine a very clever assistant, locked in a room with no phone, no computer and no window. You can pass notes under the door. She'll answer anything. But ask her what the weather's like, and all she can do is guess. She needs a window."
  how:
    - show: "Passing notes"
      say: "So we give her a list of things that we can do for her. We can check the weather. We can look up an order. When she needs one, she passes you a note. Please look up order forty four twelve. And you do it. Not her. You. Then you pass the answer back."
      code: |
        { "tool": "get_order",
          "arguments": { "order_id": 4412 } }
    - show: "You're holding the key"
      say: "Did you notice who's in charge? She only asks. Your code decides. So that's where you check. Is this customer allowed to see that order? Is that refund too big? She can be tricked. Your code shouldn't be."
    - show: "Then, let her keep going"
      say: "Now, let her do more than one. She looks up the order. Ah, it's late. She checks the courier. Lost. So she offers a new one. Look, think, do, and look again. That loop is what people mean when they say agent."
      points: ["Look at the situation", "Decide on one step", "Do it", "Look at the result", "Again, until done"]
    - show: "Loops need fences"
      say: "But a loop can go round forever. She might try the same thing thirty times, and you're paying for all thirty. So put up a fence. At most ten steps. At most this much money. And for anything you can't take back, she has to knock and ask a person first."
      points: ["A maximum number of steps", "A budget", "A person approves refunds and deletions", "A log of every step"]
    - show: "You probably don't need one"
      say: "And now the advice that nobody wants to hear. You probably don't need an agent. If you know the steps, just write down the steps. First this, then that, then the other. It's cheaper, it's quicker, and when it breaks, you can see where."
    - show: "Ninety five percent, ten times over"
      say: "Here's why. Suppose each step goes right ninety five times in a hundred. That's good, isn't it? Now do ten in a row. You're at sixty percent. So every step you can take away makes the whole thing better."
      points: ["One step: 95%", "Ten steps: 0.95¹⁰ ≈ 60%", "Fewer steps, better odds"]
  recap:
    - show: "Write good labels"
      say: "If she keeps picking the wrong tool, look at the labels you wrote. Get data. Well, which data? Name them and describe them as you would for a new colleague."
    - show: "Start with reading"
      say: "And start with tools that only look at things. Let it run for a few weeks. Read what it did. And then, slowly, let it touch something."
---
## Why

A model can only produce text. To check an order, search the web or send an email, something has to act for it. Tools make that possible, and they also make mistakes matter more.

```guess
q: "An agent does each step right 95% of the time. How often does a task with 10 steps go right from start to finish?"
options:
  - "95%"
  - "About 80%"
  - "About 60%"
answer: 2
why: "0.95 to the power of 10 is 0.599. Small errors multiply. Fewer steps, or a check after each step, help more than you'd expect."
```

## What

**Tool calling:** you describe functions (name, purpose, parameters as a JSON schema). The model answers either with text or with a request to call one. Your code runs it and returns the result.

```json
{
  "name": "get_order",
  "description": "Look up one order of the current customer by its number. Use when the customer asks about status or delivery.",
  "input_schema": {
    "type": "object",
    "properties": { "order_id": { "type": "integer" } },
    "required": ["order_id"]
  }
}
```

**Agent:** a model that uses tools in a loop and chooses its next step from the last result. **MCP** (Model Context Protocol) is an open standard for connecting tools and data to models.

## How

```python
for step in range(MAX_STEPS):
    reply = model(messages, tools)
    if not reply.tool_calls:
        return reply.text
    messages.append(reply)
    for call in reply.tool_calls:
        if needs_approval(call) and not ask_human(call):
            result = "The user declined this action."
        else:
            result = run(call, user=current_user)     # permission checks live here
        messages.append(tool_result(call.id, result))
raise StepLimit()
```

**Choosing the design**

| Situation | Use |
|---|---|
| One clear transformation | One call |
| Known steps | A fixed workflow, with checks between steps |
| A few kinds of request | A router, then a workflow for each |
| Steps unknown until you see results | An agent |

**Reliability:** at 95% per step, 10 steps succeed about 60% of the time. Improve it by removing steps, checking results after each one, and returning errors that say how to fix the call.

## Gotcha

Return tool errors to the model as useful text: "order_id must be a number, got 'last one'. Ask the customer for it." A bare "Error 400" leads to the same call again and again.
