---
title: "Agreement: leaders and Raft"
module: 3
minutes: 11
keyidea:
  - "**Consensus** means that several machines agree on one value, even if some fail. A **majority** must say yes."
  - "Two majorities always **overlap**, so two leaders can't both be confirmed in the same term. That's why clusters have 3 or 5 nodes."
  - "**Raft**: elect a leader, the leader copies its log to the others, and an entry is **committed** when a majority has it."
reasoning:
  - kind: concept
    prompt: "A 5-node cluster splits: 2 nodes, including the old leader, on one side and 3 on the other. What happens in Raft?"
    choices:
      - text: "Both sides keep accepting writes and merge later."
        why: "Then there'd be two truths. Raft exists to prevent this."
      - text: "The side with 3 elects a new leader and continues. The old leader can't commit anything, and steps down when it sees the higher term."
        correct: true
        why: "Only one side can hold a majority. Clients of the smaller side get errors or timeouts, not wrong answers."
      - text: "Everything stops until the network is repaired."
        why: "That happens only if no side has a majority."
    takeaway: "If you need more than half to decide, there can never be two decisions."
video:
  why:
    - show: "Where shall we eat?"
      say: "Five friends want to choose a restaurant, by text. Messages arrive late. One person's phone's dead. And someone always answers an old question. How do you ever get to a single place, without half of the group standing outside the wrong one?"
    - show: "Computers have this problem too"
      say: "Computers need to do this constantly. Which one of us is in charge? What was the last thing we agreed on? And if they get it wrong, two machines both think they're the boss, both accept orders, and you've got two different truths."
  how:
    - show: "Three out of five"
      say: "So here's the key idea. You don't need everyone. You need more than half. Three out of five. Why does that work? Because you can't have two different groups of three in five people. At least one person would be in both, and she'd say, hang on, I've already promised."
      points: ["5 machines: a majority is 3", "Two majorities always share someone", "Two can fail, and we carry on"]
    - show: "First, choose a leader"
      say: "The method you'll hear about most is called Raft. It was designed to be understood, which is rare. First, choose a leader. Everyone waits quietly. If you haven't heard from a leader for a while, you stand up and say, vote for me. Get three votes, and you're the leader."
      points: ["No word from a leader? Stand for election", "Get a majority of votes", "Each term, one vote per machine"]
    - show: "Why don't they all shout at once?"
      say: "But wouldn't they all stand up together? They could. So each of them waits a slightly different, random time. Usually, one stands up first, and everybody else just sits down again. Such a simple trick."
    - show: "Then, everyone writes it down"
      say: "Now the leader takes the orders. She writes it in her notebook, and says, everyone, write this down. When three out of five have written it down, it's settled. Even if she falls over right now, it can't be lost."
      points: ["Leader writes it down", "Sends it to the others", "A majority has it: committed", "Only then says \"done\""]
    - show: "When the old leader comes back"
      say: "And if she does fall over, and wakes up ten minutes later, still thinking that she's in charge? Every election has a number. She says, do this. They say, you're from election four, we're on number five. And she says, ah. Sorry. And sits down."
    - show: "What it costs"
      say: "It isn't free. Each decision's a round of messages. And if three of the five are gone, the other two stop. They could go on, but they'd rather say nothing than say something wrong."
  recap:
    - show: "Don't write it yourself"
      say: "So please don't build this at home. Use a well known tool, or a database that does it for you. Even the experts got it wrong for years."
    - show: "But do play it once"
      say: "But do act it out once, with four friends and some paper. Send someone out of the room in the middle. You'll understand it better than from any diagram."
---
## Why

A single leader makes everything simpler: one place decides the order. But leaders fail, and choosing a new one must never produce two. Consensus algorithms solve exactly this.

```guess
q: "A cluster has 4 machines instead of 3. How many may fail before it stops?"
options:
  - "Still only 1"
  - "2"
  - "3"
answer: 0
why: "The majority of 4 is 3, so only one may be missing, as with 3 machines. That's why clusters usually have an odd number."
```

## What

- **Quorum:** a majority, `floor(N / 2) + 1`. With N = 5 it is 3, so 2 may fail. With N = 4 it is also 3, so only 1 may fail. That's why sizes are odd.
- **Split brain:** two nodes both act as leader. Majorities prevent it.
- **Term:** an election number that only ever goes up.
- **Replicated log:** an ordered list of commands. Machines that apply the same log reach the same state.

## How

**Raft, step by step**

1. Everyone starts as a **follower**. The leader sends regular heartbeats.
2. A follower that hears nothing for a random time (say 150 to 300 ms) becomes a **candidate**: it raises the term, votes for itself and asks for votes.
3. Each node gives one vote per term, and only to a candidate whose log is **at least as up to date** as its own. So a new leader always has every committed entry.
4. With a majority, the candidate becomes leader.
5. The leader appends each command to its log and sends it out. Once a majority has stored it, the entry is **committed**, and the leader applies it and replies.
6. Followers whose logs differ are corrected to match the leader's.
7. Anyone who sees a higher term steps down at once.

**Where you'll meet it:** etcd (which stores Kubernetes' state), Consul, CockroachDB, Kafka's KRaft. ZooKeeper uses a close relative, Zab.

**Fencing tokens:** a lock holder may pause, lose the lock and wake up unaware. Give each lock a growing number, and let the storage refuse older numbers.

## Gotcha

Five nodes in one data centre survive two broken machines, but not a power cut. With only two data centres, one of them holds the majority, and losing that one stops everything. Real protection needs three locations.
