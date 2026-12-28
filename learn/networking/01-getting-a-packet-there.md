---
title: "Getting a packet there"
module: 0
minutes: 10
keyidea:
  - "Data travels in small **packets**, each addressed with an **IP address** and passed from router to router."
  - "**TCP** gives you an ordered, reliable stream. **UDP** gives you speed with no promises."
  - "A **port** says which program on the machine the packet is for."
reasoning:
  - kind: bug
    prompt: "Your app can't reach the database. The error is \"connection refused\", and it comes back instantly. What is most likely?"
    choices:
      - text: "A firewall is silently dropping packets."
        why: "That usually looks like a long wait and then a timeout, because nobody answers."
      - text: "The machine is reachable, but nothing is listening on that port: the database is stopped or uses another port."
        correct: true
        why: "An instant \"refused\" is a reply. The network works, so look at the database process and its port."
      - text: "DNS is not working."
        why: "Then you'd get \"host not found\", before any connection was tried."
    takeaway: "Refused means somebody answered no. A timeout means nobody answered."
video:
  why:
    - show: "A book sent on postcards"
      say: "Suppose you had to send somebody a whole book, but you're only allowed postcards. You'd tear it into pages, number each one, write the address on every card, and post them all. Some would take the train, some would go by road. One might get lost. And your friend would put them back in order. That's the internet."
  how:
    - show: "Every machine has an address"
      say: "Those cards are called packets, and the address is an IP address. It isn't tied to a person, or even to a laptop. It's more like the address of the place you're sitting in now. Go to a cafe, and you've got a different one."
      points: ["142.250.70.46", "4 numbers, 0 to 255", "IPv6: far longer, because we ran out"]
    - show: "Nobody knows the whole way"
      say: "And here's the part I find beautiful. No single machine knows the whole route. Each router only knows, for that part of the world, hand it to her. And she knows the next bit. Like asking for directions in a village. And it works, billions of times a second."
    - show: "Which door?"
      say: "When it arrives at the right building, which door? That's the port. The web server listens at door four four three. The database at another. So an address and a port together say, this machine, and that program."
      points: ["443: secure web", "22: remote login", "5432: Postgres"]
    - show: "The careful one"
      say: "Now, about those lost cards. TCP is the careful one. It numbers everything, and waits to hear, got it. If it doesn't hear back, it sends that card again. Before it starts, both sides say hello, just to be sure."
      points: ["Hello?", "Hello, I hear you", "Good, let's begin", "Lost one? Send it again"]
    - show: "The quick one"
      say: "And UDP is the quick one. It throws the cards, and never looks back. Why would you want that? Think of a video call. If a word gets lost, you don't want it to arrive three seconds late. You'd rather it carried on."
  recap:
    - show: "What would you rather lose?"
      say: "So the question is always, what would you rather lose? Time, or a piece of it? A bank payment, a web page, a file? Be careful. A game, a call, live cricket? Be quick."
    - show: "See it for yourself"
      say: "Open a terminal and type, trace route, and then the name of a website. You'll see all the villages it passed through on the way."
---
## Why

"The app can't reach the server" can mean ten different things. If you know the layers, you can find out which one: no route, a closed port, or packets getting lost.

```guess
q: "A connection attempt fails **immediately** with \"connection refused\". What do you know?"
options:
  - "The machine answered, but nothing is listening on that port"
  - "The machine doesn't exist"
  - "Your internet is down"
answer: 0
why: "A refusal is an answer. If nobody were there, you'd wait and get a timeout."
```

## What

| Layer | Job | Example |
|---|---|---|
| Application | What the message means | HTTP, DNS |
| Transport | Which program, how reliably | TCP, UDP |
| Internet | Which machine, which route | IP |
| Link | The next physical hop | Wi-Fi, Ethernet |

- **IP address:** IPv4 has 32 bits (about 4.3 billion addresses), IPv6 has 128. Homes and offices usually share one public address through **NAT**, using private ones like `192.168.1.5` inside.
- **Router:** compares the destination with its table and passes the packet to the next hop.
- **Port:** 0 to 65535.

| | TCP | UDP |
|---|---|---|
| Set-up | Three-way handshake | None |
| Lost data | Sent again | Gone, unless the app handles it |
| Order | Kept | Not promised |
| Used by | HTTP/1.1, HTTP/2, databases, email | Calls, games, DNS, HTTP/3 (through QUIC) |

## How

A TCP connection:

```
client → server   SYN
server → client   SYN-ACK
client → server   ACK          one round trip, now data can flow
```

TCP starts slowly and speeds up while acknowledgements keep arriving. When packets are lost, it slows down (**congestion control**). That is why one long connection beats many short ones.

First steps when something can't connect:

1. `ping host`: does the machine answer? (Some block ping on purpose.)
2. `traceroute host`: how far do packets get?
3. `nc -vz host 5432`: is the port open?

**"Connection refused"** means the machine answered, but nothing listens on that port. **"Timed out"** usually means a firewall dropped the packet or the address is wrong.

## Gotcha

TCP delivers a **stream of bytes**, not messages. If you send "hello" and "world", the other side may read "hellowor" and then "ld". Protocols mark where a message ends with a length or a separator.
