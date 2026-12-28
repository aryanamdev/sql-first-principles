---
title: "Who are you, and what may you do?"
module: 2
minutes: 10
keyidea:
  - "**Authentication** proves who you are. **Authorisation** decides what you may do. Check the second on every request."
  - "**Sessions** are easy to cancel. **Self-contained tokens** are easy to scale and hard to cancel. Keep them short-lived."
  - "Store passwords only as slow, salted **hashes** (Argon2id, scrypt or bcrypt). Never encrypt them, never log them."
reasoning:
  - kind: bug
    prompt: "`GET /api/invoices/81` requires login and returns the invoice. A user changes 81 to 82 and sees another company's invoice. What was missing?"
    choices:
      - text: "Stronger password hashing."
        why: "The user logged in properly. Identity was never the problem."
      - text: "An authorisation check that the invoice belongs to the caller."
        correct: true
        why: "Being logged in proves who you are, not that you may see this record. Put the owner in the query."
      - text: "Random ids instead of numbers."
        why: "It makes guessing harder, but ids leak through links and logs. It isn't a permission check."
    takeaway: "Logged in is not the same as allowed."
video:
  why:
    - show: "The hotel desk"
      say: "You arrive at a hotel. At the desk they check your passport. That's who you are. Then they give you a card, and it opens your room and the gym, but not anybody else's room. That's what you may do. Two different questions. Mix them up, and strangers will walk into your room."
  how:
    - show: "Two kinds of cards"
      say: "So after someone logs in, what do you give them? One way is a cloakroom ticket. The number means nothing on its own. The server looks it up each time. That's a session. If you want to throw someone out, you just tear up your half."
      points: ["Session: a random number", "Server looks it up each time", "Cancel it at once"]
    - show: "The signed letter"
      say: "The other way is a signed letter. It says, this is Priya, she's an editor, good until three o'clock. Any server can read it and check the signature, without asking anyone. That's a token, usually a JWT. Very handy. But what if Priya's fired at two?"
      points: ["Token: carries its own facts", "Any server can check it", "Can't easily be cancelled", "So make it expire soon"]
    - show: "How to keep a password"
      say: "Now, passwords. How do you store them? You don't. Not even locked away, because anything with a key can be opened. You put it through a blender. You can't turn a smoothie back into fruit. When she logs in, you blend what she typed, and see if the two smoothies match."
    - show: "Add a pinch of something different"
      say: "But if two people have the same password, they'd have the same smoothie, and a thief would notice. So add a pinch of something different for each person. That's the salt. And use a slow blender, on purpose. You'll wait a quarter of a second. Somebody trying a billion guesses will wait forever."
      points: ["Salt: different for everyone", "Slow on purpose", "Argon2id, scrypt or bcrypt"]
    - show: "Is it hers, though?"
      say: "And here's the mistake that leaks more data than any clever attack. She's logged in. Good. She asks for invoice eighty one. You hand it over. But was it her invoice? Always ask. Not only, who are you, but, is this one yours?"
      code: |
        SELECT * FROM invoices
        WHERE id = 81 AND customer_id = :me
  recap:
    - show: "Try to be someone else"
      say: "So test this yourself, today. Log in as one user, change the number in the address, and see if you get someone else's things. If you do, stop everything and fix it."
    - show: "Don't build it yourself"
      say: "And for logging people in, use something well known. This isn't the place to be original."
---
## Why

Most data leaks through APIs aren't clever hacking. Someone changes an id in a URL and the server never asks whether that record is theirs.

```guess
q: "How should a password be stored?"
options:
  - "Encrypted, so that you can read it if needed"
  - "As a slow, salted hash that nobody can turn back"
  - "In a separate table"
answer: 1
why: "What can be decrypted can be stolen together with its key. You only need to compare, never to read."
```

## What

| | Session | Self-contained token (JWT) |
|---|---|---|
| What the client holds | A random id | Signed facts, readable by anyone |
| Checking | Look it up in a store | Verify the signature |
| Cancelling | Delete it | Hard before it expires |
| Good for | Web apps | Many services, short-lived access |

A common mix: a 10-minute access token plus a long **refresh token** stored on the server, which you can cancel.

**Permissions:** roles (`admin`, `editor`) answer "what kind of thing may they do?". **Ownership** checks answer "to which records?". You need both.

## How

**Passwords**

- Use Argon2id, scrypt or bcrypt through a maintained library. SHA-256 alone is far too fast: attackers can try billions of guesses per second.
- The library creates a random salt per password and stores it inside the hash.
- Tune the cost so one check takes roughly 100 to 500 ms on your server.
- Limit login attempts, and give the same message for "no such user" and "wrong password".

**Where to keep the session in a browser**

```
Set-Cookie: sid=9f2c...; HttpOnly; Secure; SameSite=Lax; Path=/
```

`HttpOnly` keeps scripts from reading it, `Secure` requires HTTPS, and `SameSite` limits cross-site use.

**Check ownership in the query**, not afterwards:

```sql
SELECT * FROM invoices WHERE id = $1 AND customer_id = $2;
```

If nothing comes back, answer `404`. That doesn't even reveal that the invoice exists.

## Gotcha

A JWT is signed, not hidden. Anyone holding it can decode and read it. Never put secrets inside. And always fix the accepted algorithm on the server, instead of trusting the one the token names.
