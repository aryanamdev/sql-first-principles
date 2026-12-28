---
title: "Case study: design a chat app"
module: 4
minutes: 12
keyidea:
  - Real-time delivery needs a **persistent connection** (WebSocket) so the server can push messages instead of waiting to be asked.
  - Store messages durably first, then deliver. Order them **per conversation** with a sequence number, not by wall-clock time.
  - Offline users get **push notifications**; reconnecting clients ask for everything after the last sequence number they saw.
reasoning:
  - kind: better
    prompt: |
      How should a chat app decide the order of messages in a conversation?
    choices:
      - text: "Sort by each phone's local clock time."
        why: Phone clocks disagree, sometimes by minutes. Replies could appear before the question.
      - text: "The server gives each message the next sequence number for its conversation when it stores it."
        correct: true
        why: |
          One authority per conversation decides the order, so every member sees the same sequence. Clients can also say "give me everything after message 1,482" when they reconnect, and nothing is missed or duplicated.
      - text: "Sort by message id generated randomly on the phone."
        why: Random ids are unique but carry no order at all.
    takeaway: |
      Ordering needs one authority. Use per-conversation sequence numbers assigned by the server.
video:
  why:
    - show: "Two grey ticks"
      say: "One tick, two ticks, blue ticks. You've looked at those a thousand times, and probably read far too much into them. But each one is the system telling you something quite precise about where your message has got to."
    - show: "Simple looking, hard underneath"
      say: "Chat looks simple. But it needs real-time delivery, millions of open connections, consistent ordering, offline users, and several devices per person."
  how:
    - show: "Keep a connection open"
      say: "Each online phone keeps a WebSocket open to a gateway server, so the server can push messages the moment they arrive. A presence store remembers which gateway each user is on."
    - show: "Store, then deliver"
      say: "When you send, the server stores the message first, gives it the next sequence number for that conversation, acknowledges you, then pushes it to every member."
      code: |
        conversation 42: #1481, #1482, #1483
    - show: "Catch up after offline"
      say: "Offline members get a push notification. When they reconnect, they say: my last message was fourteen eighty two. The server sends everything after it. Nothing lost, nothing doubled."
    - show: "What a tick really means"
      say: "One tick, the server has it safely. Two ticks, her phone has it. Blue, she's seen it. Three different facts, and three little messages coming back the other way. Nothing is assumed."
  recap:
    - show: "One authority for order"
      say: "Order messages with server-assigned sequence numbers per conversation, never phone clocks."
    - show: "Durable first"
      say: "And store every message durably before delivering it."
    - show: "Whose clock is it?"
      say: "And if you remember one trap, make it this. Never sort messages by the phone's own clock. Somebody's phone thinks it's last Tuesday."
---
## Why

Chat looks simple, but it combines everything hard: real-time delivery, millions of open connections, ordering, offline users and multiple devices per person. It's a classic interview question because each requirement forces a specific design choice.

```guess
q: "Why shouldn't a chat sort messages by the clock on the phones?"
options:
  - "Phones have no clock"
  - "Phone clocks can be wrong, so answers would appear before questions"
  - "It would be too slow"
answer: 1
why: "The server gives every message in a conversation the next number. Then the order is the same for everyone."
```

## What

**Requirements (agreed):**

- One-to-one and small group chats (up to ~200 members).
- Messages arrive in **under a second** when both people are online.
- No message is lost; order is the same for everyone in a conversation.
- Offline users get a notification and see messages when they return, on every device.

**Estimates:** 50 million daily users, 40 messages each per day = **2 billion messages a day ≈ 23,000/s**, peaks maybe 100,000/s. At ~200 bytes each, that's **~400 GB a day** of message data.

## How

1. **Connections.** Each online client holds a **WebSocket** to a **gateway** server. A gateway can hold tens of thousands of connections. A **presence** store (Redis) maps `user → gateway`.
2. **Sending.** The client sends `{conversation, text, client_msg_id}`. The chat service:
   - stores it durably with the next **sequence number** for that conversation (and uses `client_msg_id` as an idempotency key, so a resend isn't stored twice),
   - acknowledges to the sender ("sent ✓"),
   - looks up each member's gateway and pushes the message.
3. **Offline members** get a push notification (via a queue to Apple/Google push services).
4. **Reconnecting** clients send "my last seen sequence per conversation"; the server returns what they missed.
5. **Storage.** Huge, write-heavy, read by conversation and time: a wide-column store (like Cassandra) partitioned by `conversation_id`, or Postgres sharded by conversation. Recent messages are cached.
6. **Groups.** A message to 200 members is one stored message and 200 deliveries; deliveries go through a queue so a big group doesn't slow the sender.

**Trade-offs to say:** WebSockets make servers stateful (connections live on one gateway), so gateways are scaled and drained carefully. End-to-end encryption (like Signal's protocol) means the server stores only encrypted blobs, which rules out server-side search.

## Gotcha

"Delivered" and "read" are different events, and both can arrive out of order or twice from flaky networks. Store them as states that can only move forward (sent → delivered → read), so a late "delivered" can never undo a "read".
