---
title: "Names: how DNS works"
module: 1
minutes: 9
keyidea:
  - "**DNS** turns names into addresses by asking a chain: root, then the top-level domain, then the domain's own server."
  - "Answers are **cached** at every level for as long as their **TTL** says. Changes are seen gradually."
  - "Lower the TTL **before** a planned move, and keep the old server running until old answers expire."
reasoning:
  - kind: bug
    prompt: "You changed your site's address in DNS. It works on your phone, but a colleague still sees the old server an hour later. The TTL was 86400. What is going on?"
    choices:
      - text: "The change failed."
        why: "Your phone shows the new address, so the authoritative record is right."
      - text: "Their resolver cached the old answer and may keep it for up to 24 hours."
        correct: true
        why: "86,400 seconds is a day. Lowering the TTL a day before the change would have avoided it. For now, keep the old server running."
      - text: "Their laptop is broken."
        why: "It's doing exactly what the TTL allows."
    takeaway: "Lower the TTL before you move, not on the day."
video:
  why:
    - show: "You don't know her number either"
      say: "Quick, what's your best friend's phone number? You don't know, do you? You tap her name, and your phone knows the rest. Now, there are hundreds of millions of websites. So whose phone has all of those numbers?"
  how:
    - show: "Nobody's phone does"
      say: "No one's. It's split up, and it's done very cleverly. You ask somebody who doesn't know, but who knows whom to ask."
    - show: "Three questions"
      say: "Say you want shop dot example dot com. First, ask at the very top. Where do I find the dot coms? Over there. So ask the dot com people. Who looks after example? Those servers. So ask them. Where's shop? And at last, there's a number."
      points: ["Root: who handles .com?", ".com: who handles example.com?", "example.com: where is shop?", "Answer: 203.0.113.10"]
    - show: "Your phone doesn't do the walking"
      say: "You don't ask those questions yourself. A helper does it, usually at your internet company, and it remembers the answer. So the next person who asks gets it straight away. That's why it feels instant."
    - show: "How long to remember"
      say: "And each answer comes with a note. You can trust this for one hour. That's the TTL. While the hour's running, nobody checks again. It's great for speed. And it's awkward on the day that you move house."
      points: ["TTL 3600: remember for an hour", "Long: fast, slow to change", "Short: more questions, quick to change"]
    - show: "Moving day"
      say: "So here's how you move without losing anybody. The day before, change that note from one hour to one minute. Wait for the old notes to run out. Then move. And leave the lights on in the old house for a while, because someone always turns up late."
      points: ["Day before: TTL to 60 seconds", "Wait for the old TTL to pass", "Switch the address", "Keep the old server running"]
  recap:
    - show: "It's always DNS"
      say: "Engineers have a joke. It's not DNS. It can't be DNS. It was DNS. When something works for you, but not for a colleague, check whether you've both got the same answer."
    - show: "Ask it yourself"
      say: "Type dig, and the name of a website. You'll see the number, and next to it, the seconds, counting down."
---
## Why

People remember names, machines need addresses, and addresses change. DNS separates the two, so a site can move without anyone noticing. When it breaks, everything seems broken.

```guess
q: "You change your website's address in DNS. When do all visitors see the new one?"
options:
  - "At once"
  - "Gradually, as old answers expire"
  - "After exactly 24 hours"
answer: 1
why: "Everyone keeps the old answer for as long as its TTL says. Lower the TTL before you move."
```

## What

| Record | Says |
|---|---|
| `A` | Name → IPv4 address |
| `AAAA` | Name → IPv6 address |
| `CNAME` | This name is another name for that one |
| `MX` | Where to deliver email |
| `TXT` | Free text, used to prove ownership and for email security |
| `NS` | Which servers are in charge of this domain |

**TTL** (time to live) is how many seconds an answer may be cached.

## How

Looking up `shop.example.com` with empty caches:

1. The browser and the operating system check their own caches.
2. The device asks a **recursive resolver** (your provider's, or a public one such as `1.1.1.1` or `8.8.8.8`).
3. The resolver asks a **root** server, which points to the `.com` servers.
4. A `.com` server points to example.com's **authoritative** servers.
5. An authoritative server returns the address and its TTL.
6. The resolver caches it and replies.

**Moving a site safely:**

```
1. TTL 3600 → 60, then wait at least 3600 s for old copies to expire
2. Change the A record to the new address
3. Keep the old server running until its traffic stops
4. Raise the TTL again
```

Tools: `dig example.com`, `dig +trace example.com`, `nslookup` on Windows.

## Gotcha

"Not found" is cached too. If you open a new subdomain before creating its record, your resolver remembers that it doesn't exist, and you may have to wait even after adding it. Create the record first, then visit it.
