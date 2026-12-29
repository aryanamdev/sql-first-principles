---
title: "Files that lie: CSV, Excel and JSON"
module: 2
minutes: 12
keyidea:
  - "Look at the raw text first: **separator, encoding, decimal comma, date format**."
  - "Ids, phone numbers and PIN codes are **text**. As numbers they lose their leading zeros."
  - "Count rows and check totals **right after loading**, before you do anything else."
code:
  - title: "load a messy file"
    prompt: |
      `text` is a CSV file with semicolons. Use `csv.DictReader` to write `load(text)`, which returns `(rows, bad)`:

      - `rows`: dicts with `pin` (text, unchanged) and `amount` (a number). `"1.250,50"` means 1250.5.
      - `bad`: the numbers of the lines whose amount can't be read. The header is line 1.
      - Leave out the line that begins with `TOTAL`. It's neither a row nor bad.
    starter: |
      import csv, io

      text = """pin;amount
      011001;1.250,50
      400001;80
      411038;n/a
      TOTAL;1330,50
      """

      def load(text):
          rows, bad = [], []
          for line in csv.DictReader(io.StringIO(text)):
              rows.append(line)
          return rows, bad

      print(load(text))
    solution: |
      import csv, io

      text = """pin;amount
      011001;1.250,50
      400001;80
      411038;n/a
      TOTAL;1330,50
      """

      def load(text):
          rows, bad = [], []
          for n, line in enumerate(csv.DictReader(io.StringIO(text), delimiter=";"), start=2):
              if line["pin"] == "TOTAL":
                  continue
              try:
                  amount = float(line["amount"].replace(".", "").replace(",", "."))
              except ValueError:
                  bad.append(n)
                  continue
              rows.append({"pin": line["pin"], "amount": amount})
          return rows, bad

      print(load(text))
    tests: |
      rows, bad = load(text)
      assert rows and "pin" in rows[0], "The columns are separated by semicolons: delimiter=';'."
      assert rows[0]["pin"] == "011001", "Keep the PIN code as text, with its zero."
      assert rows[0]["amount"] == 1250.5, "'1.250,50' is 1250.5: remove the dots, then turn the comma into a dot."
      assert bad == [4], "The unreadable amount is in line 4 of the file (the header is line 1)."
      assert len(rows) == 2, "Two good rows remain. TOTAL isn't a row."
      assert sum(r["amount"] for r in rows) == 1330.5, "Your rows should add up to the file's own total."
    hints:
      - "`csv.DictReader(io.StringIO(text), delimiter=\";\")`"
      - "`enumerate(reader, start=2)` gives you the line number in the file."
      - "Put only the conversion inside `try`, and catch `ValueError`."
reasoning:
  - kind: bug
    prompt: "A sales file from a partner gives exactly twice the expected revenue. Every row looks right. What do you check first?"
    choices:
      - text: "The exchange rate."
        why: "It would hardly be exactly 2."
      - text: "Whether the last line is a total that was added up as well."
        correct: true
        why: "The sum of all rows plus a total row is exactly double. Remove it, and use it to check your own sum."
      - text: "Whether customers bought twice."
        why: "That wouldn't give exactly double."
    takeaway: "Look at the raw file, load ids as text, count at the door."
video:
  why:
    - show: "A parcel with no label"
      say: "Somebody sends you a file. It's called final, final two, use this one. You open it, and it looks fine. And that's the dangerous moment. Because a file can load without a single complaint, and be completely wrong."
  how:
    - show: "Look at it naked"
      say: "Before you load it, look at the raw text. The first five lines, in a plain editor. Are there commas in between, or semicolons? Are the odd letters right? Is that a comma for thousands, or for decimals? In parts of Europe, one comma five means one and a half."
      points: ["Separator: , or", "or tab", "Letters: UTF-8 or something older", "1,5: one and a half?", "03/04: March or April?"]
    - show: "The zero that disappeared"
      say: "Then the most famous victim. The PIN code. Zero one, one zero, zero one. The computer says, oh, a number, and throws the zero away. Same with phone numbers, and product codes. If you'd never add two of them together, it isn't a number. Tell it that it's text."
      code: |
        pd.read_csv("shops.csv", dtype={"pin": str, "phone": str})
    - show: "Boxes inside boxes"
      say: "And JSON's different again. It isn't a table. It's boxes inside boxes. One order, with a customer inside, and a list of items inside that. So you've got to decide, what's one row? An order, or an item? That's the same question as in group by. It never goes away."
    - show: "Count at the door"
      say: "And right after loading, count. How many rows? How many did they say they'd sent? What's the total? If those match, you can relax. If they don't, you've saved yourself a very embarrassing meeting."
  recap:
    - show: "Keep the original"
      say: "One last thing. Never save over the file that you were given. Keep it as it came. One day, somebody's going to ask, was it like that when we got it?"
---
## Why

Files rarely break loudly. They load, and a column is empty, shifted or wrongly converted. Ten minutes at the start save you days of searching later.

```guess
q: "You load a customer list, and the PIN code 011001 turns into 11001. What's the best fix?"
options:
  - "Add the zero back later"
  - "Load the column as text"
  - "Ask for a new file"
answer: 1
why: "Text keeps what's in the file. Repairing later is guesswork, because you can't always tell which codes lost a zero."
```

## What

| Trap | What you see | What helps |
|---|---|---|
| Wrong separator | One single, wide column | `sep=";"` |
| Wrong encoding | `Ã©` instead of `é` | `encoding="utf-8"`, or `"cp1252"` for older Windows files |
| Ids as numbers | Lost zeros, `4.12E+11` | `dtype={"id": str}` |
| Text in a number column | The whole column is text | `pd.to_numeric(..., errors="coerce")`, then count the gaps |
| Several headers, notes on top | `Unnamed: 3` | `skiprows=`, `header=` |
| Total row at the end | Every sum is doubled | Remove it, and use it as a check |

Excel files also hide things: other sheets, hidden rows, dates that are really numbers. Use `pd.read_excel(path, sheet_name=None)` to see every sheet.

## How

**Nested JSON into rows:** one row per item.

```python
rows = [
    {"order_id": o["id"], "city": o["customer"].get("city"), "sku": i["sku"], "qty": i["qty"]}
    for o in orders
    for i in o["items"]
]
```

An order without items disappears here. Is that what you want?

**At the door:**

```python
assert len(df) == expected_rows
assert df["order_id"].is_unique
print(df.dtypes, df.isna().mean().round(2))
```

## Gotcha

`errors="coerce"` turns everything unreadable into a gap, silently. Always count how many there were before and after. If 30% of a column vanishes, the format was different from what you thought.
