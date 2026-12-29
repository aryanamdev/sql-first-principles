---
title: "Calling an API without annoying it"
module: 2
minutes: 13
keyidea:
  - "Four things belong in every call: a **timeout**, a **status check**, **paging** and a **limit on retries**."
  - "Try again only when waiting can help: timeouts, `429` and `5xx`. A `400` or `401` stays wrong."
  - "Wait longer after each attempt, and respect `Retry-After`."
code:
  - title: "try again, sensibly"
    prompt: |
      `call()` returns `(status, body)`. Write `with_retry(call, sleep, tries=4)`:

      - `200`: return the body.
      - `429` or `500` and above: wait `1, 2, 4 …` seconds with `sleep(seconds)`, and try again.
      - Any other status: raise a `ValueError` at once.
      - After `tries` attempts: raise a `RuntimeError`. Don't wait after the last one.
    starter: |
      def with_retry(call, sleep, tries=4):
          status, body = call()
          return body

      answers = iter([(503, ""), (429, ""), (200, "hello")])
      waits = []
      print(with_retry(lambda: next(answers), waits.append), waits)
    solution: |
      def with_retry(call, sleep, tries=4):
          for i in range(tries):
              status, body = call()
              if status == 200:
                  return body
              if status != 429 and status < 500:
                  raise ValueError(f"The request is wrong: {status}")
              if i < tries - 1:
                  sleep(2 ** i)
          raise RuntimeError(f"Failed {tries} times, last status {status}")

      answers = iter([(503, ""), (429, ""), (200, "hello")])
      waits = []
      print(with_retry(lambda: next(answers), waits.append), waits)
    tests: |
      def go(statuses, **k):
          calls, waits = [], []
          def call():
              s = statuses[min(len(calls), len(statuses) - 1)]; calls.append(s); return s, "body"
          try: r = with_retry(call, waits.append, **k)
          except Exception as e: r = type(e).__name__
          return r, len(calls), waits
      assert go([200]) == ("body", 1, []), "If the first call works, return the body without waiting."
      assert go([503, 429, 200]) == ("body", 3, [1, 2]), "After 503 and 429, wait 1 and then 2 seconds, and return the body of the third call."
      assert go([401]) == ("ValueError", 1, []), "A 401 won't get better by waiting: raise a ValueError after one call."
      assert go([500]) == ("RuntimeError", 4, [1, 2, 4]), "Give up after 4 attempts with a RuntimeError, and don't wait after the last one."
      assert go([500], tries=2) == ("RuntimeError", 2, [1]), "Respect the parameter tries."
    hints:
      - "`for i in range(tries):` and wait `2 ** i` seconds."
      - "Check for success first, then for errors that never get better, then wait."
      - "The `RuntimeError` comes after the loop."
reasoning:
  - kind: frame
    prompt: "A nightly import gets 60 of 80 pages, then the API stops answering. What should the script do?"
    choices:
      - text: "Save the 60 pages and report success."
        why: "Tomorrow's report shows a drop that never happened."
      - text: "Fail loudly, leave yesterday's complete data in place, and start again later from page 61."
        correct: true
        why: "Old and complete is better than new and incomplete. And nobody has to find out from a strange chart."
      - text: "Try forever."
        why: "It might hang there until morning, and nobody would know."
    takeaway: "Be patient, be polite, and never pass off half as the whole."
video:
  why:
    - show: "Ringing the doorbell"
      say: "You ring a friend's doorbell. Nothing. What do you do? You wait a bit, and ring again. You don't ring forty times a second. And if there's a note on the door that says, back at three, then you come back at three. APIs are just like that."
  how:
    - show: "How long will you wait?"
      say: "First, a timeout. Without one, your script may stand at the door for ever, and look perfectly healthy while it does. You decide. After ten seconds, I'm going. It's the smallest thing that you can add, and it's the one that everybody forgets."
      code: |
        r = requests.get(url, params={"page": 1}, timeout=10)
        r.raise_for_status()
    - show: "Is it me or you?"
      say: "Then, look at the status. The four hundreds mean, it's you. Wrong address, no permission. Asking again won't help, just as repeating a wrong phone number won't. The five hundreds mean, it's us. That may be over in a minute. Then it's worth trying again."
      points: ["401: your key is wrong. Stop", "404: wrong address. Stop", "429: too fast. Wait", "503: not now. Try again"]
    - show: "Wait a bit longer each time"
      say: "And when you try again, wait longer each time. One second, two, four. If a thousand programs all came back after exactly one second, you'd knock the poor thing over again. So add a pinch of randomness."
      points: ["1 s, 2 s, 4 s, plus a little chance", "Retry-After: do what it says", "After 5 tries, give up loudly"]
    - show: "Are you done yet?"
      say: "And remember pages. If you get exactly a hundred results, then it's probably not everything. Ask for the next page, until there isn't one."
  recap:
    - show: "Give up, but say so"
      say: "In the end, giving up is allowed. But loudly. The worst script isn't the one that crashes. It's the one that gets half of the data, and says, done."
---
## Why

An API is somebody else's computer. It's sometimes slow, sometimes overloaded, and it gives you data in portions. A script that ignores that works on your desk and fails at night.

```guess
q: "A call returns `401 Unauthorized`. How often should your script try again?"
options:
  - "Five times, with longer waits"
  - "Until it works"
  - "Not at all"
answer: 2
why: "The key is missing or wrong, and that won't change by waiting. Some services even lock you out after many failed attempts."
```

## What

| Status | Means | Your script |
|---|---|---|
| `200`, `201` | Worked | Go on |
| `400`, `422` | Request is wrong | Stop, show the answer |
| `401`, `403` | Not allowed | Stop, check the key |
| `404` | Doesn't exist | Stop, or note it as missing |
| `429` | Too many requests | Wait (`Retry-After`), then again |
| `500` to `504` | Their problem | Wait, then again |

**Exponential backoff:** wait 1, 2, 4, 8 seconds, with a little randomness (jitter), and with an upper limit.

## How

```python
import os, time, random, requests

session = requests.Session()
session.headers["Authorization"] = f"Bearer {os.environ['API_KEY']}"

def get(url, tries=5, **params):
    for i in range(tries):
        try:
            r = session.get(url, params=params, timeout=10)
        except (requests.Timeout, requests.ConnectionError):
            r = None
        if r is not None and r.status_code != 429 and r.status_code < 500:
            r.raise_for_status()
            return r.json()
        if i < tries - 1:
            wait = r.headers.get("Retry-After") if r is not None else None
            time.sleep(float(wait) if wait else 2 ** i + random.random())
    raise RuntimeError(f"{url} failed {tries} times")
```

`Retry-After` can also be a date. Good libraries handle that for you, and so does `urllib3`'s built-in `Retry`.

- Keep the key in an environment variable, never in the code.
- Save the raw answers. Then you can repeat the analysis without calling again.

## Gotcha

Repeating a **reading** call is harmless. Repeating one that **creates** something may do it twice: two orders, two payments. For those you need an idempotency key.
