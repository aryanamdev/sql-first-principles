---
title: "Build it: structured outputs"
module: 4
minutes: 12
keyidea:
  - "When a program reads the answer, give a **JSON schema** and get data that fits it."
  - "A valid shape isn't a true value. Check limits, dates and whether it's in the text **in code**."
  - "Allow \"unknown\". If a field is required and has no way out, the model has to invent something."
code:
  - title: "the second check"
    prompt: |
      A schema has made sure that `inv` has the fields `supplier`, `amount`, `currency` and `due_date` (text `YYYY-MM-DD` or `None`). Write `problems(inv, email, today)`, which returns a list of short texts, one for each problem, in this order:

      - `"amount"` if the amount isn't greater than 0.
      - `"supplier not in email"` if the supplier's name doesn't appear in the email (ignore upper and lower case).
      - `"due date in the past"` if there's a due date and it's before `today` (also a `YYYY-MM-DD` text).
    starter: |
      def problems(inv, email, today):
          return []

      email = "Hello, invoice from Kaveri Papers for Rs 4,200, please pay by 10 March 2026."
      good = {"supplier": "Kaveri Papers", "amount": 4200, "currency": "INR", "due_date": "2026-03-10"}
      bad  = {"supplier": "Acme Ltd", "amount": -1, "currency": "INR", "due_date": "2023-03-10"}
      print(problems(good, email, "2026-03-01"))
      print(problems(bad, email, "2026-03-01"))
    solution: |
      def problems(inv, email, today):
          found = []
          if inv["amount"] <= 0:
              found.append("amount")
          if inv["supplier"].lower() not in email.lower():
              found.append("supplier not in email")
          if inv["due_date"] and inv["due_date"] < today:
              found.append("due date in the past")
          return found

      email = "Hello, invoice from Kaveri Papers for Rs 4,200, please pay by 10 March 2026."
      good = {"supplier": "Kaveri Papers", "amount": 4200, "currency": "INR", "due_date": "2026-03-10"}
      bad  = {"supplier": "Acme Ltd", "amount": -1, "currency": "INR", "due_date": "2023-03-10"}
      print(problems(good, email, "2026-03-01"))
      print(problems(bad, email, "2026-03-01"))
    tests: |
      assert problems(good, email, "2026-03-01") == [], "The good invoice should have no problems."
      assert problems(bad, email, "2026-03-01") == ["amount", "supplier not in email", "due date in the past"], "The bad invoice has all three problems, in this order."
      assert problems({**good, "supplier": "KAVERI PAPERS"}, email, "2026-03-01") == [], "Ignore upper and lower case in the supplier's name."
      assert problems({**good, "due_date": None}, email, "2026-03-01") == [], "A missing due date isn't a problem: it wasn't stated."
      assert problems({**good, "amount": 0}, email, "2026-03-01") == ["amount"], "An amount of 0 is a problem as well."
      assert problems({**good, "due_date": "2026-03-01"}, email, "2026-03-01") == [], "Due today isn't in the past."
    hints:
      - "Begin with an empty list and `append` a text for each problem."
      - "Compare both texts in lower case."
      - "Dates written as `YYYY-MM-DD` can be compared as text, because the largest unit comes first. Check for `None` first."
reasoning:
  - kind: bug
    prompt: "An extraction with a strict schema has run for weeks without errors. Then accounting finds 30 invoices from 2019 with today's date. What was missing?"
    choices:
      - text: "A stricter schema."
        why: "Today's date is a valid date. The shape was fine."
      - text: "A check on the content: is this date in the document? And a way to say \"not stated\"."
        correct: true
        why: "The model had to fill the field and used something plausible. Shape and truth are two different checks."
      - text: "A larger model."
        why: "It might happen less often, and you still wouldn't notice when it does."
    takeaway: "The schema guarantees the form. You have to check the facts."
video:
  why:
    - show: "Fill in the form"
      say: "If you ask ten people to tell you about their weekend, you'll get ten stories. If you give them a form, name, place, date, then you've got something to put in a table. When a program's going to read the answer, use a form."
  how:
    - show: "The old way"
      say: "People used to write, please, please, reply only with JSON. And nine times out of ten, it worked. And the tenth time, it said, sure, here's your JSON! And the whole program fell over, because of the word sure."
    - show: "The form is enforced"
      say: "Now you can hand over the form itself. These fields, these types, only these three values here. And the answer has to fit. No friendly introduction, no missing bracket."
      points: ["name: text", "amount: number", "category: one of three", "Nothing else allowed"]
    - show: "But is it true?"
      say: "But watch out. A form that's been filled in properly can still be wrong. Date of birth, the fourteenth of March, twenty ninety one. It's a perfectly valid date. So check the things that you can check. Is the amount positive? Does it really appear in the text?"
    - show: "Leave a box for don't know"
      say: "And always have a box for, I don't know. If the form insists on a phone number, and there isn't one, then somebody will write something. That's true for people, as well."
  recap:
    - show: "Now build it"
      say: "You'll write the second check. The form's fine. Now, is it sensible? That's the part that nobody can do for you."
---
## Why

Free text is good for people and bad for programs. One extra word breaks the next step. A schema makes the shape reliable, so that your code can concentrate on whether the content makes sense.

```guess
q: "A schema requires `phone` as text. The email contains no phone number. What will the model probably return?"
options:
  - "An error"
  - "Something in the field: an empty text, \"not provided\" or an invented number"
  - "It leaves the field out"
answer: 1
why: "The field is required, so it has to be filled. Allow `null` and say in the description when to use it. Then \"unknown\" becomes a proper answer."
```

## What

With the Claude API, as JSON:

```python
r = client.messages.create(
    model="claude-haiku-5-5", max_tokens=1000,
    messages=[{"role": "user", "content": f"Extract the invoice data:\n{email}"}],
    output_config={"format": {"type": "json_schema", "schema": {
        "type": "object",
        "properties": {
            "supplier": {"type": "string"},
            "amount":   {"type": "number"},
            "currency": {"type": "string", "enum": ["INR", "USD", "EUR"]},
            "due_date": {"type": ["string", "null"], "description": "YYYY-MM-DD, null if not stated"},
        },
        "required": ["supplier", "amount", "currency", "due_date"],
        "additionalProperties": False,
    }}},
)
```

The Python SDK also accepts a Pydantic class: `client.messages.parse(..., output_format=Invoice)`, and gives you the object in `parsed_output`.

For tools, `"strict": true` does the same job for the arguments.

## How

Three layers:

1. **Shape:** the schema. Check `stop_reason` first, because a cut-off or refused answer doesn't have to fit.
2. **Sense:** your code. Positive amount, date not in the past, total = sum of the lines.
3. **Truth:** does the value appear in the source? Unsure cases go to a person.

Descriptions of fields are part of the prompt. "Amount including tax, without currency symbol" prevents more mistakes than a paragraph above.

## Gotcha

Don't ask for a "confidence from 0 to 1" and trust it. The number is generated like any other text. Real confidence comes from checks: found in the text, totals agree, two runs give the same.
