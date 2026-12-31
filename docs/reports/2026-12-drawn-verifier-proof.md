# The proof of the drawn-page verifier

31 December 2026. Task #581. The checks as they stand at `fc7eaeb`. No check, number, fact or mark was changed for this.

## Result

**Two of the three bars are missed, and one is met.** The verifier found 5 of the 13 old faults, where 8 were needed. On 32 of our samples it gave a false "may be", where 5 were allowed. None of its 18 certain reports on our samples was false.

| Bar | Needed | Measured |
|---|---|---|
| Old faults found, of 13 | 8 or more | **5** |
| False reports among the certain ones, on our own samples | 0 | **0** (of 18 certain) |
| Samples with a false "may be" | 5 or fewer | **32** (116 reports) |

The verifier is a program that draws our pages in a browser and says where they break a promise. A sample is one small page that shows a component. A report is either **certain** or **may be**. The proof asks two things. Does it find faults that we know were real? And when it speaks about pages we have today, is it right?

- **It found 5 of the 13 old faults.** Two more gave a report that could be argued for. Counting both as found would make 7, still under 8.
- **When it said "certain" about our samples, it was right** in all 18. On one of the thirteen pages of the proof it was certain and wrong: see "Not proven".
- **Its "may be" was false on 32 samples.** Most of these reports are true as measurements, but the thing is meant. A report that is true but meant counts as false.
- **The judging of what is false is mine, and some of it can be argued.** If every doubtful report goes the verifier's way, 31 samples have a false one. If every one goes against it, 48 do. The bar of 5 is missed either way.

## The thirteen old faults

Found means: reported before the repair, silent after it, and the report is about this fault.

| Old fault | Found | Promise, and how sure | What it said, or why it was missed |
|---|---|---|---|
| `550-table-letters`: a table in a popover breaks into single letters | **yes** | no text is cut, may be | "The word "Vessel" is broken so that one letter stands on a line." After the repair it says something else, and rightly: my page's table then sticks out of the window. |
| `550-list-jumps`: a list jumps to its top when the page scrolls | **yes** | parts stay put, may be | "The part that scrolls (part 1) jumped by 1073 pixels when the page was scrolled." |
| `562-flips`: a dialog never comes to rest | **yes** | comes to rest, certain | "it changed 178 times in the 2 seconds after the step" |
| `562-hidden-step`: a hidden step of a dialog is shown | **yes** | hidden is gone, certain | "has the class `hidden` and is drawn all the same" |
| `562-popover-moves`: a dialog moves when a popover opens in it | **yes** | nothing else moves, may be | "The text "Rename the berth" moved up by 6 pixels when this opened." |
| `540-popover-corner`: a popover stands in the corner of the window | **no** | | The verifier opened it and saw it in the corner. The button that opened it was by then out of sight, and the check that a panel stands at its button said nothing. Its one report, that the button is gone after closing, is about something else. Could be argued. |
| `540-late-picture`: places lie under the account after a late picture | **no** | | Nothing at the desk, where the fault is. In a low window it reported that "Harbour" moved by 166 pixels when "More" opened: an effect of the fault and of the verifier's own scrolling, and its words do not describe the fault. Could be argued. At the desk the account lies on "Staff", and the check for things that lie on each other says nothing: the row is inside the phone's drawer, a `<dialog>` element also at the desk, and in a dialog a bar that stays is taken as meant to lie over the rest. (Checked in the review: with the same page read as if that element were a plain one, it is reported.) |
| `540-group-button`: the app's button is gone from the top row | **no** | | The promise about reaching a thing at both widths compares what shows at first, and choices and links in menus. This button is in the phone's drawer only, so nothing asks. |
| `544-tick-gap`: words start further in because of a tick that is not drawn | **no** | | No promise asks about lining up. |
| `544-number-detail`: a detail starts under the icon, not under the words | **no** | | The same. |
| `563-tooltip-covers`: a tooltip lies on the slice it speaks of | **no** | | It opened the card. It does not know the shape of a slice, and the card lies inside the chart that opened it. (It reported my page's width on a phone, the same before and after.) |
| `563-chart-apart`: a chart beside a taller one is pulled apart | **no** | | No promise asks about empty room. |
| `562-table-flat`: a table in a dialog is squeezed flat | **no** | nothing is squeezed, may be | It reported the squeeze before the repair and again after it, so it is not silent after. **The report is true both times.** See below. |

**One old fault is not wholly repaired.** The verifier asks the browser for less motion, as a person can in the settings of a computer or phone. With that setting the table of `562-table-flat` is still 9 pixels high after its repair, and 14 pixels on today's `develop`. Without it, 171 and 184. By the design's own rule a fault that is still there after its repair is left off the list. I did not take it off: the list was made before this run. It is issue #734.

## Our own samples

The whole walk on `develop` (`54eed1c`) gave 857 reports on 509 screens, most of them on pages the verifier plants to test itself. On our 230 sample screens: **263 reports, 18 certain and 245 "may be"**, with a "may be" on 70 samples.

| What is reported | Sure | Reports | True | False |
|---|---|---|---|---|
| Hard to press on a phone | may be | 153 | 68 | 85 |
| Text is cut | may be | 90 | 61 | 29 |
| The page does not close as it was | may be | 2 | 0 | 2 |
| The page goes sideways | certain | 12 | 12 | 0 |
| A part is squeezed | certain | 6 | 6 | 0 |

### Every false report

All are "may be". Each report, with its own words and my reason, is one line in [`research/verifier/proof/judged.tsv`](../../research/verifier/proof/judged.tsv).

| What was said | Why it is false | Reports | Samples |
|---|---|---|---|
| A field, a select or a list to choose from is lower than 44 pixels | Meant. `input.md` says a field has no larger area to press than its box. | 39 | `combobox/sizes`, `combobox/severalSizes`, `date-field/sizes`, `density/both`, `density/nested`, `density/onYourElement`, `input/disabled`, `input/inputStates`, `input/select`, `input/sizes`, `input/textInput`, `number-input/disabled`, `number-input/sizes`, `number-input/states` |
| A tool of the Markdown editor is narrower than 44 pixels | Meant. The plug-in's `Design.md` and a note in the toolbar's source say it, with the reason. | 41 | `markdown-editor/disabled`, `empty`, `narrow`, `opensInMarkdown`, `rich`, `table`, `withLabel` |
| A link is lower than 44 pixels | Meant. `link.md` says a link is only as tall as its words. | 4 | `link/alone`, `link/inTableCell`, `link/withYourOwnLink` |
| Text ends in dots | Meant. The sample shows cutting, or the component's page says long names are cut. | 29 | `badge/inATightPlace`, `breadcrumbs/leastRoom`, `breadcrumbs/longNames`, `breadcrumbs/narrowRow`, `pie-chart/LongNames`, `markdown/tooLong` |
| The dialog is still there after closing | Meant. It is busy and must stay. | 2 | `confirm-dialog/busy` |
| One switch stands too near the other | The sample shows off and on side by side and has no line-up mark. **Doubtful.** | 1 | `switch/offAndOn` |

The first line is one fact, said in one document, that the verifier's table does not hold: fields. It is 14 of the 32 samples.

### True reports, in short

- **The button that takes a chosen item out** of a `Combobox` or `PeoplePicker` is 31 pixels wide.
- **Legends of the charts,** and **the two buttons of a toast,** stand so near that one takes part of the other's area to press.
- **A large `SegmentedControl`** is 42 pixels to press, not 44.
- **A checkbox row** is 20 pixels high. *Doubtful:* no text says whether this is meant.
- **The address field of the editor's link panel** is 26 pixels high. *Doubtful.*
- **At twice the text size** on a phone: 12 samples go sideways; the notes beside people in `PeoplePicker` are cut to a letter or two; words in the editor's table stand one letter on a line; a word of a dialog's title breaks; the names of the product and the account are cut in a `Shell` (*doubtful*).

Some of these are already issues (#614, #616, #652, #691). I did not match each one, and opened none for them.

## How I judged

- I grouped alike reports into 45 groups and took a picture for each, and three for the larger ones.
- Where a picture could not settle it, I measured again in the browser: the area that takes a press, how far the page goes sideways, where the letters of a word stand.
- "Meant" needs words that say so: a component's page, a note with a reason in its source, or a sample whose job is to show that very thing.
- A report is judged once for its group. The pictures are a part of each group, not all 263 reports.
- **I did not build any check, but I judged alone.** I knew the bars while I judged.

## How the old faults were run

- **The thirteen pages** were written from the description of each fault, before I read the verifier's source. They are in `research/verifier/proof/pages/`.
- **Each was shown without the verifier,** by picture and by a measure, on the commit before and after its repair: `proof/show.mjs`, `proof/pictures/`.
- **The pages were then frozen** at `e6d7dc7`. None changed after.
- **On each old commit,** the verifier of today was put in place of that commit's own, and the page was added as a sample. Run it again with `proof/run.sh`; what it printed is in `proof/results.txt`.
- **One change to how a page is reached:** in the copy, the pages of the proof get no 16 pixels of room around them, as when they were shown. The same on both sides of each repair, for all thirteen. Nothing that is asked was changed. Every old commit built.

**In the pages:** three were changed in step 2 (`540-late-picture`, `562-flips`, `562-table-flat`). The first version of `562-table-flat` did show its fault, but its description was six lines long, and the list of old faults says five. The commit of step 1 holds the first versions, but I made it after step 2 had begun, and wrote them back as they had been. The late picture arrives after 800 milliseconds, a number I chose before I knew how long the verifier waits.

## How long it took

About an hour of one agent's work. The whole walk took 11 minutes on a busy machine. Each old commit took 20 to 60 seconds, all ten under 5 minutes.

## Not proven

- **How it does on faults that nobody knows.** These thirteen were known. The design's next step, a blind count on new pull requests, is for that.
- **That the pages are like the real ones.** A page is one way to meet a fault. Another page for the same fault could be found or missed differently. The reviewer tried two. `562-table-flat` shows the table 9 pixels high, and the list of old faults says 0: with a description of seven lines it is 0, and the verifier reports it before the repair and not after. `540-group-button` with a link in the place of the button is found too. Neither changes the count.
- **Anything but Chromium.** The verifier draws in one browser.
- **That a second judge would agree** with each line of `judged.tsv`.
- **That "certain" is always right.** On `550-list-jumps`, before and after the repair, it is certain that the panel's first words "cannot be scrolled to". They can: the panel moves with the page, and comes back when the page is scrolled back. None of our samples has this case.
- **That nothing is wrong where it is silent** on our samples. I judged what it said, not what it did not say.
