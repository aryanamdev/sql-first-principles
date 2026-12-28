---
title: CPU, memory and disk
module: 1
minutes: 9
keyidea:
  - The **CPU** does the work, **memory (RAM)** holds what is being worked on, **disk** keeps things when power is off.
  - Each step down is **much bigger and much slower**. RAM is roughly 100× slower than the CPU's cache, an SSD roughly 1,000× slower than RAM, and the network slower again.
  - Fast software keeps the data it needs **close** to the CPU. This idea is behind caches, indexes and CDNs.
reasoning:
  - kind: fast
    prompt: |
      A program reads the same 2 MB settings file from disk **10,000 times** while handling requests. It is slow. What is the first-principles fix?
    choices:
      - text: "Buy a faster CPU."
        why: The CPU isn't the bottleneck; it's waiting for the disk most of the time.
      - text: "Read the file once, keep it in memory, and reuse it."
        correct: true
        why: |
          Reading from memory is roughly 100 to 1,000 times faster than from an SSD. Keeping a copy of data that is used often in a faster place is called **caching**, and it's one of the biggest ideas in computing.
      - text: "Split the file into 10,000 smaller files."
        why: More files means more slow disk reads, not fewer.
    takeaway: |
      Most slowness is waiting, not computing. Move the data closer to where it's used.
video:
  why:
    - show: "Cooking with a faraway shop"
      say: "You're making dinner. The salt's in your hand, no problem. The rice is in the cupboard, a few steps. But the onions? The onions are in a shop two towns away. It doesn't matter how fast you chop now, does it?"
    - show: "Why is it slow"
      say: "Why does the same program sometimes take a millisecond, and sometimes a second? Almost always, for one reason."
    - show: "The CPU waits"
      say: "The processor can work far faster than data can be brought to it. Most slowness isn't computing. It's waiting."
  how:
    - show: "Three places for data"
      say: "The CPU does the work. Memory holds what's in use right now. And disk keeps things when the power is off. Each step down is much bigger, and much slower."
    - show: "If one step were a second"
      say: "Imagine one CPU step took one second. Then fetching from memory takes a few minutes. From an SSD, about a day. And from a server in another country, about a year."
    - show: "Keep data close"
      say: "So fast software keeps the data it needs close to the processor. That one idea is behind caches, database indexes and content delivery networks."
    - show: "One big trip"
      say: "So what do you do about the shop? You don't go once for each onion. You make a list, and you go once. Programs do the same. One request for a hundred things beats a hundred requests for one."
  recap:
    - show: "Slow means waiting"
      say: "When something is slow, ask what it's waiting for."
    - show: "Move the data closer"
      say: "And the fix is usually to move the data closer, or fetch it fewer times, not to buy a faster processor."
    - show: "What's it waiting for?"
      say: "Next time an app makes you wait, guess where the onions are. You'll be right more often than you think."
---
## Why

When you click "run", where does your program actually live, and why does it sometimes take a second and sometimes a millisecond? Almost every performance problem you'll ever fix comes back to one picture: the CPU can work far faster than data can be brought to it.

```guess
q: "If one step of the processor took a second, how long would fetching something from an SSD take?"
options:
  - "A few seconds"
  - "About a day or more"
  - "An hour"
answer: 1
why: "The processor spends most of its time waiting for data. That's why caches and indexes help so much."
```

## What

A computer has three main parts you need to understand:

- **CPU (processor):** does the actual work, billions of tiny steps per second (add, compare, jump).
- **Memory (RAM):** a large, fast workspace that holds the programs and data in use *right now*. It's wiped when power goes off.
- **Disk (SSD or hard drive):** permanent storage. Much bigger, much slower.

The key fact is the **speed gap** between them. Rough, rounded numbers that engineers memorise:

| Where the data is | Time to fetch (roughly) | If 1 CPU step were 1 second |
|---|---|---|
| CPU cache | ~1 nanosecond | a few seconds |
| RAM | ~100 ns | a few minutes |
| SSD | ~100,000 ns (0.1 ms) | about a day |
| Network, another city | ~30,000,000 ns (30 ms) | about a year |

## How

Because of this gap, a computer arranges itself like a kitchen. Things you use constantly sit on the counter (cache), things you use today are in the fridge (RAM), and the rest is in the storeroom (disk). Going to the storeroom for every ingredient makes even the best chef slow.

As an engineer you will use this idea everywhere, under different names:

- **Caching:** keep a copy of hot data in a faster place (memory instead of disk, a nearby server instead of a far one).
- **Indexes** in a database: a small, sorted structure that avoids reading the whole table from disk.
- **CDNs:** copies of images and files in servers near the user, so the request doesn't cross the world.

When something is slow, ask first: *where is the data, and how many times are we going to fetch it?*

## Gotcha

More RAM does not make a program faster by itself. It helps only if the program was waiting on the disk because the data didn't fit in memory. Always find out what the program is waiting *for* before buying hardware.
