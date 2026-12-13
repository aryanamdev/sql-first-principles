---
title: Did our release break payments on Tuesday?
from: { name: Arjun Rao, role: CTO }
free: true
brief: |
  Merchants are complaining that payments failed a lot on Tuesday evening (20 Feb, Cashback Tuesday). We shipped a release that afternoon. Should I roll it back?
frame:
  kind: frame
  prompt: |
    A release would break payments for **everyone**. What split tells you fastest whether it's us or something outside?
  choices:
    - text: Success rate by merchant
      why: Merchants share our code, so a release bug hits them all; but merchants also share banks. Merchant splits mix both causes.
    - text: "Success rate by the **payer's bank**, for that evening"
      correct: true
      why: |
        If every bank's customers fail, it's likely us. If one bank's customers fail and the rest are normal, it's that bank. One split separates the two causes.
    - text: Total number of failed payments that day
      why: Cashback Tuesday brought extra traffic; more payments means more failures even at a normal rate.
    - text: Average payment amount
      why: Amount doesn't explain technical failures.
  takeaway: |
    To tell "our fault" from "theirs", split by the **dependency** that could fail (here: the payer's bank).
task:
  prompt: |
    For payment attempts on 20 Feb 2024 between 7 pm and 10 pm India time: per payer bank, the number of attempts and the success rate as a percentage (1 decimal).

    Columns: `bank` (bank name), `attempts`, `success_pct`, sorted by bank.
  solution: |
    SELECT b.name AS bank, count(*) AS attempts,
           round(100.0 * count(*) FILTER (WHERE p.status = 'success') / count(*), 1) AS success_pct
    FROM payments p
    JOIN payers y ON y.id = p.payer_id
    JOIN banks b ON b.code = y.bank_code
    WHERE p.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-20 19:00'
      AND p.created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-02-20 22:00'
    GROUP BY b.name
    ORDER BY b.name;
  ordered: true
  hints:
    - "The bank is on the payer: payments → payers → banks."
    - "Filter on India time: `created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-20 19:00' AND … < '2024-02-20 22:00'`."
review:
  kind: ai
  prompt: |
    The AI assistant compared the evening's overall success rate (79.7%) with normal evenings (92.2%) and concluded: *"A 12-point drop right after the release. Roll it back."*
  sql: |
    SELECT round(100.0 * count(*) FILTER (WHERE status = 'success') / count(*), 1) AS success_pct
    FROM payments
    WHERE created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-20 19:00'
      AND created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-02-20 22:00';
  choices:
    - text: The comparison should use the median, not a percentage.
      why: A success rate is the right measure; the problem is what it lumps together.
    - text: "It assumed **timing means cause**. Split by bank: Ganga Bank's customers failed 7 times in 10; every other bank was normal. A release bug would hit all banks."
      correct: true
      sql: |
        SELECT y.bank_code, round(100.0 * count(*) FILTER (WHERE p.status = 'success') / count(*), 1) AS success_pct
        FROM payments p JOIN payers y ON y.id = p.payer_id
        WHERE p.created_at AT TIME ZONE 'Asia/Kolkata' >= '2024-02-20 19:00'
          AND p.created_at AT TIME ZONE 'Asia/Kolkata' <  '2024-02-20 22:00'
        GROUP BY 1 ORDER BY 2;
      rows: 5
      why: |
        Rolling back would cost a day of engineering and fix nothing. The failures carry `BANK_DOWN` codes from one bank. "It happened after X" is a reason to check X, not proof.
    - text: The time window should be in UTC.
      why: The merchants' complaint is about the evening in India; India time is right.
  takeaway: |
    **After is not because.** Before blaming the latest change, check whether the failure is everywhere or in one dependency.
memo:
  prompt: |
    Reply to Arjun: roll back or not, and what to do instead.
  rubric:
    - Answers roll back yes or no in the first line.
    - Gives the failing bank's success rate vs the others.
    - Says what this means for the release.
    - Suggests a concrete action for merchants or for next time.
  sample: |
    **Don't roll back.** The release isn't the cause. Between 7 and 10 pm, Ganga Bank's customers succeeded only 30.6% of the time; every other bank was between 91% and 100%, as on a normal evening. Ganga's failures carry the `BANK_DOWN` code.

    **For merchants:** send a short note that a partner bank had an outage, not Paywise.

    **For next time:** alert when one bank's success rate drops below 80% for 15 minutes, and show its customers a "try another UPI app or bank" message.
---
Tables: `payments` (one row per attempt), `payers` (bank_code), `banks`.
