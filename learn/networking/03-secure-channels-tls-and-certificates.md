---
title: "Secure channels: TLS and certificates"
module: 2
minutes: 9
keyidea:
  - "**TLS** gives three things: nobody can **read** it, nobody can **change** it unnoticed, and you know **who** you're talking to."
  - "Slow **public-key** maths agrees on a secret, then a fast **shared key** encrypts the traffic."
  - "A **certificate** ties a name to a public key and is signed by an authority your device already trusts."
reasoning:
  - kind: concept
    prompt: "A friend says: \"The shopping site had a padlock, so it was safe to type my card number.\" What is the best answer?"
    choices:
      - text: "Right, the padlock means the site has been checked and is safe."
        why: "Nobody checked its honesty. Only control of the name was checked."
      - text: "The padlock means the connection is private and really goes to that name. The name itself could belong to a scammer."
        correct: true
        why: "TLS protects the road, not the destination. Read the domain carefully."
      - text: "Wrong, padlocks are easily faked."
        why: "Faking a certificate for someone else's domain is very hard. Getting a real one for your own look-alike domain is easy."
    takeaway: "Encryption tells you nobody else is listening. It doesn't tell you to trust who you're talking to."
video:
  why:
    - show: "A shouted secret"
      say: "You're in a crowded room, and you have to tell your friend across the room your bank pin. You can only shout. Everybody can hear every word that either of you says. Can you still share a secret? It sounds impossible. It isn't. And your browser did it about a second ago."
  how:
    - show: "Mixing paint"
      say: "Imagine you both start with yellow paint, and everyone can see it. You secretly add a colour, and I secretly add mine. We swap the mixtures, in the open. Then each of us adds our own secret colour again. And now we've got exactly the same shade. Anyone watching can't work it out, because you can't unmix paint."
      points: ["Both start: yellow", "You add your secret, I add mine", "Swap mixtures in public", "Add your own again: same colour"]
    - show: "Then use the quick lock"
      say: "That mixing is slow, so we do it only once, at the beginning. The colour we end up with becomes a shared key, and from then on everything's locked with that. It's very fast."
    - show: "But who are you, really?"
      say: "There's a hole in this, though. You've agreed on a secret with somebody. But with whom? What if a stranger's standing in the middle, pretending to be your bank? You'd have a perfectly private chat, with a thief."
    - show: "Show me your ID"
      say: "So the bank shows an identity card. It's called a certificate. It says, this name goes with this key. And it's been signed by an office that your phone already trusts. Your phone checks the signature, the name, and the date. If anything's off, you get that big red warning."
      points: ["Signed by someone trusted?", "Is it for this exact name?", "Still in date?"]
    - show: "What the padlock doesn't say"
      say: "And be careful with the padlock. It says, nobody's listening, and this really is that website. It doesn't say the website is honest. A thief can have a certificate too, for his own name. So read the name."
      points: ["It means private, and really this name", "It doesn't mean honest"]
  recap:
    - show: "Put a reminder in your calendar"
      say: "One day, some perfectly good website will go down, because nobody renewed its certificate. It's happened to the biggest companies in the world. So let a machine renew yours, and let another machine check it."
    - show: "Click the padlock"
      say: "Go to your bank's website, click next to the address, and have a look at the certificate. Who signed it? Until when? Now you know what all of that's for."
---
## Why

Every hop between you and a server, including the café Wi-Fi, can see your traffic. Without protection it could read passwords or change pages. TLS makes an untrusted network safe to use.

```guess
q: "What does the padlock in the address bar tell you?"
options:
  - "The shop is honest"
  - "The connection is private and really goes to the name shown"
  - "The site has no viruses"
answer: 1
why: "A scammer can have a padlock for their own look-alike name. Read the name, too."
```

## What

- **Confidentiality:** encrypted, so observers see noise.
- **Integrity:** any change is detected.
- **Authentication:** a certificate proves the server owns the name.

Two kinds of encryption work together:

| | Public key | Shared key |
|---|---|---|
| Keys | A public one and a private one | The same key on both sides |
| Speed | Slow | Very fast |
| Used for | Agreeing on a key, proving identity | The actual data |

The paint story is **Diffie-Hellman** key exchange.

## How

The TLS 1.3 handshake, after TCP connects:

```
client → server   hello, the ciphers I know, my half of the key exchange
server → client   my half, my certificate, a signature proving I hold its private key
client            checks the certificate, computes the shared key
client → server   finished, plus the first encrypted request
```

One round trip. TLS 1.2 needed two.

**The chain of trust:** the site's certificate is signed by an **intermediate**, which is signed by a **root** certificate authority already in your device's list.

The browser checks that the chain ends in a trusted root, the name matches, the dates are valid and it hasn't been revoked.

In practice: get free certificates from Let's Encrypt, renew them automatically, redirect HTTP to HTTPS and send the `Strict-Transport-Security` header.

## Gotcha

Many servers fail for some visitors because they send only their own certificate and leave out the intermediate. Some browsers fetch the missing one, but apps and scripts often don't, so "it works in my browser" proves little. Serve the full chain.
