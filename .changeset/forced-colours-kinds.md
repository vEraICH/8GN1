---
"@8gn1/ui": patch
---

With forced colours (Windows' contrast themes) a button looks like a button, the four tones of a toast have four drawings, and two lines that were gone are drawn.

**What looks different, only with forced colours**

| Where | Before | Now |
|---|---|---|
| `Button`, `primary` | Words with no edge | An edge of 2 px |
| `Button`, `destructive` and `ghost` | Words with no edge | An edge of 1 px. A button that is as wide as its words is 2 px wider (`primary`: 4 px) |
| `Button`, `inline`; an inline `DateField` or `PeoplePicker` | A box, like a `secondary` | Words, with no box. With the focus on it, the ring is still drawn |
| `Button`, disabled | Faded | The system's grey, not faded |
| `Button`, `pressed` and disabled | Still filled, faded | No fill, an edge of 2 px in grey |
| `Badge` | Words with no edge | An edge of 1 px |
| `Toast` | Every tone looked alike | The tone's drawing where the dot was |
| `Shell`, between two groups of a folded navigation | Nothing | The line |
| `Table`, under the head | Nothing | A line of 1 px |

**Without forced colours nothing looks or works differently.** You add nothing. Parts built on `Button`, such as the tools of the Markdown editor and the buttons of the `Shell`, have the edge too.

**If you gave these parts a forced-colours look of your own,** an edge or a colour with a `forced-colors:` class, ours now wins over it. A mark of your own beside ours now stands twice.

**What your own tests may notice:** a `Toast` holds one more element, the drawing. It is hidden from screen readers and is not shown without forced colours.
