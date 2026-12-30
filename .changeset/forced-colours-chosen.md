---
"@8gn1/ui": patch
---

With forced colours (Windows' contrast themes) the chosen tab, segment and page number can be told from the others. The theme has classes to say the same in your own parts.

**What looks different, only with forced colours**

| Where | Before | Now |
|---|---|---|
| `Tabs`, the selected tab | Every tab was underlined | It has the system's colours for a chosen thing. The others have no line of their own; the line under the list runs under them. The list is 1 px taller |
| `SegmentedControl`, the chosen segment | All looked alike | It has the system's colours for a chosen thing |
| `SegmentedControl`, the focus on the chosen segment | A ring at its edge | A ring 1 px in from its edge |
| `Pagination`, the current page | Every number had a box | The current one has the system's colours; the others have no box |

What you put inside a selected tab or a chosen segment, such as a count or a badge, takes the same two colours there.

**Without forced colours nothing looks or works differently.** You add nothing. If you mark the chosen one yourself in your own stylesheet, you now have two marks.

**New classes**, for your own parts. Each does nothing without forced colours, and `cn()` knows them.

| Class | For |
|---|---|
| `forced-chosen` | What is chosen, current, or where the keyboard is in a list |
| `forced-edge`, `forced-edge-2` | An edge that says this is a control; 2 px for the main button and for an invalid field |
| `forced-no-edge` | A border that is only there for room |
| `forced-line` | A line or a mark that is a fill |
| `forced-waiting` | A placeholder for something that is loading |
