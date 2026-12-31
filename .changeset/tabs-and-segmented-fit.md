---
"@8gn1/ui": patch
---

A row of tabs and a segmented control that do not fit their room stay on the screen (#616). When everything fits, nothing looks different.

**`Tabs`** scroll sideways in their own place, and the page does not. The chosen tab is brought into sight when the page opens, when the value changes, when the row is shown, and when it becomes narrower; the arrow keys, Home and End bring the tab with the focus into sight. Only the row is moved. While it scrolls: its labels stand on one line, the focus ring lies inside a tab, on a phone a tab is at least 44 by 44 pixels, the line under the row is drawn by a shadow and not by a border, and the row has `data-scrolls`. A row that runs downwards does not scroll sideways.

**`SegmentedControl`** takes a second row, or more. All choices stay in sight, each row as high as the control was, and the corners and lines follow the rows. The control has `data-wraps` then. In a flexible row it may now become narrower, to its widest choice.

**What changes without an error:**

- `Tabs` may now be narrower than its row of tabs in a grid or a flexible row (`min-w-0`). Before, it widened the column and the page. A wide thing of your own in a panel no longer widens it either: give it a box that scrolls.
- If you gave `TabsList` or `SegmentedControl` your own `overflow-x-auto` or `flex-nowrap` for this, take it away: the two now do it themselves.

**What your tests may notice:** a row that scrolls has `tabindex="-1"`, so that it is no stop of the Tab key.
