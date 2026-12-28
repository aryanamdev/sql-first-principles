---
title: "Shipping: containers, pipelines and secrets"
module: 4
minutes: 9
keyidea:
  - "A **container** packs your app with everything it needs, so it runs the same everywhere."
  - "**CI** checks every change. **CD** releases it in small, reversible steps."
  - "**Config** comes from the environment. **Secrets** live in a secret store, never in code or images, and get rotated."
reasoning:
  - kind: bug
    prompt: "A developer commits an API key by mistake, notices after an hour, and pushes a new commit that removes it. Is it safe now?"
    choices:
      - text: "Yes, it's gone from the latest version."
        why: "It remains in the history, and anyone who fetched the repository has it."
      - text: "No. Revoke the key and create a new one, then check whether it was used."
        correct: true
        why: "Treat an exposed secret as stolen. Cleaning the history is optional tidying. Changing the key is what protects you."
      - text: "Yes, if the repository is private."
        why: "Private repositories get cloned, forked and shared. You can't know who has seen it."
    takeaway: "A leaked secret is fixed by changing it, not by hiding it."
video:
  why:
    - show: "It works on my machine"
      say: "There are five words that every engineer has said. It works on my machine. And it does! Your machine has the right version, that little library you installed last year, and a file you've forgotten about. The server's got none of that."
  how:
    - show: "Send the kitchen, not the recipe"
      say: "So don't send only the recipe. Send the whole kitchen. The oven, the spices, the pan, all in one box. That's a container. Wherever the box lands, dinner comes out the same."
      code: |
        FROM python:3.13-slim
        COPY requirements.txt .
        RUN pip install -r requirements.txt
        COPY . .
        CMD ["gunicorn", "app:app"]
    - show: "A machine that never gets tired"
      say: "Next, who checks it before it goes out? Not you, at six on a Friday. A machine. Each time someone changes a line, it builds the box, runs all the tests, and says yes or no. It never gets bored, and it never thinks, this one's probably fine."
      points: ["Build", "Test", "Scan", "Release"]
    - show: "A few people first"
      say: "And when it's a yes, don't give it to everybody at once. Give it to five in a hundred. Watch for ten minutes. Are there more errors? Then take it back, and hardly anyone noticed. If it's calm, carry on."
      points: ["5% of traffic", "Watch errors and speed", "25%, then everyone", "Trouble? Go back at once"]
    - show: "What changes from place to place"
      say: "Now, some things are different in testing and in real life, like which database to use. Don't write those into the code. The same box should run anywhere, and you just hand it a little note with the details."
    - show: "Keys under the mat"
      say: "And one of those details is a password. People put it in the code, just for now. Then the code goes online, and there are robots reading everything that goes online, all day, looking for exactly that. They'll find it within minutes. So keep keys in a safe that's made for keys."
  recap:
    - show: "If it's leaked, change it"
      say: "And if one ever does slip out, don't just delete the line. It's still there in the history. Change the lock. Straight away, and without being embarrassed. It happens to everyone."
    - show: "Small and often"
      say: "So ship small things, and ship them often. Ten little releases are boring. And boring, in this job, is the highest compliment there is."
---
## Why

Code that isn't running anywhere helps nobody. Most outages come from changes, so the way you release matters as much as what you write.

```guess
q: "You commit a password, notice, and delete it in the next commit. Is it safe?"
options:
  - "Yes, it's gone"
  - "No, it's still in the history: change the password"
  - "Yes, if nobody has seen it"
answer: 1
why: "Git keeps every version. Treat an exposed secret as stolen, because you can't know who has read it."
```

## What

- **Image:** a read-only package of your app and its environment. **Container:** a running copy of it. Containers share the host's kernel, so they start in seconds, unlike full virtual machines.
- **Continuous integration (CI):** build and test every change automatically.
- **Continuous delivery (CD):** every change that passes can be released at any time.
- **Config:** what differs between environments. **Secrets:** config that must stay private.

## How

**A better Dockerfile**

```dockerfile
FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
USER nobody
CMD ["gunicorn", "-b", "0.0.0.0:8000", "app:app"]
```

Copying `requirements.txt` first lets Docker reuse the installed libraries when only your code changes. `USER nobody` means a break-in doesn't start as root. Add a `.dockerignore` so `.env` and `.git` stay out.

**A pipeline**

```
push → lint + unit tests → build image → integration tests → scan → deploy 5% → watch → 100%
```

**Database changes** need care, because old and new code run side by side for a while. Expand first (add the column), move the code over, then contract (drop the old column) in a later release.

**Secrets**

1. Keep them in a secret manager and inject them when the app starts.
2. Give each service its own, with the fewest permissions.
3. Rotate them regularly, and at once if exposed.
4. Scan every commit for them.

## Gotcha

`ENV API_KEY=...` or `COPY .env` in a Dockerfile bakes the secret into the image. Deleting it in a later step doesn't help: the earlier layer is still there for anyone who can download the image.
