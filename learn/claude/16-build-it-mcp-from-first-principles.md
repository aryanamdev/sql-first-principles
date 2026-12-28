---
title: "Build it: MCP from first principles"
module: 5
minutes: 14
keyidea:
  - "**MCP** (Model Context Protocol) is an open standard: write a server once, and many AI apps can use it."
  - "A server offers **tools** (actions), **resources** (data) and **prompts** (templates), and is asked with JSON-RPC messages."
  - "The newest version is **stateless**: every request carries all the information needed to answer it."
code:
  - title: "a tiny MCP server"
    prompt: |
      Write `handle(request)` for a server with the tools in `TOOLS`. Always return a dict with `jsonrpc: "2.0"` and the same `id` as the request.

      - `tools/list` → `result`: `{"tools": [{"name", "description"}, ...]}`
      - `tools/call` → `result`: `{"content": [{"type": "text", "text": ...}]}`
      - If the function raises an error: the same shape, with the error's text and `"isError": True`
      - Unknown tool: `error` with code `-32602`. Unknown method: `error` with code `-32601`. Both need a `message`.
    starter: |
      def get_order(order_id):
          if order_id != 4412: raise ValueError("Order not found")
          return "shipped, arrives Friday"

      TOOLS = {"get_order": {"description": "Look up an order by its number", "run": get_order}}

      def handle(request):
          return {"jsonrpc": "2.0", "id": request["id"], "result": {}}

      print(handle({"jsonrpc": "2.0", "id": 1, "method": "tools/list"}))
      print(handle({"jsonrpc": "2.0", "id": 2, "method": "tools/call",
                    "params": {"name": "get_order", "arguments": {"order_id": 4412}}}))
    solution: |
      def get_order(order_id):
          if order_id != 4412: raise ValueError("Order not found")
          return "shipped, arrives Friday"

      TOOLS = {"get_order": {"description": "Look up an order by its number", "run": get_order}}

      def handle(request):
          reply = {"jsonrpc": "2.0", "id": request["id"]}
          method = request["method"]
          if method == "tools/list":
              return {**reply, "result": {"tools": [{"name": n, "description": t["description"]} for n, t in TOOLS.items()]}}
          if method == "tools/call":
              params = request["params"]
              tool = TOOLS.get(params["name"])
              if tool is None:
                  return {**reply, "error": {"code": -32602, "message": f"Unknown tool: {params['name']}"}}
              try:
                  text = str(tool["run"](**params.get("arguments", {})))
                  return {**reply, "result": {"content": [{"type": "text", "text": text}]}}
              except Exception as e:
                  return {**reply, "result": {"content": [{"type": "text", "text": str(e)}], "isError": True}}
          return {**reply, "error": {"code": -32601, "message": f"Unknown method: {method}"}}

      print(handle({"jsonrpc": "2.0", "id": 1, "method": "tools/list"}))
      print(handle({"jsonrpc": "2.0", "id": 2, "method": "tools/call",
                    "params": {"name": "get_order", "arguments": {"order_id": 4412}}}))
    tests: |
      def call(name, **a): return handle({"jsonrpc": "2.0", "id": 7, "method": "tools/call", "params": {"name": name, "arguments": a}})
      r = handle({"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
      assert r["id"] == 1 and r["jsonrpc"] == "2.0", "Return the same id and jsonrpc 2.0."
      assert r["result"]["tools"] == [{"name": "get_order", "description": "Look up an order by its number"}], "tools/list should return name and description of each tool."
      r = call("get_order", order_id=4412)
      assert r.get("result", {}).get("content") == [{"type": "text", "text": "shipped, arrives Friday"}], "tools/call should run the function and return its text."
      r = call("get_order", order_id=1)
      assert r.get("result", {}).get("isError") is True, "If the tool fails, return a result with isError True, so that the model can read it."
      assert r["result"]["content"][0]["text"] == "Order not found", "Put the error's text in the content."
      assert call("fly").get("error", {}).get("code") == -32602, "An unknown tool should give error -32602."
      r = handle({"jsonrpc": "2.0", "id": 9, "method": "dance"})
      assert r.get("error", {}).get("code") == -32601 and r["error"].get("message"), "An unknown method should give error -32601 with a message."
    hints:
      - "Start with `reply = {\"jsonrpc\": \"2.0\", \"id\": request[\"id\"]}` and add `result` or `error` with `{**reply, \"result\": ...}`."
      - "`tool[\"run\"](**arguments)` calls the function with the arguments by name."
      - "Put `try` / `except Exception as e` only around running the tool."
reasoning:
  - kind: concept
    prompt: "A tool can't find an order. Why return this as a normal result with `isError`, and not as a protocol error?"
    choices:
      - text: "There's no difference."
        why: "The app may treat a protocol error as a broken connection and hide it from the model."
      - text: "The model should see it and react, for example by asking for the right number. Protocol errors are for messages that make no sense to the server."
        correct: true
        why: "\"Order not found\" is useful information for the conversation. \"Unknown method\" is a problem for the developer."
      - text: "Protocol errors are slower."
        why: "Speed isn't the reason."
    takeaway: "MCP is a common plug: ask what's there, call it, read the answer."
video:
  why:
    - show: "A drawer full of chargers"
      say: "Do you still have that drawer? One charger for the old phone, one for the camera, one for something that you don't even own any more. And then came one plug that fits nearly everything. Nobody misses the drawer."
    - show: "Tools had the same problem"
      say: "With AI tools, it was the same. Ten apps, ten services. That's a hundred little adapters, and each one a bit different. With a common plug, it's ten and ten. That plug's called MCP."
      points: ["10 apps × 10 services = 100 adapters", "With a standard: 10 + 10 = 20"]
  how:
    - show: "Who's who?"
      say: "There are two sides. The app that you're talking to, that's the host. And the server, that's a little program that can do something. Read your calendar. Look up an order. The host has a small helper for each server, and that's the client."
      points: ["Host: the AI app", "Client: one connection each", "Server: offers tools and data"]
    - show: "What do you have?"
      say: "And the conversation between them's very simple. The client asks, what have you got? Tools, list. The server says, I've got get order, it needs a number. Later, the client says, tools, call, get order, forty four twelve. And back comes the answer."
    - show: "Not only tools"
      say: "It can offer more than tools. Resources, that's things to read, like a file. And prompts, that's ready made templates. But if you understand tools, you've understood the heart of it."
    - show: "No small talk"
      say: "And in the newest version, there's no long hello any more. Every request says everything that's needed. Which language I speak, what I can do. That's handy, because then any copy of the server can answer. You remember stateless servers? The same idea."
  recap:
    - show: "Now build it"
      say: "You'll write a server like that in the exercise. Twenty lines. In real life you'd use a ready made kit. But then you'll know what's going on inside."
---
## Why

Without a standard, every AI app needs its own adapter for every service. With 10 apps and 10 services that's 100 adapters. With a common protocol, each side implements it once: 20.

```guess
q: "You've written an MCP server for your company's order system. Who can use it?"
options:
  - "Only the app you built it for"
  - "Any app that supports MCP and that you give access to"
  - "Only Claude"
answer: 1
why: "That's the point of an open standard. Claude, ChatGPT, VS Code, Cursor and many other apps support MCP."
```

## What

| Role | Is |
|---|---|
| **Host** | The AI app: Claude, an IDE |
| **Client** | The part of the host that talks to one server |
| **Server** | A program that offers tools, resources and prompts |

| Offer | Methods | Example |
|---|---|---|
| Tools | `tools/list`, `tools/call` | `get_order` |
| Resources | `resources/list`, `resources/read` | The database schema |
| Prompts | `prompts/list`, `prompts/get` | A template for a review |

**Transport:** `stdio` for a program on your own computer, **Streamable HTTP** for one on the internet.

A call, shortened (every real request also carries a `_meta` field with the protocol version and the client's capabilities):

```json
{"jsonrpc": "2.0", "id": 3, "method": "tools/call",
 "params": {"name": "get_order", "arguments": {"order_id": 4412}}}

{"jsonrpc": "2.0", "id": 3,
 "result": {"content": [{"type": "text", "text": "shipped, arrives Friday"}]}}
```

## How

- With an official SDK, a server is a few decorated functions. The SDK handles the messages.
- In Claude Code: `claude mcp add` connects a server. In the Claude app, connectors are based on MCP.
- **An error in the tool** ("order not found") goes in the result with `isError: true`, so that the model can react. **An error in the protocol** (unknown method) is a JSON-RPC error.

Version `2026-07-28` made the protocol stateless and replaced the older `initialize` greeting with an optional `server/discover`. Many tutorials still describe the old way.

## Gotcha

Every tool description takes up space in the context, even if the tool is never used. Five servers with 30 tools each make the choice harder. Connect what you need, and use a tool search if your app offers one.
