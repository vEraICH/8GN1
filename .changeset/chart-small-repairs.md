---
"@8gn1/plugin-chart": minor
---

`PieChart` has an option `formatShare`, and three small faults of the charts are repaired. A client changes no code.

**What is new**

- `formatShare?: (share: number, places: number) => string` writes a share everywhere it is seen or read out: the list, the tooltip and the table. `share` is a part of 1, as `Intl.NumberFormat` takes it, and `places` is how many decimals the chart wants. Without it a share is written the English way, as before. An app that gives `format` for another language gives `formatShare` too.

**What looks different**

- From right to left, a sign stays before its number: a pie's list and every tooltip showed "-4" as "4-" and "<0.01%" as "0.01%>". The same over a sideways chart's line to compare with, after an Arabic or Hebrew name, and with a unit in those letters that `format` adds itself ("-4 טון"). A sign that `Intl` marks stays where `Intl` puts it: in `ar-EG` that is right of the digits.

**Works differently, without an error**

- **`PieChart` with more than six rows: a row with the name of the last slice ("Other", or your `otherLabel` where you give one) is folded with the small ones, however large it is.** Before, it kept its slice, and two entries had one name. `onSelect` gives it among the rows of `other`.

**What your own tests will notice**

- In a pie's list and in a tooltip each number stands in a `bdi`. The words are the same.
- Over a sideways chart, a number after a name that is not in Latin, Greek or Cyrillic letters (Arabic, Hebrew, Thai, Chinese) has the two marks of an isolate around it (U+2068, U+2069).
- Where `format` gives a number with Arabic or Hebrew letters and a bare sign, the chart writes the mark U+200E before the sign, as `Intl` does.
- A test that compares those words letter by letter must change.
