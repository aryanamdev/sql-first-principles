---
title: Everything is bits
module: 1
minutes: 9
keyidea:
  - A computer stores everything as **bits**, 0s and 1s, because a circuit can reliably tell two states apart.
  - '**8 bits = 1 byte.** n bits can represent 2ⁿ different values.'
  - Numbers, text, images and video are just **agreements** about how to read bits (encodings like UTF-8).
  - Limited bits mean limited precision. 0.1 + 0.2 is not exactly 0.3 in most languages.
reasoning:
  - kind: concept
    prompt: |
      A game stores a player's coin count in **one byte**. A player with 255 coins earns 1 more. What happens?
    choices:
      - text: "The count becomes 256."
        why: One byte has 8 bits, so it can only hold 2⁸ = 256 different values, 0 to 255. There is no room for 256.
      - text: "The count wraps around to 0."
        correct: true
        why: |
          255 is 11111111 in binary. Adding 1 gives 100000000, which needs 9 bits. The 9th bit doesn't fit, so only 00000000 is kept. This is called **overflow**, and it has caused real bugs, from games to rockets.
      - text: "The computer automatically uses a bigger box."
        why: Some languages do this for you (Python integers grow), but the byte itself cannot. Someone has to choose a bigger type.
    takeaway: |
      Every stored value has a size, and the size sets a limit. Engineers choose sizes on purpose: an `int` for counts, exact decimals for money.
  - kind: better
    prompt: |
      You are storing rupee amounts like ₹199.90 for a payments app. Which is safer?
    choices:
      - text: "Store them as floating-point numbers (like 199.9)."
        why: Floats are stored in binary and can't hold most decimals exactly. Tiny errors add up across millions of payments.
      - text: "Store them as whole paise (19990) in an integer, or use an exact decimal type."
        correct: true
        why: |
          Integers are exact. ₹199.90 is exactly 19,990 paise. This is why payment companies, including Razorpay, use the smallest unit of the currency.
    takeaway: |
      Never store money in floating point. Use integers in the smallest unit, or an exact decimal type.
---
## Why

Why do computers use 0 and 1 instead of the ten digits we use? Because a computer is made of billions of tiny switches (transistors), and a switch is most reliable when it only has to tell **two** states apart: on or off, high voltage or low. Ten different voltage levels would be easy to confuse; two are almost impossible to confuse.

So everything a computer does, every photo, song, message and bank balance, is built from that one reliable distinction.

## What

- A **bit** is one 0 or 1.
- A **byte** is 8 bits. It is the unit memory and files are measured in.
- With **n bits** you can represent **2ⁿ** different values. One byte: 256 values (0 to 255). Four bytes (32 bits): about 4.3 billion.

Bits mean nothing on their own. **An encoding is an agreement about what bits mean**:

| Bits | Read as a number | Read as text (ASCII/UTF-8) |
|---|---|---|
| 01000001 | 65 | A |
| 01100001 | 97 | a |

Text uses **UTF-8**, which can encode every script, including Hindi (अ), Tamil and emoji, using 1 to 4 bytes per character. Images store a colour for each pixel. Video stores images many times a second, compressed.

## How

Counting in binary works exactly like counting in decimal, just with two digits. Each position is worth double the one to its right:

```
128  64  32  16   8   4   2   1
  0   0   0   0   1   1   0   1   = 8 + 4 + 1 = 13
```

Two consequences you will meet as an engineer:

1. **Overflow.** A value that needs more bits than its box has wraps around or breaks. Choose types large enough for the future, not just today.
2. **Precision.** Fractions like 0.1 can't be written exactly in binary (just like 1/3 can't be written exactly in decimal). So `0.1 + 0.2` gives `0.30000000000000004` in JavaScript and Python. That's fine for physics, and wrong for money.

## Gotcha

"Text" is not one thing. A file that looks fine on your laptop can show `à¤…` garbage on a server if one side reads it as UTF-8 and the other doesn't. When text looks broken, the first question is always: which encoding?
