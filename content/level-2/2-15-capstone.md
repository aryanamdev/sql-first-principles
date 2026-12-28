---
level: 2
title: "Capstone: the ZipRide quarterly review"
dataset: rides
capstone: true
example: |
  -- Explore first. Open Schema (top right).
  SELECT * FROM trips LIMIT 5;
exercises:
  - prompt: |
      **Ops:** *"Completion rate per city: completed trips as a percentage of all requests in that city, rounded to 1 decimal. Highest first."* Columns: city, rate.
    solution: |
      SELECT z.city,
             round(100.0 * count(CASE WHEN t.status = 'completed' THEN 1 END) / count(*), 1) AS rate
      FROM trips t
      JOIN surge_zones z ON z.id = t.zone_id
      GROUP BY z.city
      ORDER BY rate DESC;
    ordered: true
    explain: |
      - The city lives on the zone, not the trip: join first.
      - Conditional count over total count. `100.0` makes it decimal division.
      - Riders' `city` column is the wrong source: it's messy and says where riders live, not where trips happened.
  - prompt: |
      **Expansion:** *"Every zone with its completed-trip revenue. Zones with no revenue must show 0. Biggest first, then zone name."* Columns: zone, revenue.
    solution: |
      SELECT z.zone, coalesce(sum(t.fare), 0) AS revenue
      FROM surge_zones z
      LEFT JOIN trips t ON t.zone_id = z.id AND t.status = 'completed'
      GROUP BY z.zone
      ORDER BY revenue DESC, z.zone;
    ordered: true
    explain: |
      - LEFT JOIN keeps HITEC City; the status filter goes in **ON** so it doesn't drop it.
      - `coalesce(sum(…), 0)` turns its NULL into 0.
  - prompt: |
      **Quality:** *"Per vehicle type: number of completed trips and the average rating (2 decimals). Unrated trips still count as trips."* Columns: vehicle, trips, avg_stars.
    solution: |
      SELECT d.vehicle, count(DISTINCT t.id), round(avg(r.stars), 2)
      FROM trips t
      JOIN drivers d ON d.id = t.driver_id
      LEFT JOIN ratings r ON r.trip_id = t.id
      WHERE t.status = 'completed'
      GROUP BY d.vehicle;
    explain: |
      - LEFT JOIN ratings so unrated trips stay in.
      - Some trips have two rating rows (an app bug), so `count(*)` would fan out: `count(DISTINCT t.id)` counts trips once.
      - `avg(r.stars)` ignores the NULLs from unrated trips.
  - prompt: |
      **Growth:** *"Riders who spent more on completed trips than the average rider did. Rider id and total spend, biggest first, then rider id."* (Average over riders who completed at least one trip.)
    solution: |
      SELECT rider_id, sum(fare) AS spend
      FROM trips
      WHERE status = 'completed'
      GROUP BY rider_id
      HAVING sum(fare) > (
        SELECT avg(s) FROM (SELECT sum(fare) AS s FROM trips WHERE status = 'completed' GROUP BY rider_id) AS per_rider
      )
      ORDER BY spend DESC, rider_id;
    ordered: true
    explain: |
      - Spend per rider: GROUP BY + sum.
      - "Average rider" = average of the per-rider sums: a derived table inside a scalar subquery.
      - Compare in HAVING, because the left side is an aggregate.
keyidea:
  - "Find where each fact lives before writing anything: city is on the zone, vehicle on the driver."
  - "Keep-the-zeros pattern: LEFT JOIN + condition in ON + `coalesce(sum(…), 0)`."
  - "Before trusting a count after a join, ask: can this join repeat rows?"
  - "Aggregate of an aggregate means a derived table."
reasoning:
  - kind: concept
    prompt: |
      Ops wants **trip completion rate per city**. Both `riders.city` and `surge_zones.city` exist. Which city should the report use?
    choices:
      - text: "`riders.city`"
        why: |
          That's where the rider lives, and it's free-typed by riders. A Mumbai resident can ride in Delhi.
      - text: "`surge_zones.city`, via the trip's zone"
        correct: true
        why: The question is about where trips **happen**, and the zone is the trip's location. Clean values, correct meaning.
      - text: Either; they're the same.
        why: They describe different things and give different answers.
    takeaway: |
      Before joining, ask which column **means** what the question asks. Similar names can be different facts.
video:
  why:
    - show: "The quarterly review"
      say: "It's the end of the quarter at ZipRide, and four teams need numbers for a deck that goes to the top. This one's on you. And I think you're more ready than you feel."
  how:
    - show: "Where does each fact live?"
      say: "Start by asking where things live. The city isn't on the trip, it's on the zone. The vehicle isn't on the trip either, it's on the driver. Draw it on paper if that helps. I still do."
    - show: "Then guess the row count"
      say: "Before you run a join, guess how many rows should come back. If you expected four thousand and you got four thousand three hundred, stop. Something matched twice, and every total after that will be wrong."
    - show: "Easy answers deserve a second look"
      say: "And if one of these feels too easy, go looking for what you missed. A left join that quietly became an inner one. An average that skipped the blanks."
  recap:
    - show: "Send it like you mean it"
      say: "When you're done, imagine the CFO asking, are you sure? If you can explain how you checked, you're done. If you can't, you're nearly done."
---
## The scenario

It's the end of Q2 at ZipRide. Four teams want numbers for the quarterly review deck. No hints this time: just you, the data and everything from Level 2.


```viz
type: pipeline
title: "how to approach each request"
cols: [stage, what you do]
intro: "The ZipRide quarterly review: no hints, so use the same four moves on every request."
steps:
  - ["Locate facts", "City is on the zone, vehicle on the driver: join to reach them"]
  - ["Keep zeros", "LEFT JOIN, filter in ON, coalesce(sum(x), 0)"]
  - ["Watch fan-out", "Can this join repeat rows? count(DISTINCT id) or aggregate first"]
  - ["Stack steps", "Aggregate of an aggregate means a derived table"]
```

## How to approach each request

1. **Translate**: which tables? what's one output row (a city? a zone? a rider)? which aggregate?
2. **Locate the facts**: open Schema. Which table holds each column you need, and how do they link?
3. **Build up**: join, check the row count, then group, then filter groups, then sort.
4. **Distrust your totals**: could a join have repeated rows? Did an inner join drop a zero?

## Gotcha

Every request hides a Level 2 trap: the wrong source table, a LEFT JOIN undone by WHERE, fan-out from duplicate ratings, or an aggregate of an aggregate. If the answer came easily, check which trap you skipped past.
