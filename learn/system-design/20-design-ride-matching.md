---
title: "Case study: design ride matching"
module: 4
minutes: 11
keyidea:
  - Matching needs fast **nearby search** over drivers whose locations change every few seconds. A geospatial index (grid cells or geohash) makes "who is near me?" cheap.
  - Hot, fast-changing location data lives **in memory**. Durable trip records live in a database.
  - Assigning a driver must be **atomic**, so two riders can never be matched to the same driver.
reasoning:
  - kind: fast
    prompt: |
      There are 200,000 active drivers sending their location every 4 seconds. To match a rider, the first version computes the distance from the rider to **every** driver. What's the better approach?
    choices:
      - text: "Compute distances for every driver, but on more servers."
        why: That's 200,000 calculations per request, times thousands of requests a second. Adding servers fights the wrong problem.
      - text: "Index drivers by map cell (like a geohash), and only check drivers in the rider's cell and its neighbours."
        correct: true
        why: |
          A grid turns "near me" into "in these few cells". Each lookup touches a few hundred drivers instead of 200,000. Updating a driver's cell every few seconds is a cheap in-memory write.
      - text: "Ask drivers to accept rides in the order they signed up."
        why: That ignores distance, so pickups would be slow and expensive.
    takeaway: |
      For location queries, index space so a search only looks nearby.
video:
  why:
    - show: "Rain, seven in the evening"
      say: "It's raining, it's seven in the evening, and everyone in the city wants an auto at the same moment. You press the button. Somewhere, something has to pick one driver out of thousands, just for you, in about two seconds."
    - show: "Match a request to someone nearby"
      say: "Ride apps, food delivery and quick commerce share one core problem. Match a request to the best nearby worker, in seconds, while everyone keeps moving."
  how:
    - show: "Fifty thousand updates a second"
      say: "Two hundred thousand drivers sending their location every four seconds is fifty thousand writes a second. That data is only useful for a few seconds, so it lives in memory, not a database."
    - show: "Index the map"
      say: "To find nearby drivers, divide the map into cells. Check only the rider's cell and its neighbours, instead of every driver in the city."
      code: |
        rider cell + 8 neighbours
        → a few hundred drivers, not 200,000
    - show: "Assign atomically"
      say: "Assigning a driver must be atomic. Set busy, only if currently available. Otherwise two riders can be matched to the same car."
    - show: "Nearest isn't always nearest"
      say: "And the closest car on the map might be on the other side of a river. So a distance in a straight line is only the first guess. You shortlist a few that way, and then check the real driving time."
  recap:
    - show: "Index space"
      say: "For location queries, index space so a search only looks nearby."
    - show: "Fast data, durable trips"
      say: "And keep fast-changing locations in memory, while trips and payments stay durable and consistent."
    - show: "It's the same puzzle everywhere"
      say: "Once you've seen it here, you'll see it everywhere. Food orders, ambulances, even a teacher picking who answers next. Look nearby, choose one, and make sure nobody else chose the same."
---
## Why

Ride apps, food delivery and quick commerce all share one core problem: match a request to the best nearby worker, in seconds, while everyone moves. It combines high-frequency writes, geographic search and correctness under concurrency.

```guess
q: "How do you find the nearest driver out of 200,000?"
options:
  - "Calculate the distance to all of them"
  - "Divide the map into squares, and look only in the neighbouring ones"
  - "Ask the last driver"
answer: 1
why: "You compare a few dozen instead of 200,000. Then you check the real driving time for the best ones."
```

## What

**Requirements:**

- Drivers send location every ~4 seconds while online.
- A rider requests a ride; the system finds nearby available drivers and offers the ride, best first.
- A driver can be assigned to **only one** ride at a time.
- Matching within a few seconds.

**Estimates:** 200,000 online drivers ÷ 4 s = **50,000 location updates per second**. Ride requests: maybe 2,000 a second at peak. Location writes dominate, and they're only useful for a few seconds.

## How

1. **Location service.** Drivers send `{driver_id, lat, lng}` to gateways. The service stores the latest position **in memory** (for example Redis with geospatial commands), indexed by **cell** (geohash prefixes or a hexagon grid such as H3). Old positions are thrown away, not written to a database.
2. **Matching.** For a request at a point, look up drivers in that cell and its neighbours, filter to available ones, and rank by estimated pickup time (road distance and traffic, not straight-line distance).
3. **Assignment.** Offer the ride to the best driver. Marking the driver as busy must be **atomic**: a compare-and-set ("set busy only if currently available") so two simultaneous requests can't both get the same driver. If the driver declines or times out, offer the next one.
4. **Trips.** Once accepted, the trip becomes a durable record in a relational database (rider, driver, route, fare, payment state), like the payments ledger.
5. **Partition by city.** Matching is local, so each city (or region) can run its own matching cluster. That's a natural shard key.

**Trade-offs to say:** location data is deliberately **not durable** (a lost update is replaced in 4 seconds), which buys enormous write throughput. Trip and payment data is the opposite: durable and consistent.

## Gotcha

Cell boundaries cause misses: a driver 50 metres away can be in the next cell. Always search the rider's cell **and its neighbours**, and widen the search ring if too few drivers are found.
