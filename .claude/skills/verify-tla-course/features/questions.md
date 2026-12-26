# Questions in the text

A question asks before the text answers. A wrong choice says why it is wrong and waits in My place until it is right.

## Sub-features

- `ask-wrong` gives a reason and keeps the question.
- `ask-link` leads from My place to the question.
- `ask-right` takes it off the list.

## How to get to it (user POV)

- Read a lesson to a question.
- Choose a question in My place.
- Run `tools/tla-course.mjs ask N QUESTION CHOICE`.

## Driving it

Preconditions: Empty data.

- **Run it.** `test/app/run.sh questions`. The last line says how many steps ran and that 0 were wrong.
- **Wrong choice.** Choose a wrong answer. A reason appears, and My place lists the question.
- **Right choice.** Follow the link and choose the right answer. The list is empty.
- **Keep it.** Close and open the course. The list is still empty.

## Gotchas

- Choosing again is allowed, so only the last choice counts.
