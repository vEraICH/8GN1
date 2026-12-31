---
"@8gn1/ui": patch
---

A `Table` that is wider than its space now shows it: while columns are out of sight to one side, the frame has a shade on that side, about 22 pixels wide, behind the rows. The head row has a fill of its own and no shade. It goes when nothing is cut. With forced colours the frame's line on that side is dashed. It shows at any width, in light and dark, from left to right and from right to left. You add nothing.

The frame's element has `data-more-left` or `data-more-right` while it does.
