---
title: "Identity: passwords, sessions and OAuth"
module: 3
minutes: 10
keyidea:
  - "Assume the password table **will** leak. Slow salted hashes, a second factor and passkeys limit the damage."
  - "Sessions need care all their life: **new id at login**, expiry, and real logout on the server."
  - "**OAuth** lets an app act for you with limited permission, without your password. **OpenID Connect** adds \"who is this?\"."
reasoning:
  - kind: better
    prompt: "A site sends password reset links like `/reset?user=812`. What's wrong, and what should it do?"
    choices:
      - text: "Nothing, because the link only goes to the owner's email."
        why: "Anyone can type the address with another user's number."
      - text: "Use a long random token, stored hashed, valid once and for a short time."
        correct: true
        why: "The link itself is the proof of identity, so it has to be impossible to guess and quickly useless."
      - text: "Ask a security question as well."
        why: "Answers like a mother's maiden name are often easy to find. It doesn't repair the guessable link."
    takeaway: "Every way back into an account has to be as strong as the front door."
video:
  why:
    - show: "The same key for everything"
      say: "Imagine a single key that opens your house, your car, your office and your locker. Very convenient. And one day you leave it on a bus. That's what most people do with passwords. So when a small forum gets hacked, somebody tries those passwords at the bank. And lots of them work."
  how:
    - show: "Plan for the bad day"
      say: "So you have to imagine the bad day. One morning, your user table's on the internet. What can people do with it? If the passwords were blended slowly, with salt, then not very much. If they were stored as they are, you've handed over your users' whole lives."
      points: ["Plain text: everything lost", "Fast hash: many cracked quickly", "Slow and salted: far harder to use"]
    - show: "Something you have"
      say: "Next, ask for a second thing. Something you know, and something you have, like your phone. Then a stolen password isn't enough. Better still are passkeys. There's nothing to type, so there's nothing to steal, and they simply won't work on a fake website."
      points: ["Password: something you know", "Code or key: something you have", "Passkey: nothing to type"]
    - show: "After the door"
      say: "Then, once they're in, look after the session. Give them a fresh number when they log in, not the one they had before. Let it run out. And when they press log out, really cancel it on the server. Lots of sites just delete the cookie, and leave the door open."
      points: ["New id at login", "Expires", "Log out cancels it on the server", "Change password: end the others"]
    - show: "Sign in with, how does that work?"
      say: "Now, you've pressed those buttons. Continue with Google. How does that work? The bad old way was, give me your email password, and I'll have a look. Terrifying. This is more like a valet key. It starts the car, but it doesn't open the glove box."
    - show: "Step by step"
      say: "So the app sends you over to Google. You log in there, and only there. Google asks, this app would like to see your name and email, all right? You say yes. Google sends you back with a small one time code, and the app swaps that for a key. It never saw your password."
      points: ["App sends you to Google", "You log in there and say yes", "Back with a one-time code", "App swaps the code for a token"]
  recap:
    - show: "Forgot password is a login"
      say: "And here's a door that people forget. The forgot password link is another way in. If that's weak, nothing else matters. So make the link random, make it work once, and let it die within the hour."
    - show: "Do one thing tonight"
      say: "You know what's coming. Go and turn on the second factor for your own email tonight. Because whoever has your email, can reset everything else."
---
## Why

People reuse passwords, and lists of leaked ones are traded and tried on other sites automatically (**credential stuffing**). Identity has to hold up even when passwords don't.

```guess
q: "\"Continue with Google\": does the app see your Google password?"
options:
  - "Yes, but only for a moment"
  - "No, you type it only at Google"
  - "Yes, encrypted"
answer: 1
why: "Google confirms who you are and gives the app a limited key. That's the whole idea of OAuth."
```

## What

| Factor | Example | Weakness |
|---|---|---|
| Password | Something you know | Reused, guessed, phished |
| SMS code | Something you have | SIM swaps, phishing |
| Authenticator app | Something you have | Can be phished in real time |
| **Passkey** | Key pair on your device | Tied to the real domain, so it resists phishing |

## How

**Passwords:** allow long ones, check them against known leaked lists, don't force changes on a schedule, and don't demand odd symbol rules. This is current NIST guidance.

**Sessions**

1. Make a new random id at login. Reusing the old one allows **session fixation**.
2. Set an idle limit and an absolute limit.
3. Log out by deleting the session on the server.
4. End other sessions when the password changes.

**JWT traps:** accepting any algorithm the token names, never checking `exp` or `aud`, lifetimes of weeks, and keeping them in `localStorage`, where any injected script can read them.

**OAuth 2 with the authorization code flow and PKCE**

```
1. app → provider     /authorize?client_id&scope=email&state=xyz&code_challenge=...
2. you log in and approve on the provider's page
3. provider → app     redirect with ?code=abc&state=xyz
4. app → provider     code + code_verifier  →  access token (and an ID token with OpenID Connect)
```

`state` ties the reply to your session. **PKCE** makes a stolen code useless. Register exact redirect addresses.

## Gotcha

An access token says what an app **may do**, not who is using it. To log someone in, use OpenID Connect's **ID token**, and check its issuer, audience and expiry.
