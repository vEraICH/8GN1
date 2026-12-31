# Parts that scroll

A part of ours that scrolls by itself inside a page is **while it can scroll**:

- a stop of the Tab key (`tabindex="0"`), so that the arrow keys, PageDown and Space reach what is not seen;
- a group (`role="group"`), not a region: a region is a landmark, and five scrolling parts would give a page five landmarks;
- named.

It is such a stop also when fields, buttons or links lie in it: a control at one end does not bring the other end into sight.

**While it cannot scroll, it is none of the three.** While it has the focus it stays one, so that the focus is not lost.

**Such a stop is no control.** An opening `Dialog` or `Popover` passes it by and gives the focus to the first control. A part marks its stop with `data-8gn1-scroll-stop`. `DialogBody` needs no mark: the dialog knows it, and gives it the focus when the first control is not in sight. A press on the words in such a part is a press on nothing: it closes the menu over a popover, and the popover stays.

The ring is drawn inside the part's edge (`focus-ring-inside`), so that nothing around it cuts it off.

| Part | Its name |
|---|---|
| `DialogBody` | The dialog's title (`aria-labelledby`) |
| `Table`'s frame | The table's own: `aria-labelledby`, `aria-label` or its `<caption>`. A table without one gets a stop with no name, so give it one |
| A block of code in `Markdown` | `codeLabel` |
| A table in `Markdown` | `tableLabel` |
| `ShellMain`, from 640 pixels up | None: it keeps its role `main`, with no `group` and no name |

A new part that scrolls follows the same rule. Where it has no name to take, it asks for one.

**Not these:** a part whose role already says how keys work in it, such as a menu, a listbox, the text of an editor or a row of tabs. The row of `Tabs` scrolls when it does not fit: its arrow keys move between the tabs and bring them into sight, so it is no stop of its own (`tabindex="-1"` while it scrolls, because a browser can make a stop of a box that scrolls).

`ShellMain` scrolls the page itself. While it cannot scroll, it still takes the focus that the link "Skip to content" brings (`tabindex="-1"`). Under 640 pixels the document scrolls, and `ShellMain` is no stop. A `tabIndex` of the caller's own stands.

The browser tests are in `packages/ui/screenshots/parts-that-scroll.spec.ts`, and for `ShellMain` in `shell-scroll.spec.ts`.
