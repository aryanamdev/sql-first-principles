---
title: Programs, processes and the operating system
module: 1
minutes: 8
keyidea:
  - A **program** is a file of instructions. A **process** is a program that is running, with its own memory.
  - The **operating system** shares the CPU, memory, disk and network fairly between processes, and keeps them from breaking each other.
  - '**Threads** let one process do several things at once, but threads sharing data can corrupt it if they aren''t coordinated.'
reasoning:
  - kind: bug
    prompt: |
      Two threads each run `count = count + 1` one million times on the same shared `count`, starting from 0. The final value is **1,374,022**, not 2,000,000. Why?
    choices:
      - text: "The CPU made arithmetic mistakes."
        why: CPUs essentially never get addition wrong. The problem is in the order of steps.
      - text: "`count = count + 1` is three steps (read, add, write). Threads interleave, so one thread's write overwrites the other's."
        correct: true
        why: |
          Thread A reads 5, thread B reads 5, both add 1, both write 6. Two increments, one result. This is a **race condition**. The fix is to make the update atomic (a lock, or an atomic operation) so the three steps can't be interrupted.
      - text: "One million is too large for an integer."
        why: Two million fits easily in a 32-bit integer (which holds up to about 2.1 billion).
    takeaway: |
      Whenever two things change the same data at the same time, ask what happens if their steps interleave. This exact bug appears in databases and payment systems too.
video:
  why:
    - show: "Eight cooks, a hundred orders"
      say: "Picture a kitchen with eight cooks and a hundred orders. Nobody has a cook to themselves. But everybody's food is moving, because the cooks keep switching. A little stirring here, a bit of chopping there."
    - show: "Dozens of apps, eight cores"
      say: "Your laptop runs a browser, a music app, an editor and dozens of background tasks, on maybe eight processor cores. How does that work, without everything crashing into everything else?"
  how:
    - show: "Program and process"
      say: "A program is a file of instructions, like a recipe. A process is that program running, with its own private memory. If one crashes, the others don't."
    - show: "The operating system shares"
      say: "The operating system is the manager. It switches the processor between processes thousands of times a second, and hands out memory, files and the network."
    - show: "Threads share memory"
      say: "Inside a process, threads let it do several things at once. But threads share memory. And that's where a classic bug lives."
    - show: "Read, add, write"
      say: "Two threads each add one to the same counter. Each reads five, each adds one, each writes six. Two additions, one result. That's a race condition."
      code: |
        thread A: read 5 → add → write 6
        thread B: read 5 → add → write 6
    - show: "Two people, one notebook"
      say: "That lost addition is just two people sharing one notebook. You both read five. You both write six. Neither of you did anything wrong. You simply didn't take turns."
  recap:
    - show: "Processes are isolated"
      say: "Processes are kept apart by the operating system. Threads inside a process share everything."
    - show: "Shared changes need care"
      say: "And whenever two things change the same data at once, ask what happens if their steps interleave. The fix is a lock, or an atomic update."
    - show: "When it only fails sometimes"
      say: "So if a bug shows up one time in a hundred, and disappears whenever you look at it, think about turns. It's nearly always about turns."
---
## Why

Your laptop is running a browser, a music app, a code editor and dozens of background tasks, but it may have only 8 CPU cores. How does that work without everything crashing into everything else? And why do some bugs only happen "sometimes"?

```guess
q: "Your browser tab crashes, but your music keeps playing. Why?"
options:
  - "Luck"
  - "They're separate processes with separate memory"
  - "Music has priority"
answer: 1
why: "The operating system keeps processes apart, so a crash in one doesn't damage the others."
```

## What

- A **program** is a file of instructions sitting on disk, like a recipe in a book.
- A **process** is a program *running*: the recipe being cooked. It gets its own private memory, so one crashing app doesn't take down the others.
- The **operating system (OS)** (Windows, macOS, Linux, Android) is the manager. It decides which process uses the CPU and for how long (switching thousands of times a second), hands out memory, and controls access to files and the network.
- A **thread** is a line of work inside a process. A process can have many threads that run at the same time and *share* its memory.

## How

When you run `python app.py`:

1. The OS creates a process and gives it memory.
2. It loads the instructions and starts a thread at the first one.
3. The thread runs until it waits for something slow (disk, network) or its time slice ends. The OS switches to another thread in the meantime.
4. When the program ends, the OS takes the memory back.

Threads are useful (a web server handles many users at once with them) but sharing memory is dangerous. If two threads change the same value at the same moment, their steps can interleave and one change gets lost. That's a **race condition**: the bug that appears only "sometimes", because it depends on timing.

The cure is coordination: **locks** (only one thread at a time may change this), **atomic operations**, or designs that avoid shared state altogether. You'll see the same problem again in databases (transactions) and distributed systems.

## Gotcha

"It worked when I tested it" proves very little for concurrent code. Race conditions depend on timing, so they may appear once in a million runs, usually in production, under load. Reason about every interleaving instead of trusting a test run.
