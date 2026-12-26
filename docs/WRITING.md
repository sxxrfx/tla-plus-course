# Writing a lesson

A lesson is one text file in `course/lessons`. Blocks are separated by empty lines. After a change, run `node test/run.mjs course --only "lesson 25"`. If a spec or an answer is new, `node test/ask.mjs` asks the real TLC about it and keeps what it says.

## The first lines

The first line is the title. Then, one to a line:

| Line | Meaning |
|---|---|
| `chapter 4` | the chapter it belongs to, from `course/chapters.txt` |
| `needs 13 24` | the lessons that must come first |
| `can …` | ends the sentence “After this lesson you can” |
| `draws …`, `breaks …`, `write …` | what is drawn, what goes wrong and what the reader writes |
| `film l8` | one of Lamport's films, from `course/films.txt` |
| `longer …`, `problems …` | the older texts and problems on the same subject |

## Text

A plain block is a paragraph, and `= Heading` is a heading. Inside a paragraph, `` `code` `` is code, `{state}` is a word with a meaning in `course/words.txt`, `{state|states}` shows another form of it, `{line 7}` points at a line of the spec, `{lesson 9}` is a link and `*this*` is bold.

## Specs

```
@spec Shop
@set INIT Init
@set NEXT Next
@set INVARIANT Safe
@label Buy(p) $1 buys the ticket
@expect breaks invariant 5
VARIABLES left, …
@end
```

`@set` is a line of the settings and `@label` names an action on its button. `@expect` is what both checkers must say: `holds 12` with the number of states, `breaks KIND 5` with the length of the failing run, or `senseless`. `%%` is a gap that the reader fills. `@from Shop Buy` starts from another spec and leaves a gap for `Buy`. A comment `\* …` beside a line is what the page says when the reader asks about that line.

## Things to do

| Block | What the reader gets |
|---|---|
| `@bench Shop tickets` | the drawing `tickets`, the spec, a button for each step and “Check every state” |
| `@all Shop tickets` | every state, drawn small and joined |
| `@runs Shop tickets` | several runs side by side |
| `@pair Shop Fixed tickets` | the same steps in two specs |
| `@calc` | expressions and what they are worth |
| `@ask id: question` | a question. `+` is the right answer, `-` a wrong one, and after the bar stands why |
| `@exercise id: Title` | something to write, checked in the page |

An exercise has `@draw`, `@given`, `@start`, `@answer`, `@hint`, then `@in SPEC verdict: message` for each spec the answer is tried in. `@same` compares every step of the answer with ours, and `@stutter` beside it leaves out the steps that change nothing. It must have at least one `@wrong`, a plausible wrong answer that the tests expect to fail. If a spec `Right` compares the answer with the truth in every state, or `@same` stands there, that is enough. Otherwise each `@in` needs a wrong answer that the other specs would let through, or nobody would notice if it were lost. The tests also check that our own answer passes, and so does each `@right`, an answer that says the same in another way.

Drawings are in `page/drawings.js`. Each gets the values of the spec's variables and returns shapes from `page/draw.js`.
