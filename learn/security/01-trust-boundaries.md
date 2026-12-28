---
title: "Trust boundaries"
module: 0
minutes: 9
keyidea:
  - "A **trust boundary** is where data moves from something you don't control into something you do. Check it there."
  - "The **client is not yours**. Anything in a browser or an app can be read and changed."
  - "Think like an attacker: **what do I have, who wants it, how could they get it, and how would I notice?**"
reasoning:
  - kind: bug
    prompt: "An app hides the \"Delete user\" button from people who aren't admins. The endpoint `DELETE /users/7` works for anyone who is logged in. What's the problem?"
    choices:
      - text: "None, ordinary users can't see the button."
        why: "The button is only one way to send the request. Anyone can send it without the page."
      - text: "The server doesn't check the caller's role. Hiding a button is design, not protection."
        correct: true
        why: "Access control must be enforced where the action happens, on your side of the boundary."
      - text: "The button should be disabled instead of hidden."
        why: "Both are changes on the client, which the user controls."
    takeaway: "If only the client enforces a rule, the rule doesn't exist."
video:
  why:
    - show: "The one rupee phone"
      say: "Someone's shopping online. They put a phone in the basket. Sixty thousand rupees. Then they open the developer tools, find the number, change it to one, and press pay. And the shop says, thank you for your order. That's happened. More than once."
    - show: "Nobody broke in"
      say: "And notice that nobody picked a lock. The shop asked the customer, how much does this cost? And believed the answer. Nearly every attack you'll read about is like that. Someone was trusted who shouldn't have been."
  how:
    - show: "Draw the line"
      say: "So take a pen, and draw a line. On this side, things you control. Your server, your database. On the other side, everybody else. Every time something crosses that line, that's where the guard stands."
      points: ["Outside: browsers, apps, partners, uploads", "The line: check everything", "Inside: your code and data"]
    - show: "Everything outside can lie"
      say: "And what's outside? More than you'd think. The form, sure. But also the web address, the cookies, the file name, and the bit that says which browser it is. Even the reply from another company. All of it can be changed by somebody."
    - show: "Say what's allowed"
      say: "When you check, don't make a list of bad things. You'll never finish it. Make a list of good things. An age is a number, from one to a hundred and twenty. Everything else, no, thank you."
      points: ["Bad list: always one missing", "Good list: finished today"]
    - show: "Have a second lock"
      say: "And assume that one guard will fall asleep. So have a second one. If somebody gets past the form, the database still says no. If they get into the database, the passwords are still useless to them. No single mistake should lose everything."
    - show: "Four questions over tea"
      say: "You can do this with your team, over tea, in half an hour. What have we got that's worth stealing? Who'd want it? How would they do it? And how would we even know? That last one usually goes very quiet."
      points: ["What's worth taking?", "Who wants it?", "How would they get in?", "How would we notice?"]
  recap:
    - show: "Look at your own work"
      say: "So take something you've built, and find a single thing that came from a user, that you simply believed. I promise there's one. There's always one."
    - show: "We're here to build"
      say: "And one thing before we go on. We learn how attacks work so that we can build things that stand up. Only ever try this on your own systems, or where you've been clearly allowed to."
---
## Why

Security problems are rarely exotic. Most come from trusting something that crossed from outside to inside. If you can see that line in your design, you can put the checks in the right place.

```guess
q: "A web shop checks the price only in the browser. Who can change it?"
options:
  - "Only experts"
  - "Anyone who can open the developer tools"
  - "Nobody"
answer: 1
why: "The browser belongs to the user. Everything that comes from it is a suggestion. The server has to look up the price."
```

## What

**The OWASP Top 10** is a list of the most common web security risks, updated every few years by an open community. The recurring themes, in plain words:

| Theme | Plain words |
|---|---|
| Broken access control | You can see or change what isn't yours |
| Security misconfiguration | Default passwords, open storage, debug mode left on |
| Injection | Data treated as commands |
| Cryptographic failures | Secrets sent or stored without proper protection |
| Vulnerable components | A library you use has a known hole |
| Authentication failures | Logging in as someone else is too easy |
| Insecure design | The feature itself invites abuse |
| Logging and alerting failures | Nobody noticed for months |

Broken access control has been at the top in recent editions.

## How

**Draw it:**

```
browser ──┊──► API ──► database
partner ──┊──►  │
upload  ──┊──►  └──► payment provider ──┊──► (its replies are outside too)
          ┊ = trust boundary
```

**At each boundary:**

1. **Validate** type, size, range and format against a list of what's allowed.
2. **Authenticate** the caller.
3. **Authorise** this action on this record.
4. **Limit** the rate.
5. **Log** who did what.

**Defence in depth:** several independent layers, so one mistake isn't a disaster. Validation, parameterised queries, a database user with few permissions, alerts.

**Least privilege:** every person and program gets only what it needs.

## Gotcha

Checks in the browser are for convenience, not security. They help honest users fix typing errors. Anyone can skip your page and send requests to your server directly, so repeat every important check there.
