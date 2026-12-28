---
title: "Build it: retries and fallbacks"
module: 3
minutes: 12
keyidea:
  - "Model APIs get slow or overloaded like any service. Retry **temporary** errors only, waiting longer each time."
  - "Have a **plan B**: a second model, a saved answer, or an honest message with another way to get help."
  - "Set one deadline for the whole request, not only one per call."
code:
  - title: "plan A, plan B, honest message"
    prompt: |
      Write `ask(models, question, tries, wait)`. `models` is a list of functions, best first.

      - Call each model up to `tries` times.
      - On `Busy`: call `wait(seconds)` with 1, 2, 4, ... before the next try **of the same model**. Don't wait after the last try.
      - On `BadRequest`: raise it at once.
      - If every model fails: return `"Sorry, the assistant is unavailable."`
    starter: |
      class Busy(Exception): pass
      class BadRequest(Exception): pass

      def ask(models, question, tries=3, wait=lambda s: None):
          return models[0](question)

      def always_busy(q): raise Busy()
      def small(q): return "small model: " + q
      print(ask([always_busy, small], "hello", wait=lambda s: print("waiting", s)))
    solution: |
      class Busy(Exception): pass
      class BadRequest(Exception): pass

      def ask(models, question, tries=3, wait=lambda s: None):
          for model in models:
              for attempt in range(tries):
                  try:
                      return model(question)
                  except Busy:
                      if attempt < tries - 1:
                          wait(2 ** attempt)
          return "Sorry, the assistant is unavailable."

      def always_busy(q): raise Busy()
      def small(q): return "small model: " + q
      print(ask([always_busy, small], "hello", wait=lambda s: print("waiting", s)))
    tests: |
      waits = []
      assert ask([always_busy, small], "hi", 3, waits.append) == "small model: hi", "When the first model stays busy, use the next one."
      assert waits == [1, 2], "With 3 tries, wait 1 and then 2 seconds, and don't wait after the last try."
      assert ask([always_busy], "hi", 2) == "Sorry, the assistant is unavailable.", "If all models fail, return the honest message."
      n = []
      def bad(q):
          n.append(1); raise BadRequest()
      try:
          ask([bad, small], "hi")
          assert False, "BadRequest should be raised, not hidden."
      except BadRequest:
          pass
      assert len(n) == 1, "Don't retry a BadRequest."
    hints:
      - "Two loops: over the models, and inside it over the attempts."
      - "Catch only `Busy`. Other errors then pass through by themselves."
      - "The wait is `2 ** attempt`, and only `if attempt < tries - 1`."
reasoning:
  - kind: frame
    prompt: "Your assistant depends on one provider, and it was down for two hours last month. The team wants to add a second provider. What should come first?"
    choices:
      - text: "Sign the contract and switch automatically."
        why: "You don't know yet how your prompts behave there."
      - text: "An honest message with another way to get help, then a tested fallback with its own evaluation run."
        correct: true
        why: "The message takes an hour to build and covers every kind of failure. The fallback is useful only once you've tested it."
      - text: "Nothing. Two hours a month is fine."
        why: "It may be. But spinning forever is never fine, and the message costs almost nothing."
    takeaway: "Decide on a calm day what happens on a bad one."
video:
  why:
    - show: "The road is closed"
      say: "You drive to work the same way every day. One morning the road's closed. Do you sit in front of the sign for three hours? No. You wait a minute, maybe. Then you take the other road. And if that's closed as well, you ring and say that you'll be late."
  how:
    - show: "Which errors deserve a second try?"
      say: "Not every failure is worth repeating. Too busy, try again later? Yes, wait, and try again. Your request makes no sense? Sending it a second time won't make it any more sensible. So look at the kind of error first."
      points: ["Too many requests, overloaded: wait and retry", "Bad request, wrong key: don't", "Timeout: retry once or twice"]
    - show: "Wait a bit longer each time"
      say: "And don't hammer on the door. Wait one second, then two, then four, with a little randomness, so that a thousand programs don't all knock in the same moment."
    - show: "Then plan B"
      say: "If it still doesn't work, take the other road. A smaller model, perhaps. It's a slightly simpler answer, and it's here now. Test plan B beforehand, though. The day you need it is a bad day to find out that it never worked."
    - show: "And be honest"
      say: "And if everything's down, say so. Our assistant's not available, here's the help page, here's the phone number. People forgive that. They don't forgive a wheel that spins forever."
  recap:
    - show: "Now build it"
      say: "You'll write exactly this. First road, wait, second road, honest message. It's a pattern that you'll use for the rest of your career, with or without AI."
---
## Why

If your feature depends on one outside service, it's never more reliable than that service. Your users don't care whose fault it is.

```guess
q: "Your app gets an \"invalid request\" error (400). What should it do?"
options:
  - "Retry three times"
  - "Don't retry: fix the request"
  - "Switch to another provider"
answer: 1
why: "The same bad request will fail again everywhere. Retrying only helps with temporary problems: 429 (too many requests), 5xx server errors and timeouts."
```

## What

| Error | Meaning | Do |
|---|---|---|
| 400, 401, 403 | Your request or key is wrong | Fix it, don't retry |
| 429 | Too many requests | Wait, respect `retry-after` |
| 500, 529 | Server error, overloaded | Retry with growing waits |
| Timeout | Unknown | Retry if repeating is safe |

## How

```
deadline 8 s
  → main model, up to 3 tries, waiting 0.5 s, 1 s (plus a random bit)
  → smaller model, 1 try
  → "The assistant isn't available right now. Search the help pages or call us."
```

- **Stream** answers, so that people see progress.
- Official SDKs already retry some errors. Find out how often, before you add your own retries on top.
- Count how often plan B is used. A fallback that runs silently every day hides a real problem.
- If a retried step has side effects (sending, paying), it needs an idempotency key.

## Gotcha

A different model needs its own test run. The prompt that works well with one can fail with another, and you don't want to discover that during an outage.
