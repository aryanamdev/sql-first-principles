---
title: "Permissions, hooks and subagents"
module: 3
minutes: 13
keyidea:
  - "**Permission rules** decide what may run. **Hooks** are your own scripts that run at fixed moments, every time."
  - "Advice goes in `CLAUDE.md`, **rules without exceptions** go in permissions and hooks."
  - "**Subagents** do a side task in their own context and return only the result."
code:
  - title: "a hook that guards your secrets"
    prompt: |
      Write `check(event)`. It gets a dict like the one that a `PreToolUse` hook receives: `{"tool_name": ..., "tool_input": {...}}`. Return `(2, reason)` to block and `(0, "")` to allow.

      Block:
      - `Read`, `Edit` or `Write` when the **file name** is `.env` or starts with `.env.` (but `.env.example` is allowed).
      - `Bash` when the command contains `.env`, unless every `.env` in it belongs to `.env.example`.
    starter: |
      import os

      def check(event):
          return 0, ""

      print(check({"tool_name": "Read", "tool_input": {"file_path": "/app/.env"}}))
      print(check({"tool_name": "Bash", "tool_input": {"command": "cat .env"}}))
    solution: |
      import os

      REASON = "Secrets live in .env. Use .env.example to see which variables exist."

      def is_secret(path):
          name = os.path.basename(path)
          return name != ".env.example" and (name == ".env" or name.startswith(".env."))

      def check(event):
          tool, data = event["tool_name"], event["tool_input"]
          if tool in ("Read", "Edit", "Write") and is_secret(data.get("file_path", "")):
              return 2, REASON
          if tool == "Bash" and ".env" in data.get("command", "").replace(".env.example", ""):
              return 2, REASON
          return 0, ""

      print(check({"tool_name": "Read", "tool_input": {"file_path": "/app/.env"}}))
      print(check({"tool_name": "Bash", "tool_input": {"command": "cat .env"}}))
    tests: |
      def code(tool, **data): return check({"tool_name": tool, "tool_input": data})[0]
      assert code("Read", file_path="/app/.env") == 2, "Reading .env should be blocked."
      assert code("Edit", file_path="/app/.env.local") == 2, ".env.local contains secrets too."
      assert code("Read", file_path="/app/.env.example") == 0, ".env.example has no secrets and should be allowed."
      assert code("Read", file_path="/app/src/main.py") == 0, "Ordinary files should be allowed."
      assert code("Read", file_path="/app/my.environment.md") == 0, "Look at the start of the file name, not anywhere inside it."
      assert code("Bash", command="cat .env") == 2, "The shell is another way to the same file. Block it."
      assert code("Bash", command="cp .env.example .env") == 2, "This command also touches the real .env."
      assert code("Bash", command="cat .env.example") == 0, "Looking at the example file is fine."
      r = check({"tool_name": "Read", "tool_input": {"file_path": ".env"}})
      assert len(r[1]) > 10, "Give a reason, so the model knows what to do instead."
    hints:
      - "`os.path.basename(path)` gives you the file name."
      - "For the shell: remove every `.env.example` from the command first, then look for `.env`."
      - "A helpful reason says what to do **instead**."
reasoning:
  - kind: better
    prompt: "Your agent asks for approval 60 times a day, and you've started clicking \"yes\" without reading. What's the best change?"
    choices:
      - text: "Allow everything."
        why: "Then the one dangerous command goes through as well."
      - text: "Allow the harmless commands you approve all the time (tests, reading, formatting), block the dangerous ones, and let it ask only about the rest."
        correct: true
        why: "Approvals are useful only if they're rare enough to be read."
      - text: "Ask a colleague to click."
        why: "They'll stop reading, too."
    takeaway: "Put a sign on the kitchen and a lock on the medicine cupboard."
video:
  why:
    - show: "The sign and the lock"
      say: "There's a sign on the door that says, please don't enter. Most people read it, and they don't. And then there's a lock. The sign's cheaper, and friendlier. But for the room with the medicines, you'd want the lock, wouldn't you?"
  how:
    - show: "Which one do you need?"
      say: "So ask, for each rule, is a sign enough? Please use our naming style, that's a sign. Never read the file with the passwords, that's a lock."
      points: ["Sign: CLAUDE.md, advice", "Lock: permission rules", "Lock with your own logic: hooks"]
    - show: "What's a hook?"
      say: "A hook's a small script of yours, that runs at a certain moment. Just before a file's read. Just after one's been changed. The model doesn't get to decide whether it runs. It runs. After each change, tidy up the code. Before each command, check that it isn't on the forbidden list."
      points: ["Before a tool runs: check, block", "After an edit: format, test", "Every time, without asking"]
    - show: "Send someone to the library"
      say: "Next, subagents. You need to know how something works, and it means reading forty files. You don't want all forty on your desk. So send somebody to the library. They read, and come back with half a page. That's all that ends up on your desk."
    - show: "Fresh eyes"
      say: "They're also good as critics. The one who wrote the code likes the code. So ask a new one, who hasn't seen the discussion, please find what's wrong with this. Fresh eyes, without hurt feelings."
  recap:
    - show: "Freedom inside a fence"
      say: "It sounds as though this is all about forbidding things. It's really the other way round. If the fence is solid, you can let it run free inside. And you don't have to approve every little step."
---
## Why

Asking permission for every step is tiring, and tired people click "yes" without reading. No limits at all is risky. Good limits let the agent work alone where it's safe, and stop it where it isn't.

```guess
q: "You want to be certain that the agent never reads `.env`. What's the right place for this rule?"
options:
  - "`CLAUDE.md`: \"Please don't read .env\""
  - "A permission rule or a hook that blocks it"
  - "Remind it at the start of each session"
answer: 1
why: "The first and third are requests that are usually respected. For secrets, \"usually\" isn't enough."
```

## What

| | When | Certain? |
|---|---|---|
| `CLAUDE.md` | Read at the start | No, advice |
| Skill | When it fits | No, advice |
| Permission rule | Before each tool runs | Yes |
| Hook | At fixed events | Yes |
| Sandbox | While commands run | Yes, for files and network |

A hook in `.claude/settings.json` that formats every file after an edit:

```json
{
  "hooks": {
    "PostToolUse": [{
      "matcher": "Edit|Write",
      "hooks": [{ "type": "command",
        "command": "f=$(jq -r '.tool_input.file_path') && npx prettier --write --ignore-unknown \"$f\"" }]
    }]
  }
}
```

A `PreToolUse` hook gets the planned action as JSON on its input. If it exits with code **2**, the action is blocked, and what it wrote to standard error goes back to the model as the reason.

In interactive sessions, Claude Code normally starts in **auto mode**, where a classifier blocks risky actions. `Shift+Tab` switches between modes, for example to approving each step or planning first.

## How

- **Subagents** for research across many files, for independent reviews and for separable work. Each one costs tokens of its own, so don't send five to do the work of one.
- Several tasks at once: separate working copies (git worktrees), so they don't disturb each other.
- Read a hook from the internet before you use it. It runs with your rights.

## Gotcha

A hook that blocks `.env` in the file reader doesn't automatically stop `cat .env` in the shell. Think about every way to the same thing, and combine rules with a sandbox.
