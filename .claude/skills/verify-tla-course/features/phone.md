# On a phone

On a narrow screen the course has a menu, nothing is wider than the screen, and the machines work with a thumb.

## Sub-features

- `phone-menu` opens every screen.
- `phone-wide` shows all 36 lessons without sideways scrolling.
- `phone-bench` takes a step.
- `phone-tiles` keeps large words and long names inside their tile, on the narrowest and the widest window.

## How to get to it (user POV)

- Open the page in a window of 390 by 844.

## Driving it

Preconditions: Empty data and a window of 390 by 844.

- **Run it.** `test/app/run.sh phone`. The last line says how many steps ran and that 0 were wrong.
- **Menu.** Press `Menu` and each of its six items. Each screen opens.
- **Width.** Open all 36 lessons. None is wider than the screen.
- **Step.** Press `Ada looks` in lesson 13. The run grows.
- **Tiles.** Open the lesson with the longest name in a window of 320 by 640 and one of 1920 by 1200. No word leaves its tile on any screen.

## Gotchas

- This is a narrow Mac window. A real phone was not used.
