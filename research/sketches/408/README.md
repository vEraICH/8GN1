# Sketch for #408: how several toasts stand together

Pictures for the owner's choice. Not the component, and this branch is never merged.

| Pictures | What they show |
|---|---|
| `A-…` | **A, a list.** Each toast is whole, one above the other. At most three; the next one sends the oldest away |
| `B-…` | **B, a pile.** The newest is whole and in front, the others show only an edge |
| `B-3-open-…` | The pile when a person points at it, touches it or brings the focus to it |
| `failure-…` | The owner chose B. Here a failure stays whole, just above the pile, and only the other two are piled. Closed and opened |
| `today-…` | The three of today, to compare |

The name goes on with how many toasts, the width of the window (390 or 1280) and light or dark. With one toast, A and B are the same.

In both ways the newest is nearest to the edge of the screen, and the action stands in the row of the title, before the close button.

Draw them again: `node research/sketches/408/draw.mjs`. It needs Playwright's Chromium.
