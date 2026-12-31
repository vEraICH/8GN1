---
"@8gn1/ui": patch
---

**Shell:** a long page inside the shell prints whole. Before, only the first window of it came out.

**Works differently, without an error**

- The navigation, the bar with the trail and the title in it, and "Skip to content" are not printed. If you want the bar on paper, give `ShellBar` the class `print:flex`.
- On paper `ShellMain` has no padding, also where you gave it one: the margins of the paper stand there.
- A part whose height comes from the window and not from what is in it has none on paper, and is not seen there: a map or a board in `h-full`, and everything in `absolute inset-0`. Give `ShellMain` the class `print:h-dvh`, and it is printed as before, one sheet.
