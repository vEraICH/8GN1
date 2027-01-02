# The iOS check

Presses the phone page in real mobile Safari, in Apple's simulator, on the oldest iPhones we support: **iOS 17.0** and **iOS 18.2**. The touches are real ones, made by Apple's own test tool. Every overlay must pass here before it is merged ([decision 7](../../../docs/decisions/0007-native-and-plug-in.md)).

A browser built for the desk is no proof for a phone. Playwright's WebKit 18.2 passed a popover that froze a real iPhone on iOS 18.2.

## Start it

```
node research/overlays/ios/start.mjs PULL COMMIT                  everything, on iOS 18.2
node research/overlays/ios/start.mjs PULL COMMIT press slash      only these parts
node research/overlays/ios/start.mjs PULL COMMIT 17.0             everything, on iOS 18.2 and 17.0
node research/overlays/ios/start.mjs PULL COMMIT press 17.0       only this part, on both
```

It waits until the pull request's head on GitHub is that commit (all 40 signs), writes what to ask into the pull request's text, puts the label `ios-check` on, finds the run, and fails when the run is on another commit. Run it again to start a second run: it takes the label off first. It refuses while a run of that pull request is still going. It needs `gh`, signed in.

**What to ask** stands in one line of the pull request's text, at the start of the line: `iOS check asks: press slash`, or `iOS check asks: 17.0`. No such line asks for everything on iOS 18.2. A name that is not below, or two such lines, stops the run before anything is asked. The script writes the line and takes it away again.

By hand: set or remove that line, then put the label `ios-check` on the pull request, only when its head on GitHub is your new commit. To run it again, take the label off and put it on again. Before you read a result, look at the commit it ran on. GitHub tests that commit joined with `develop` as it is at that moment, so two runs of one commit can differ by what was merged in between: the log of a job says both after `HEAD is now at`. It never runs by itself.

A button to start it by hand appears on GitHub only when the file is on `main`. It has one field, for the same words.

**Parts.** `dialog`, `drawer`, `editor`, `find`, `people`, `several`, `hover`, `menu`, `popover`, `section`, `blind`, `toast`, `top`, `settings`, `popovers`, `press`, `link`, `slash`, `charts`, `scroll`, `buttons`, `dialogs`, `message`, `tabs`, `known`. [`parts.mjs`](parts.mjs) says which test each one is. `blind` is the check of the check, see below.

**The full run** is two jobs side by side, each with half of the questions, on a simulator of its own. A new test must be given a half in `parts.mjs`: until then no run starts, and `Check` is red.

**Some parts** are one job. They are for asking again after a repair. **Such a run is red also when every answer is good**, and it is never a pass.

**iOS 17.0** is asked only when you ask for it, in the last run of a pass. What it says goes to [#353](https://github.com/vEraICH/8GN1/issues/353).

**How long.** Before its first question a job needs 10 to 20 minutes, mostly to start the simulator. The questions of everything took 39 to 49 minutes in one job, and a half took 26 to 34. The summary of a job gives the seconds for each part: move a test to the other half in `parts.mjs` when the halves drift apart.

The start fails now and then: Apple does not send the simulator, Xcode does not find the phone, or Apple's test tool stops before its first step. The check tries each of them again by itself. If that does not help, it says "the start failed". An answer is never asked twice, but for one in the Markdown editor, see "Asked again" below.

## Read it

Open the run. **The box of the whole run** says whether it passed. Under it each job has a box, and the same words stand in its summary.

The box of the whole run:

| It says | It means |
|---|---|
| **PASSED on iOS 18.2 and 17.0** | The full run on both: every job is good. This is the last run of a pass |
| **PASSED on iOS 18.2** | The full run without iOS 17.0: both halves are good. The last run before `main` asks 17.0 too |
| **NOT PASSED** | The full run, and at least one half is red, was stopped or never started |
| **SOME PARTS ONLY, NEVER A PASS** | Only some parts were asked. Read the jobs' boxes for what they answered |
| **NOTHING WAS ASKED** | The run could not be planned, such as a misspelt part. Read the first job |

The box of a job:

| It says | It means | Do |
|---|---|---|
| **HALF 1 OF 2 IS GOOD** | Every question of this half was asked, and every answer was right | Read the other half. Alone this is no pass |
| **SOME PARTS ARE GOOD, AND THIS IS NO PASS** | The parts asked for are right. The job is red | Nothing for these parts |
| **THE POPOVER FAILED**, or **THE HOVER CARD**, **THE TOOLTIP**, **THE COMBOBOX**, **THE COMBOBOX WITH SEVERAL**, **THE PEOPLE PICKER**, **THE MENU**, **THE TOAST**, **THE DIALOG**, **THE SECTION**, **THE DRAWER**, **THE MARKDOWN EDITOR**, **THE TOP FRAME**, **THE TABS** | It was pressed, and an answer was wrong. A part that gave no answer is named beside it | Repair our code. Do not run it again to get a pass |
| **THE START FAILED** | Nothing was asked. It says nothing about our code, and it is no pass | Read the reason next to it. Mostly: run it again |
| **NOT CLEAR** | It was asked, and the run ended badly without a wrong answer about our parts: it stopped halfway, a page did not open, a part asked nothing, or the check is blind | Read the lines and the log |

In a run of some parts these words begin with `SOME PARTS:`.

The list of checks on the pull request shows only a red cross. Open the run to see why.

Under the heading stands one line for each question: `good`, or `WRONG`. It begins with the part: `package` is the Popover, `card` the hover card, `hint` the tooltip, `find` the Combobox, `several` the Combobox with `multiple`, `people` the PeoplePicker, `menu` the menu, `toast` the toasts, `dialog` the dialog, `section` a section of the shell's folded navigation, `drawer` the shell's navigation on a phone. `known` and `seen` are facts that do not decide. The artifact of each job has a picture after each step, `story.txt` with every event the page saw, and for a frozen or silent page the stack of its process.

**Three known ones** (0.2.0, [#582](https://github.com/vEraICH/8GN1/issues/582)): [#671](https://github.com/vEraICH/8GN1/issues/671), [#673](https://github.com/vEraICH/8GN1/issues/673) and [#800](https://github.com/vEraICH/8GN1/issues/800). Each is still asked. Its `WRONG` line ends with `(known: #…)`, it does not fail the test, and the run can pass with it. The list stands in `PhoneCheck.swift` and in `report.mjs`, word for word. Any other line, other words, another test or a second time is as red as ever. A known one that comes back `good` is said in the job's box: take it off both lists. A known question that gave no `good` or `WRONG` line makes the job red. After the first line of #673, its two wheel lines that end `it came, and a tap beside leaves nothing` are the same fault and known too. "Filters did not open again" is not known: it is waited for 40 seconds, since in run 53240696058 the popover did open, and the simulator stood still for 8 and then 16 seconds.

The job's log shows the part of `story.txt` around each `WRONG` line, in a folded group "The diary around". So the cause can be read without the artifact. The long `state` lines are left out there.

## What it asks

Once for the Popover of the package, once for the trial:

- a tap opens it, for three buttons, beside its button
- a tap outside closes it, and the page's own last line says that everything worked
- a tap on a checkbox and in a text field inside the panel: the page goes on
- a second tap on the button closes it
- a finger that scrolls does not close it, and it follows its button
- the page moves by itself under an open panel, and it follows its button. The trial does not, and that is known

For the hover card and the tooltip, on a page of their own (`?show=hover`):

- a tap on a link, a button and a text field that have one: the tap arrives once, nothing opens, and the page goes on
- when the app opens one, it stands beside its control, and a tap outside closes it
- a finger that scrolls closes the tooltip and not the card, which follows its link, also when the page moves by itself

For the Combobox, on a page of its own (`?show=find`), **with the keyboard up**:

- a tap opens the list and brings the keyboard, high on the page, low on the page, in a dialog and in a popover: the list stands beside its field and wholly above the keyboard
- typing, by taps on the keys, leaves the matches, and the list still stands there
- a tap on a match chooses it, and the field has its words
- a finger that scrolls the list chooses nothing
- words that match nothing, and a tap outside: the chosen words come back

And with several choices (`?show=find&in=several`), the keyboard up as well: a tap on a match adds it and leaves the list open beside the field, and a tap on the small button at a chosen one takes it away, with the keyboard still up.

For the `PeoplePicker` with `inline` (`?show=find&in=people`): one tap on the name makes it the field and brings the list and the keyboard, a tap on a match makes it text again and sends the keyboard away, and after a second tap a tap outside leaves the name as it was.

For the menu, on a page of its own (`?show=menu`):

- a tap opens it beside its button, and a tap on an item arrives once and closes it
- a tap on a switch item turns it once and leaves the menu open, and a tap outside closes it
- an item opens a dialog: the menu is gone, and the dialog takes its answer
- a finger that slides a long menu moves it and chooses nothing, and then a tap on an item there arrives once
- a second tap on the button closes it
- a finger that scrolls the page does not close it, and it follows its button

For the drawer of the `Shell`, on a page of its own (`?show=drawer`):

- a tap on the menu button opens it from the left, and a finger that moves on it or beside it does not scroll the page
- a tap beside it closes it, presses nothing in the page, and the focus is back on the menu button
- after a scroll the menu button is still in sight, and the close button closes the drawer
- a tap on a place arrives once and closes it
- a toast over it is seen, a tap on its "Undo" arrives once, and the drawer stays open
- "More actions" opens, and a tap on an entry arrives once

For the toasts, on a page of their own (`?show=toast`), where they stay a minute:

- a toast comes over an open dialog, a tap on its "Undo" arrives once, and the dialog stays open and closes later
- a finger pushes one to the right, and it is gone, and the button under the finger was not pressed
- three stand in a pile with a failure whole above it, a tap opens the pile into a list, and a tap beside closes it

For the Markdown editor, on a page of its own (`?show=editor`), **with the keyboard up**: a tap into the text and then two taps choose a word (a bare text box with none of our code, `bare-words.html`, is asked the same first: a `control` line that is `WRONG` is the check's own fault; what two taps do on a text nobody has touched is only noted, for both); a tap on a tool writes around it, and the focus and the keyboard stay in the text, in the rich editor and in the Markdown mode; "MD" keeps the keyboard; a block chosen from "Insert" is written and the focus comes back (whether the keyboard does is only noted); "Preview" shows and goes.

**Asked again.** Safari in the simulator sometimes takes no word with two taps, and sometimes lets the press after them come to nothing: the button gets `pointerdown` and `pointerup`, and no `mousedown` and no `click`. A bare page does it too, and the editor's page far more often ([#554](https://github.com/vEraICH/8GN1/issues/554)). Then the word and Bold are asked again on a **new page**, at most three pages. A fault of ours that does the same every time is wrong on all three. A page that has frozen is not left behind: that is wrong. Each new page has a line that begins with `again`, the log shows the diary around it, and the run says under "Annotations" how often it happened, also when it passed: a fault that comes only sometimes can hide behind it. No button is pressed a second time on the same page, but for one: the first press on "Link" or "More" after the two taps, in the questions about the link. If it got no click at all it is made once more, and that has a line that begins with `again` too. A later press that is lost is wrong. Two buttons that are made wrong must be found on this page in every run: one that does nothing, and one that eats its first press.

For the dialog, on a page of its own (`?show=dialog`):

- a tap opens it in the middle
- with a tap in its text field the keyboard is there, the dialog stands whole and in the middle of what is left, a letter arrives, and one tap on Save above the keyboard is enough
- a tap on the dialog's own ground while the keyboard is up leaves it open
- when the app moves the page and closes the dialog, the page stays where the app has put it
- a finger that pushes the backdrop or the dialog does not move the page behind
- a tap on the backdrop closes it, and the button of the page that lies there hears nothing
- in a large one a finger moves the list and not the page, and a tap on the cross closes it

For a section of the shell's folded navigation, on a page of its own (`?show=section`). An upright phone never folds the navigation, so this page is drawn 720 pixels wide and Safari shows it smaller, as it does with a page made for the desk:

- a tap on its icon opens the panel beside it, a tap on a place in it arrives once, and the panel is gone
- a tap outside closes it, and so does a second tap on the icon
- a tap on another section's icon closes it and opens that one

The check waits up to 20 seconds for a field or a list of the Combobox, a menu or a section to open, and goes on as soon as it has. The machine is sometimes so busy that a tap reaches the page seconds late.

So that this patience does not hide a slow component, the page measures each of these openings by its own clock, from the finger to the open panel. A `seen` line gives the time, and says for how much of it the page's script stood still (a gap of more than 350 ms). Without those stops, more than 2 seconds is `WRONG`. In 152 openings of earlier runs the slowest took 0.7 seconds. The Popover, the hover card and the tooltip are not timed: the check waits only 4 seconds for them.

The time stands in the page's `state`, which is sent again every 400 ms. So a lost message loses no time. If there is still none, the `WRONG` line says how many touches the page saw, how each clock ended, and how many of the page's messages were refused or lost.

A component that keeps the script itself busy for seconds looks the same as a busy machine. It is not `WRONG`, but the `seen` line shows it.

Every page is opened with a number in its address (`nr`). For each question Safari starts again and loads its last tab once more, sometimes seconds after the new page. The number tells the two apart, so the check never watches the old one. `story.txt` says when an old tab came.

Low on the page Safari slides the page to show the field. iOS 18 then draws a fixed box as much too high, and `offsetTop` names the slide although every place is already counted from the edge that is seen. `packages/ui/src/lib/place.ts` measures where its panel really stands because of it.

And for the check itself. A list that is made to open 3 seconds late (`v=slow`) must be too slow; this line begins with `planted`. And a bare page with `popovertarget`, with none of our code, must freeze on iOS 18.2 (WebKit bug 285811). If it does not, the check is blind.

Two more pages of this kind have none of our code either. One sleeps for 9 seconds after a tap (`v=quiet`) and must be called slow, not frozen. One turns in a circle after a tap (`v=loop`) and must be called frozen, on both versions. And on the page that opens late, the first three messages with the time do not arrive, two lost and one refused: the time must still come. That is why a `seen the check's own messages` line for `v=slow` is right. For another page it means that the machine lost words.

What a scroll does is only asked when the finger has scrolled: if it did not, a `seen` line says so and the finger drags once more, and if it did not then either, the line is `WRONG scroll`, which makes the run `NOT CLEAR` and names no part, so a part that wrongly holds the page still reads the same way.

## The pieces merged since 30 December

The questions that begin with `testZ` are the iPhone pass ([#582](https://github.com/vEraICH/8GN1/issues/582)), on scenes of their own (`?show=pass`, `pass.tsx`) and on the editor's page. In a job they run after the others, and each says `WRONG time` with "no time left" when the run has used 50 of the 60 minutes that the workflow gives to the step. That names no part, so the run reads as **NOT CLEAR**.

- a screen's settings behind a gear: a switch, a choice, a dialog, a scroll, and the gear in an app's bar
- popovers and dialogs: the first tap on a popover's button after a dialog, one that is open from the start, and the drawer over an open popover
- one press closes one thing: a menu, a popover and a list in a popover, on a page, in a dialog and in the drawer. A date's wheel too, where the tool sees one: up to now a tap on the date in a popover has brought none, and whether that is the simulator or our `DateField` is not known
- the editor's link, also behind "More", and the slash, also in a dialog
- charts from right to left: no sign on the wrong side
- a dialog whose field is far down, upright and sideways, and wide tables and code under a finger
- small buttons close together
- a dialog's buttons with larger text, and a navigation at the top on a phone that is turned
- an editor whose message goes at the tap that puts the cursor in it: the cursor stays where the finger put it
- a row of tabs that does not fit: a swipe moves it and chooses nothing, and a swipe upwards from it moves the page

The last one only counts: how often a letter typed into a dialog did not arrive, a closed dialog was still there ([#564](https://github.com/vEraICH/8GN1/issues/564)) and a press came to nothing ([#554](https://github.com/vEraICH/8GN1/issues/554)), in how many tries. Its lines begin with `known`, and it stops when the run has used 46 minutes.

The workflow names the part only for the words it knows. A `WRONG` line that begins with `chart` or `touch` reads as **NOT CLEAR** in the run's title: read the lines.

Not asked, because the tool cannot: Android, a keyboard for Japanese, VoiceOver, the phone's own text size, suggestions above the keyboard and its capitals after a new line, and how a thing feels, such as a grey flash under a finger.

## A picture in the log

Where a line of these questions fails, the check writes a small picture of the screen into the diary: lines that begin `seen picture NAME 1/7`, in base64. Take them from the list of answers in the log, or from `story.txt`: "The diary around" cuts long lines. Join the pieces in order and decode them to get a JPEG.

## The diary

`story.txt` has every event the page saw. Beside the touches it has `keydown`, `beforeinput`, `input` and `focusout`, each with its key, its data and what the field then holds. So a letter that did not arrive can be told: did it reach the page or not.

## Frozen, or only slow

A sign of life is a word that the page has said **after the last touch came to it**: at least half a second later, by its own clock. On a slow machine a touch comes late, and what the page said before it says nothing about what the touch did. A touch that has not come in 10 seconds did not land on the page; a `seen` line says so.

A page that gives no such sign for 4 seconds is looked at, and its process decides:

- **It used more than half a processor in those 4 seconds:** the page `FREEZES`. `WRONG`, and the process is ended.
- **It used less:** it is only slow. The check waits up to 20 seconds more. When the page speaks again, a `seen` line says how long it was silent. When it does not, the line is `WRONG` and says the page `is SILENT`. Its process is not ended.

A Popover that did not open in its 4 seconds is looked at once more after an idle silence, and only then. A component that kept the page busy gets no more time than before.

The check counts the processor time at the beginning and at the end of the silence. The number that `ps` gives is an average that lags behind. It is only written down.

## What it does not show

A simulator is not a phone. Its times find a component that waits for seconds, and say nothing about the speed of a phone. It says nothing about VoiceOver, a keyboard from another maker or a real finger. A run counts only for the two versions it names.

| File | What it is |
|---|---|
| `PhoneCheck.swift` | The questions |
| `parts.mjs` | The parts, the two halves, and what a run is asked for |
| `report.mjs` | The words at the end |
| `start.mjs` | Starts a run on the commit that is meant |
| `*.test.mjs` | The tests of these three, in `pnpm test:tools` |
| `server.mjs` | Stands between Safari and the page, and writes down what the page saw |
| `App.swift`, `Check.xcodeproj` | An empty app. Apple's test tool needs one |
| [`ios-check.yml`](../../../.github/workflows/ios-check.yml) | Gets the simulator and starts it all |
