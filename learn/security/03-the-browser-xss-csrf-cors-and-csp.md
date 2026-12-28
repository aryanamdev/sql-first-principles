---
title: "The browser: XSS, CSRF, CORS and CSP"
module: 2
minutes: 11
keyidea:
  - "**XSS**: someone else's script runs in your page with your user's powers. Escape output for its context, and add a **CSP**."
  - "**CSRF**: another site makes the user's browser send a request with their cookies. Use `SameSite` cookies and tokens."
  - "**CORS** relaxes the browser's rule about reading other sites' responses. It's not a way to protect your server."
reasoning:
  - kind: concept
    prompt: "A developer gets a CORS error calling the company API from a new web app, and wants to reply with whatever origin asks, with credentials allowed. Why is that dangerous?"
    choices:
      - text: "It makes the API slower."
        why: "Speed isn't the issue."
      - text: "Any website could then read the API's responses using a visitor's cookies."
        correct: true
        why: "Browsers hide those responses from other sites on purpose. Allow only the exact origins you own."
      - text: "It isn't, because the API needs a login."
        why: "The visitor **is** logged in, and the browser sends their cookies along."
    takeaway: "CORS decides which other sites may read your users' data. Name them one by one."
video:
  why:
    - show: "A comment that isn't a comment"
      say: "Someone leaves a comment on your site. Nice post! Except that hidden behind it is a small piece of code. And now everyone who opens that page runs it, without knowing. As themselves. With their account."
    - show: "The browser trusts your page"
      say: "Because the browser thinks, well, it came from your page, so you must've meant it. It can't tell your code from a stranger's. That's called cross site scripting. An awful name for, somebody else's words became your code."
  how:
    - show: "Show it, don't run it"
      say: "It's injection again, isn't it? Same cure. Treat what people typed as something to show, never something to run. Modern tools like React do that for you. Until someone uses that function with dangerous in its name. It's called that for a reason."
      points: ["Escape text when showing it", "React does it by default", "Avoid raw HTML", "Clean it with a library if you must"]
    - show: "A guest list for scripts"
      say: "And then a second lock. You can give the browser a guest list. Only run scripts that come from my own site. So even if somebody sneaks one in, the browser looks at the list, and says, sorry, you're not on it. That's a CSP."
      code: |
        Content-Security-Policy: script-src 'self'
    - show: "The forged letter"
      say: "Now a different trick. You're logged in to your bank. In another tab, you open a page with cute cats. And that page quietly sends a form to your bank. Your browser helpfully adds your cookies. And the bank thinks it's you."
      points: ["You're logged in at the bank", "Another site sends the bank a form", "The browser adds your cookies", "The bank thinks it's you"]
    - show: "Don't lend your cookies"
      say: "So tell the browser not to lend out your cookies when a different site is asking. That's the same site setting. And put a secret in your own forms, one that the cat page can't possibly know."
      code: |
        Set-Cookie: sid=...; HttpOnly; Secure; SameSite=Lax
    - show: "The one everybody gets wrong"
      say: "And then there's CORS. You've seen the red error. And you probably turned it off, just to make it go away. Here's what it is. Browsers don't let one site read another site's answers. This is how you say, it's all right, I know her. So never say it to everybody, and especially not with cookies."
  recap:
    - show: "It doesn't guard your server"
      say: "And remember, that's a rule for browsers only. Anyone with a terminal walks right past it. It protects your users. It doesn't protect your server."
    - show: "Try it on your own site"
      say: "On your own project, type a little bold tag into every box you have, and look at the page. If the words come out bold, you've got something to fix this evening."
---
## Why

The browser runs code from many sites side by side, all holding the user's logins. A few rules keep them apart. When a site breaks those rules by accident, someone else can act as your user.

```guess
q: "You turn off a CORS error by allowing every website, with cookies. What have you done?"
options:
  - "Fixed a bug"
  - "Allowed every website to read your logged-in users' data"
  - "Made the site faster"
answer: 1
why: "The error protected your users. Name the exact sites that may read, one by one."
```

## What

| Attack | What happens | Main defence |
|---|---|---|
| **XSS** | An attacker's script runs inside your page | Escape output, avoid raw HTML, CSP |
| **CSRF** | Another site triggers a request with the user's cookies | `SameSite` cookies, CSRF tokens |

**Same-origin policy:** a script may only read responses from its own origin (scheme + host + port). **CORS** headers let a server make exceptions.

## How

**XSS**

- Escape for the **context**: HTML text, an attribute, a URL and a script each need different treatment. Let the framework do it.
- `dangerouslySetInnerHTML`, `innerHTML` and `v-html` switch that protection off. If you have to show user HTML, clean it with a maintained library such as DOMPurify.
- Check links: `javascript:` is a valid URL scheme. Allow only `https:`, `http:` and `mailto:`.
- Add a CSP as the second layer. Avoid `'unsafe-inline'` for scripts.
- `HttpOnly` cookies can't be read by scripts, though a script can still send requests as the user.

**CSRF**

- `SameSite=Lax` stops cookies on cross-site `POST`s in modern browsers.
- Add a token for important actions, and never change data on a `GET`.
- APIs that use an `Authorization` header instead of cookies aren't open to classic CSRF, because browsers don't add that header by themselves.

**CORS**

```
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Credentials: true
```

List exact origins. Copying whatever `Origin` arrives into the reply, together with credentials, lets every site read your users' data.

## Gotcha

A blocked CORS response doesn't mean the request never happened. For simple requests the server has already done the work, and the browser only refuses to show the answer. CORS isn't a defence against CSRF.
