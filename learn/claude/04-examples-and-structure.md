---
title: "Examples and structure"
module: 1
minutes: 12
keyidea:
  - "One or two **examples** show tone, length and format better than a page of rules."
  - "Use clear **sections or XML tags** to separate instructions, data and examples."
  - "Choose examples that differ from each other, or the model copies their accidents."
labs:
  - title: "a labelling prompt with examples"
    prompt: |
      Write a prompt that sorts customer messages into `refund`, `delivery` or `other`. Separate the parts with tags, and give at least one example for **each** label. End with this message: "I was charged but nothing arrived".
    starter: |
      Is this about a refund or delivery? "I was charged but nothing arrived"
    solution: |
      <instructions>
      Label the customer message as refund, delivery or other. If it mentions both money and a missing order, choose delivery, because we look for the parcel first. Reply with one word only.
      </instructions>

      <examples>
      <example>Money not back yet -> refund</example>
      <example>Rider went to the wrong gate -> delivery</example>
      <example>Do you hire students? -> other</example>
      </examples>

      <message>I was charged but nothing arrived</message>
    weak: |
      This message could be about both a refund and a delivery. The customer says they were charged, which suggests a refund, but they also say nothing arrived, which suggests a delivery problem. It depends on how you'd like to...
    strong: |
      delivery
    checks:
      - label: "Uses tags to separate the parts"
        test: "<(\\w+)>[\\s\\S]*</\\1>"
      - label: "Gives an example for refund and one for delivery"
        test: "(->|→|:|<label>)\\s*refund[\\s\\S]*(->|→|:|<label>)\\s*delivery|(->|→|:|<label>)\\s*delivery[\\s\\S]*(->|→|:|<label>)\\s*refund"
      - label: "Gives an example for other"
        test: "(->|→|:|<label>)\\s*other"
      - label: "Asks for the label only"
        test: "one word|only the label|label only|nothing else|just the label"
      - label: "Includes the message to label"
        test: "charged but nothing arrived"
reasoning:
  - kind: bug
    prompt: "Your prompt says \"at most 2 sentences\", but your example answer has 5. The model writes 5. What is the fix?"
    choices:
      - text: "Write \"at most 2 sentences\" in capital letters."
        why: "The example still shows the opposite."
      - text: "Shorten the example to 2 sentences."
        correct: true
        why: "When the rule and the example disagree, the model tends to follow the example. Make them agree."
      - text: "Add more examples with 5 sentences."
        why: "That would make it certain to write 5."
    takeaway: "Show what you want, and make sure your examples obey your rules."
video:
  why:
    - show: "Like this one"
      say: "Try to describe your mother's handwriting. Slanted, a bit round, the G's are strange. Difficult, isn't it? Or you could just show me a postcard. Then I'd have it in a second. An example is a postcard."
  how:
    - show: "Show, don't list"
      say: "So rather than eight rules about how a product text should sound, show two that you love. It'll notice things that you couldn't even put into words. How long the sentences are. That you never begin with, introducing."
    - show: "It copies more than you think"
      say: "But be careful. If all your examples are about shoes, and all three end with a question, you'll get questions about shoes. So choose ones that are different from one another. A short one, a long one, an odd one."
      points: ["Different topics", "Different lengths", "One tricky case"]
    - show: "Put things in boxes"
      say: "Next, keep things apart. If you paste an email, and then your instructions, how should it know where the one stops, and the other begins? So put them in labelled boxes. Instructions here. The email there."
      points: ["<instructions> … </instructions>", "<email> … </email>", "<example> … </example>"]
    - show: "Any name will do"
      say: "The names aren't magic. You can call them whatever you like, as long as they make sense. It's like labelling boxes when you move. Kitchen. Books. Nobody has to open them all to find a spoon."
  recap:
    - show: "Start with one good example"
      say: "So the next time you're explaining yourself for the third time, stop explaining. Find one thing that you like, and say, like this."
---
## Why

Some things are hard to describe and easy to show: a tone, a format, the right level of detail. And long prompts become confusing when instructions, documents and examples run into each other.

```guess
q: "You give three examples of labels, and all three happen to be \"refund\". What will probably happen?"
options:
  - "Nothing, examples are only a guide"
  - "It labels too many messages as \"refund\""
  - "It refuses"
answer: 1
why: "The model learns from everything the examples have in common, including accidents. Show every label at least once, and include a borderline case."
```

## What

**Few-shot prompting:** including a few examples of input and output.

**XML tags** mark the parts:

```xml
<instructions>
Label the message as refund, delivery or other. Reply with one word.
</instructions>

<examples>
  <example><message>Money not back yet</message><label>refund</label></example>
  <example><message>Rider went to the wrong gate</message><label>delivery</label></example>
  <example><message>Do you hire students?</message><label>other</label></example>
</examples>

<message>Paid twice, got it once</message>
```

Headings work as well. What counts is that the borders are clear.

## How

- 1 to 5 examples are usually enough. Add the tricky case that keeps going wrong.
- Examples must follow your rules exactly. If a rule and an example disagree, the example usually wins.
- Refer to the parts by name: "Use only facts from `<policy>`".
- Tags also make output easy to read by a program: "Put the reply in `<reply>` tags".

## Gotcha

Tags show the model what is data. They don't **protect** you: text inside `<email>` can still contain instructions that influence the model. For real protection you need limits in code.
