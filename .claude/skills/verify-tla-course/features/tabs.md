# Two tabs

The course may be open in two tabs. What one tab stores, the other shows, and nothing is lost.

## Sub-features

- `tabs-seen` shows an answer from the other tab.
- `tabs-both` keeps marks made in both.

## How to get to it (user POV)

- Open the page in a second tab.

## Driving it

Preconditions: Empty data that both tabs share.

- **Run it.** `test/app/run.sh tabs`. The last line says how many steps ran and that 0 were wrong.
- **Seen.** Solve lesson 25 in the second tab. The first tab shows it without a press.
- **Both.** Mark a paragraph in one tab and another in the other. Both tabs have all of them.

## Gotchas

- WebKit tells a page nothing about other tabs once it was loaded again in the same window. So this feature always gets new windows.
