---
title: Caching
module: 1
minutes: 9
keyidea:
  - A **cache** keeps a copy of data in a faster place so repeated requests skip the slow work.
  - It works because real traffic is skewed. A small set of **hot** items gets most of the requests.
  - The hard part is **staleness**. Decide how old a copy may be (TTL) and how it gets updated or removed (invalidation).
reasoning:
  - kind: tool
    prompt: |
      A restaurant's menu is read **200,000 times a day** but changes **twice a day**. Every read currently runs three database queries. What should you do?
    choices:
      - text: "Add more database replicas until it's fast."
        why: That works but costs a lot to repeat the same work 200,000 times. The data barely changes.
      - text: "Cache the built menu (in memory or Redis) with a short expiry, and clear it whenever the restaurant edits the menu."
        correct: true
        why: |
          The read-to-write ratio is about 100,000 to 1, the perfect case for caching. Almost every request becomes a fast memory lookup. Clearing the cache on edit (invalidation) means customers see changes immediately; the expiry (TTL) is a safety net.
      - text: "Store the menu in the browser forever."
        why: Then customers would never see price changes. Caching needs a plan for updates.
    takeaway: |
      Cache data that is read far more often than it changes, and decide up front how a stale copy gets replaced.
  - kind: bug
    prompt: |
      After adding a cache, a user changes their delivery address but the app keeps showing the old one for up to an hour. What happened?
    choices:
      - text: "The database didn't save the new address."
        why: It did. The cache is still serving the copy it made before the change.
      - text: "The cache entry has a one-hour expiry and nothing clears it when the address changes."
        correct: true
        why: |
          The fix is to **invalidate** (delete) the cached entry when the address is written, or to write the new value to the cache at the same time. User-specific data that people expect to update instantly needs invalidation, not just a timer.
      - text: "Caches always show old data, so remove it."
        why: Caches show old data only if you let them. Invalidation solves this.
    takeaway: |
      Every cache needs an answer to: "when this data changes, how does the copy find out?"
video:
  why:
    - show: "Your mother's phone number"
      say: "What's seven times eight? You didn't calculate that. You remembered it. Now, what's seventeen times twenty three? That one you'd have to work out. Remembering is a cache. And it's a lot quicker."
    - show: "The fastest work"
      say: "The fastest work is work you don't do. If a thousand people ask for the same menu, building it a thousand times is waste."
  how:
    - show: "Keep a copy close"
      say: "A cache keeps a copy of the result in a faster place, usually memory. Next time, check the cache first. Only on a miss do you go to the database."
      code: |
        value = cache.get(key)
        if missing:
            value = db.query(...)
            cache.set(key, value, ttl=300)
    - show: "Traffic is skewed"
      say: "It works because traffic is skewed. A few popular items get most of the requests. Cache those, and most requests become fast."
    - show: "Staleness is the hard part"
      say: "The hard part is staleness. An expiry time limits how old a copy can get. And when the real data changes, you delete the copy. Forget that, and users see their old address for an hour."
    - show: "When the crowd arrives together"
      say: "One thing to watch for. A popular copy expires, and in that same second a thousand people ask for it. All of them miss, and all of them run to the database at once. So let one person go and fetch it, while the others wait."
  recap:
    - show: "Read often, change rarely"
      say: "Cache what is read far more often than it changes."
    - show: "Plan for change"
      say: "And every cache needs an answer to one question. When the data changes, how does the copy find out?"
    - show: "Ask how old is okay"
      say: "The most useful question here isn't technical. It's, how old can this be before somebody minds? For a menu, five minutes. For a bank balance, not at all."
---
## Why

The fastest work is work you don't do. If a thousand users ask for the same menu, building it a thousand times is waste. Remember the speed gap from Foundations: memory is hundreds of times faster than disk, and a nearby server is much faster than a far one. Caching uses that gap.

```guess
q: "A menu is read 200,000 times a day and changes twice. How much can a cache save?"
options:
  - "About half of the database work"
  - "Almost all of it"
  - "Nothing, menus change"
answer: 1
why: "Nearly every read gets the same answer. You just need a plan for the two changes."
```

## What

A **cache** stores the result of slow work (a database query, an API call, a rendered page) in a faster place, so the next request can reuse it.

Caches exist at every layer:

- **Browser cache:** the user's device keeps images and scripts.
- **CDN:** servers near users keep static files.
- **Application cache:** an in-memory store like **Redis** or Memcached keeps query results.
- **Database cache:** the database keeps hot data in memory.

Caching works because traffic is **skewed**: a few items (today's top products, popular restaurants) get most of the requests. Cache those and most requests get fast.

## How

The most common pattern is **cache-aside**:

```
value = cache.get(key)
if value is missing:            # a "cache miss"
    value = database.query(...)
    cache.set(key, value, ttl=300)  # keep it for 5 minutes
return value
```

Two decisions make or break a cache:

1. **Expiry (TTL):** how long a copy may live. Short TTL → fresher data, more database load. Long TTL → less load, staler data.
2. **Invalidation:** removing or updating the copy when the real data changes. More accurate than a TTL, but you must remember to do it everywhere the data is written.

Measure the **hit rate**: the share of requests answered by the cache. A 95% hit rate means the database sees only 1 in 20 requests.

## Gotcha

Watch out for the **thundering herd**: a popular key expires, and thousands of requests miss at the same instant and all hit the database together. Fixes include letting only one request rebuild the value while others wait, or refreshing hot keys before they expire.
