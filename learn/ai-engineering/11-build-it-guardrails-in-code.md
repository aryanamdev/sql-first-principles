---
title: "Build it: guardrails in code"
module: 3
minutes: 13
keyidea:
  - "Guardrails are ordinary code before and after the model. They can't be talked out of their job."
  - "On the way out: hide personal data, allow only known links, check the format."
  - "Actions that can't be undone need a person's approval, **outside** the model."
code:
  - title: "the outgoing gate"
    prompt: |
      Write `clean(text, allowed)`:

      - Replace email addresses with `[email]`.
      - Replace 10-digit numbers with `[phone]`.
      - Replace links whose host isn't in `allowed` with `[link removed]`. Subdomains of allowed hosts are fine.
    starter: |
      import re
      from urllib.parse import urlparse

      def clean(text, allowed):
          return text

      text = ("Mail asha@example.com or call 9876543210. "
              "See https://help.daily.shop/refunds or https://daily.shop.evil.com/x")
      print(clean(text, ["daily.shop"]))
    solution: |
      import re
      from urllib.parse import urlparse

      def clean(text, allowed):
          def link(m):
              host = urlparse(m.group()).hostname or ""
              ok = any(host == a or host.endswith("." + a) for a in allowed)
              return m.group() if ok else "[link removed]"
          text = re.sub(r"https?://\S+", link, text)
          text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.-]*\w", "[email]", text)
          return re.sub(r"\b\d{10}\b", "[phone]", text)

      text = ("Mail asha@example.com or call 9876543210. "
              "See https://help.daily.shop/refunds or https://daily.shop.evil.com/x")
      print(clean(text, ["daily.shop"]))
    tests: |
      A = ["daily.shop"]
      assert clean("Write to asha@example.com today", A) == "Write to [email] today", "Email addresses should become [email]."
      assert clean("Call 9876543210 now", A) == "Call [phone] now", "10-digit numbers should become [phone]."
      assert clean("Order 4412 ships", A) == "Order 4412 ships", "Shorter numbers, like order numbers, should stay."
      assert clean("See https://help.daily.shop/a", A) == "See https://help.daily.shop/a", "A subdomain of an allowed site should stay."
      assert clean("See https://daily.shop.evil.com/a", A) == "See [link removed]", "daily.shop.evil.com belongs to evil.com. Check the end of the host, not the start."
      assert clean("See https://notdaily.shop/a", A) == "See [link removed]", "notdaily.shop is a different site. Compare with a dot in front."
    hints:
      - "`re.sub(pattern, replacement, text)` also accepts a function as the replacement. It receives the match."
      - "`urlparse(url).hostname` gives you the host."
      - "A host is fine if it equals an allowed one, or ends with `\".\" + allowed`."
reasoning:
  - kind: better
    prompt: "Where should the rule \"refunds above ₹2,000 need a manager\" live?"
    choices:
      - text: "In the system prompt."
        why: "The model may be persuaded, or misread the amount."
      - text: "In the refund function: above ₹2,000 it creates a request for approval and doesn't pay."
        correct: true
        why: "The rule then holds whatever the model says. You can mention it in the prompt too, so that it can explain it to the customer."
      - text: "In the training data."
        why: "You couldn't change it next month, and it still wouldn't be a guarantee."
    takeaway: "If a rule must always hold, it belongs in code."
video:
  why:
    - show: "The guard who doesn't chat"
      say: "Think of two guards at a gate. One's friendly, and you can chat to him, and after ten minutes he lets you in. The other one only looks at your pass. No pass, no entry. He doesn't listen to stories. For some things, you want the second one."
  how:
    - show: "Two gates"
      say: "The model's the friendly one. So we put the strict one in front, and another behind. In front, is this message ten pages long? Behind, is there a phone number in this answer? They're boring little checks. That's why they work."
      points: ["Before: size, rate, topic", "After: private data, links, format", "Same rule every time"]
    - show: "Links are a way out"
      say: "Here's one that surprises people. A link can carry data. If somebody tricks the model into writing an address with a customer's name inside it, and a browser opens that, the name's gone. So only allow links to sites on your own list."
    - show: "Look at the real address"
      say: "And be careful how you check. If you only ask whether the text contains your company's name, then somebody will register a website that has your name in the middle. So take the address apart, and look at the actual host."
    - show: "Ask a person"
      say: "And then there are things you can't take back. Sending money. Deleting. Emailing a customer. There, the code stops, and asks a person. Not the model asking nicely. The code, refusing to go on."
  recap:
    - show: "Now build it"
      say: "You'll write the second gate now. Hide phone numbers and email addresses, and remove links that aren't yours."
---
## Why

Instructions in a prompt are requests. The model usually follows them, and sometimes it doesn't, especially when someone is trying to make it fail. Rules that must always hold belong in code.

```guess
q: "Which check safely allows only links to `daily.shop`?"
options:
  - "`\"daily.shop\" in url`"
  - "`url.startswith(\"https://daily.shop\")`"
  - "The host part of the address is exactly `daily.shop` or ends with `.daily.shop`"
answer: 2
why: "`https://daily.shop.evil.com` passes both of the first two. Take the address apart with a real URL parser and compare the host."
```

## What

| Gate | Checks |
|---|---|
| **Input** | Length, rate per user, language, obvious abuse |
| **Tools** | Permissions, limits, approval for risky actions |
| **Output** | Personal data, links, format, claims against sources |

If a check fails you can block, repair (hide, remove), ask the model again or hand over to a person.

## How

- Run fast code checks on **every** answer, slower model-based checks where the risk is higher.
- Fail closed for safety checks: if the check itself crashes, don't send the answer.
- Log what was blocked, without storing the private data itself.
- Measure false alarms. A guard who stops everyone gets switched off.

```python
from urllib.parse import urlparse
urlparse("https://daily.shop.evil.com/a").hostname   # 'daily.shop.evil.com'
```

## Gotcha

Patterns catch common formats, not everything. "Nine eight seven, then six five four..." is a phone number that no simple pattern finds. The best protection is not giving the model private data that it doesn't need.
