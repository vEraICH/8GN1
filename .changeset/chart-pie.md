---
"@8gn1/plugin-chart": minor
---

A third chart, `PieChart`: the parts of one whole, as a circle or a ring (`donut`).

- The list above the circle says each slice's number and share, and each entry shows or hides its slice. The shares are of what is shown, and are written so that they make 100.
- More than six rows: the five largest, and the rest together as "Other". The tooltip and the table say what is in it. `onSelect` gives, for "Other", `row: null` and the rows in `other`.
- A missing number, a zero and a number below zero are listed and not drawn.
- `otherLabel`, `totalLabel` and `missingLabel` translate the words.

**What changes in `BarChart` and `LineChart`, without an error:** for a number that is not there, the table for a screen reader and the words said at the keyboard now say "missing", where they said "–", which a screen reader may pass over. `missingLabel` changes the word. A test of yours that looks for "–" in the table no longer finds it. The tooltip shows "–" as before. A chart beside a taller one, in one row, keeps its title, its legend and its drawing together at the top, where they were spread over the height.

**What a client must add:** nothing. Import `PieChart` from `@8gn1/plugin-chart`.
