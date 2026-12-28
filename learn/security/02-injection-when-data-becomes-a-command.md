---
title: "Injection: when data becomes a command"
module: 1
minutes: 9
keyidea:
  - "**Injection** happens when input is glued into a language that something then runs: SQL, a shell, a template."
  - "The cure is to **keep data and commands apart**: parameterised queries, argument lists, templates with fixed text."
  - "Escaping by hand and blocking words are weak. Names, sort columns and table names need an **allow-list**."
reasoning:
  - kind: ai
    prompt: "An AI assistant wrote: `db.query(\"SELECT * FROM products ORDER BY \" + req.query.sort)`, and said it's safe because \"it only affects sorting\". What do you say?"
    choices:
      - text: "Fine, sorting can't leak data."
        why: "Text after `ORDER BY` is still SQL. An attacker can add expressions that reveal data bit by bit."
      - text: "Use a parameter: `ORDER BY $1`."
        why: "A parameter is a value, not a column name. It would sort every row by the same constant, so nothing would be sorted."
      - text: "Map the input to a fixed list of allowed sort options, and use a default for anything else."
        correct: true
        why: "Column names can't be parameters, so choose from names you wrote yourself. The user's text never enters the query."
    takeaway: "Values go in parameters. Names come from your own list."
video:
  why:
    - show: "Read this note out loud"
      say: "Suppose your job is to read out notes, exactly as they're written. The template says, please welcome, and then a name. Somebody hands you a card. It says, Ravi, and everyone may now go home. So you read it out. And everyone goes home."
    - show: "You couldn't tell the difference"
      say: "You didn't do anything wrong. You couldn't tell where the name ended, and where the instructions began. And that, right there, is injection. The computer's just very good at reading things out."
  how:
    - show: "How it looks in SQL"
      say: "In SQL, you take a name from a box, and glue it into the middle of a sentence. For most people, that's fine. But somebody types a quote mark, and then a little extra. Now the sentence says something you never wrote."
      code: |
        "SELECT * FROM users WHERE name = '" + name + "'"
    - show: "It's not only attackers"
      say: "And it isn't only bad people. Mrs O'Brien types her name, there's a quote in the middle, and your page falls over. If your code can be hurt by Mrs O'Brien, it can be hurt by anyone."
    - show: "Two separate envelopes"
      say: "So the cure is lovely, because it's so simple. Send two envelopes. In the first one, the sentence, with a gap in it. In the second, the name. The database reads the sentence first, understands it completely, and only then looks at the name. And by then it's too late for the name to become an instruction."
      code: |
        db.query("SELECT * FROM users WHERE name = $1", [name])
    - show: "Everywhere there's a language"
      say: "And it's the same story wherever there's a language. If you run a program on the server with a file name that somebody typed in, same problem. If you build an email template out of text that someone sent you, same problem. Two envelopes, every time."
    - show: "Don't try to spot the bad words"
      say: "People try to block bad words instead. No quotes, no drop, no delete. Please don't. There's always another way to write it, and now poor Mrs O'Brien can't sign up."
  recap:
    - show: "Search for the plus sign"
      say: "So do this today. Search your code for anywhere that a query is built with a plus sign, or with a value poured into the text. Each one's a small door left open. Closing it takes about a minute."
    - show: "An old problem with a full cure"
      say: "This hole is more than twenty five years old, and it still makes the news. Which is strange, because it's one of the few that we know how to fix completely."
---
## Why

Injection can expose or destroy a whole database through one text box. It's also one of the few serious problems with a complete, simple cure.

```guess
q: "A search box breaks when somebody types O'Brien. What does that suggest?"
options:
  - "The name is misspelt"
  - "Input is glued into the query, and an attacker could use that"
  - "The database is full"
answer: 1
why: "The quote mark ended the text early. If a harmless name can change the query, a harmful one can too."
```

## What

Whenever a program builds a **command as text** and mixes in input, the input can change the command.

| Language | Unsafe pattern | Safe pattern |
|---|---|---|
| SQL | Text glued together | Parameters: `$1`, `?`, `:name` |
| Shell | `os.system("convert " + file)` | `subprocess.run(["convert", file])`, no shell |
| Templates | Building the template from user text | Fixed template, user text only as a value |

## How

**Broken**

```python
query = f"SELECT * FROM users WHERE email = '{email}'"
```

If `email` contains a quote, the text after it is read as SQL. The attacker decides what the condition says.

**Fixed**

```python
cur.execute("SELECT * FROM users WHERE email = %s", (email,))
```

The database receives the statement and the value **separately**. It parses the statement first, so the value can never become part of it.

**What parameters can't do:** column names, table names and `ASC`/`DESC`. Use an allow-list:

```python
SORTABLE = {"newest": "created_at DESC", "price": "price ASC"}
order = SORTABLE.get(choice, SORTABLE["newest"])
```

**Shell:** avoid it when a library can do the job. If you must call a program, pass a list of arguments, and reject file names that start with `-`, because they'd be read as options.

**Limit the damage:** the web app's database user shouldn't be able to drop tables or read tables it never uses.

## Gotcha

An ORM protects you only while you use its normal methods. Its "raw query" escape hatch takes plain text, and if you pour input into that, you're back at the start.
