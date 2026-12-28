---
title: "Case study: design a news feed"
module: 4
minutes: 11
keyidea:
  - A feed can be built **on read** (pull, gather posts when the user opens the app) or **on write** (push, add each new post to followers' feeds right away).
  - Push makes reading fast but is expensive for accounts with millions of followers. Pull is cheap to write but slow to read.
  - Real systems use a **hybrid**. Push for normal accounts, pull for celebrities, then rank and cache.
reasoning:
  - kind: better
    prompt: |
      A college social app uses fan-out on write: every new post is copied into each follower's feed list. A famous alumnus with **2 million followers** posts, and the system falls behind for 20 minutes. What's the fix?
    choices:
      - text: "Buy more servers until 2 million copies finish quickly."
        why: It helps a bit, but every celebrity post would need a burst of millions of writes, and the cost grows with each famous account.
      - text: "Don't fan out for accounts with huge follower counts; merge their recent posts into a feed at read time."
        correct: true
        why: |
          This is the hybrid model. Most users' posts are pushed (cheap, few followers). A handful of very popular accounts are pulled when a follower opens the feed, which is a small number of extra reads instead of millions of writes.
      - text: "Stop showing the alumnus's posts in feeds."
        why: That removes the most interesting content to hide an engineering problem.
    takeaway: |
      Fan-out cost depends on follower count. Treat the rare huge accounts differently.
video:
  why:
    - show: "The notice board and the postman"
      say: "A college can put news up in two ways. Pin it to the board, and everyone walks over to read it. Or have someone slip a copy under every door. Which is better? How many doors have you got?"
    - show: "Every product has a feed"
      say: "Instagram, LinkedIn, even a college notice board. They all have a feed. Designing one teaches the key choice in read-heavy systems: do the work when data is written, or when it's read?"
  how:
    - show: "Pull or push"
      say: "Pull means gathering posts from everyone you follow when you open the app. Cheap to write, slow to read. Push means copying each new post into every follower's feed right away. Fast to read, expensive to write."
    - show: "The celebrity problem"
      say: "Push breaks for famous accounts. One post from someone with two million followers means two million writes, and the whole system falls behind."
    - show: "The hybrid"
      say: "So real systems mix them. Push for normal accounts, pull for the few huge ones, merge at read time, then rank and cache."
    - show: "Nobody's in a hurry"
      say: "And here's the bit that makes it all possible. If your cousin's photo appears ten seconds late, nobody will ever know. Feeds are allowed to be a little behind. Use that. It's a gift."
  recap:
    - show: "Cost follows followers"
      say: "Fan-out cost depends on follower count."
    - show: "Treat the rare giants differently"
      say: "And store post ids in feeds, not copies, so edits and deletes still work."
    - show: "Find the famous one"
      say: "In any system, go looking for the famous user. The biggest customer, the largest group. Design for everybody else, and then handle that one separately."
---
## Why

Every social product has a feed: Instagram, LinkedIn, X, even a college notice app. Designing it teaches the most important trade-off in read-heavy systems: do the work when data is **written**, or when it's **read**?

```guess
q: "A star with 2 million followers posts a photo. What happens if you copy it into every feed at once?"
options:
  - "Nothing special"
  - "2 million writes for one single post"
  - "The photo gets smaller"
answer: 1
why: "For normal accounts that's a good method. For the famous few, you add the post only when somebody opens their feed."
```

## What

**Requirements:**

- Users follow others; the home feed shows recent posts from people they follow, newest or best first.
- Opening the feed must be fast (under ~300 ms).
- New posts appear within seconds, not instantly.

**Estimates:** 10 million daily users, each opening the feed 10 times = **100 million feed reads a day ≈ 1,200/s** (peaks ~10,000/s). Posts: 1 million a day, a tiny write load in comparison. Reads dominate.

## How

**Option 1: fan-out on read (pull).** When you open the feed, fetch recent posts from everyone you follow and merge them. Writing a post is one insert. But reading means querying hundreds of accounts, every time.

**Option 2: fan-out on write (push).** When someone posts, a worker appends the post id to each follower's **feed list** (in Redis or a wide-column store). Reading is one fast lookup. But one post means one write per follower.

**Option 3: hybrid (what real systems do).**

1. Posts are stored once in a posts table.
2. For normal accounts, a **queue** of fan-out jobs pushes the post id into followers' cached feed lists, capped at, say, the latest 800 ids each.
3. For accounts above a follower threshold, skip fan-out. At read time, fetch their recent posts and merge them in.
4. **Rank** the merged list (recency, relationship, engagement), then fetch post details in one batch, mostly from cache.

**Trade-offs to say:** feeds are **eventually consistent** (a new post may take seconds to reach everyone), which is fine here. Inactive users' feeds can be skipped during fan-out and rebuilt when they return, which saves a lot of work.

## Gotcha

Deleting or editing a post has to work after it was fanned out. Feed lists store post **ids**, not copies of the post, and the read path checks whether each post still exists and is visible to this user.
