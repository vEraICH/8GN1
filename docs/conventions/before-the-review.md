# Before the review

What a builder tries before it asks for a review. The list is made of real findings: on 28 December 2026, two in three points of our reviews were a component that failed in one of these situations, and nobody had told the builder to try them.

Go through part 1 in a real browser, with a small page of your own. A test in jsdom does not count here: it knows no layout, no focus ring and no window. Then put the answers of part 4 into your pull request.

## First, four moves

Try these on everything new that a person can do with your part, before the list below (the owner, 1 January 2027). In the last days only 4 of 25 pull requests passed their first review without a repair, and most faults were one step beside the straight way.

| Move | For example |
|---|---|
| **Do it twice** | Open, close and open again. Press twice. Delete two rows, one after the other. |
| **Do it fast** | Type faster than the list can follow. Press Enter before the answer is there. |
| **Stop halfway** | Let the finger slide off. Press Escape in the middle. Leave a word half written. Undo. |
| **Go somewhere else** | Open another menu right after the first. Go to another field, another mode or another page, and come back. Save, and open what was saved. |

Write one line for each move into the pull request: what you did and what you saw.

## 1. The hard cases

Try each one that can happen to your part. "Does not apply" is an answer, with a reason.

**Inside and beside other parts**

1. In a `Dialog`, a `Popover` and the shell's drawer. Escape and a press beside close one thing at a time, the upper one.
2. With a `Popover`, menu, `Combobox`, `Dialog` and toast opened from inside it. Each is seen, can be pressed, and gives the focus back.
3. In a `<label>`, a `<form>`, a `<fieldset disabled>`, a clickable table row and a link. One press does one thing.
4. Inside the client's own component, a fragment, a condition and a list; with `Density` or a `Tooltip` around it. Around a button that opens a panel too: open it, close it with Escape.
5. With `asChild`: a link, a router's link that prevents the event, a button, something else. The caller's `ref`, `id`, `className` and events arrive, once.
6. Two of it on one page.

**Data and time**

7. No data, one, very many. The same name twice. A value that is not in the list.
8. Data that comes late, is loaded again, or changes while it is open. What the person did stays as they left it. A part of it that the app adds later, such as a navigation after sign-in: in Firefox and Safari too, where a class name with `group-has-` may not be drawn again.
9. The owner of the state answers late, or refuses.
10. The part, or the thing that has the focus, is disabled or taken away while it is open.
11. A double tap, a held key, a press in the middle of a movement.

**Room**

12. 320, 390, 640 and 1280 wide, and a very low window. The page never scrolls sideways.
13. A very long name, one very long word, a long name beside a short one.
14. In a narrow box, in a flex row, and where scroll bars take room. First drawn in a hidden place, such as a closed tab, and shown later.
15. Resized, or turned, while it is open; and back again.

**Keys, touch and hearing**

16. Everything by keyboard alone. After closing, choosing and removing, the focus is on something useful and never lost to the page. Where the client or the person put it, it stays, also on a row, a card or a section around the button that can take the focus itself. Words that the person has selected stay selected: moving the focus drops them in Safari.
17. A finger that scrolls and one that taps; the keyboard on the screen. Two small buttons side by side: each press hits the one it is on.
18. What the browser's accessibility tree says: a name, a state, each thing once.
19. Enter and Escape that end a word in Japanese: `isComposing`, and key code 229 for Safari.

**The page around it**

20. Drawn by a server, before the code runs and after: no warning, no jump. With code that comes late, in `Suspense`.
21. React 19 and 18.3, in `StrictMode`.
22. Light and dark, forced colours, less movement, right to left, text at 200 %, both densities. In forced colours, what is chosen, pressed or invalid is still told from what is not: ask with `toldApart` (`packages/ui/screenshots/told-apart.ts`), and ask it about two that should look the same too.
23. Old beside new, when it replaces something: everything a client could do before works, or is named in the changeset.

Browsers: Chromium always. Firefox and WebKit as well for anything with a panel, a focus or measured text. The iPhone comes later, for many pieces at once: say in the pull request what a finger should try there.

## 2. Tests that can see it

- **Every fault you repair gets a test that fails without the repair.**
- **When a check is red, look for the cause.** Never change the sample, its numbers or the test to make it green. On 30 December 2026 a picture differed on GitHub by eleven pixels, and other numbers in the sample made it pass. The cause was in our own code. If you do not find it, say so and stop.
- **What only a browser can see is tested in a browser:** cut or overlapping words, the place of a panel, what lies on top, the focus. Such a test goes in a file `packages/ui/screenshots/<name>.spec.ts` (`chart-text.spec.ts` is the example), where it fails the run on GitHub by itself. GitHub runs it in WebKit and Firefox too, as information: the run stays green, so read the summary of those two parts. A picture fails the run too, also by one pixel: its file is named in `PICTURES` in `playwright.config.ts`, and its name ends in `/ light` or `/ dark`. When it does, look at the pictures in the run's files (the artifact `pictures`), and draw them again only when the change was meant. GitHub draws them as our machines do, to the pixel (tried on 31 December 2026 on the 36 pictures of one change), so a new picture may also be taken from there: download `pictures` from the run's page, look at each `<name>-actual.png`, and copy it over `screenshots/__screenshots__/linux/<desktop or phone>/<name>.png`, the folder it was in saying which. These steps are not tried yet: a cloud session cannot download a run's files as its network is set today. Where many pixels changed, that picture is the first drawing, which is now and then a few pixels off: the next run says so. Look once at the list of the run that your test is not skipped there. And `test.skip(({ viewport }) => viewport!.width < 640, "why")` keeps a file to one width.
- **Plant ten faults of your own** in the lines you wrote, one at a time, and run the tests. Say which were not caught. First make sure your script can tell caught from missed: plant one that must be caught.
- **No test takes more than two seconds alone.** A busy machine is three times slower, and at five seconds the test is stopped. Split it; do not give it more time.

## 3. The changeset

It tells a client everything they will meet. **The client comes from the newest version on npm, not from last week's `develop`:** "before" means there, and what was never published is not "before". Write only what is different now because of your change. Before the release one agent reads all changesets against the newest version on npm, once, and makes them one text (the owner, 1 January 2027): a reviewer corrects a changeset only where it is wrong, not where it could be said better. Go through this form and leave out what is empty:

| Ask | Write |
|---|---|
| What is removed or renamed? | Old and new, in a table: components, options, types, import paths, docs paths |
| What looks different? | Old and new in pixels and colours, in both densities, on a phone, in light and dark |
| **What breaks without an error?** | The most important one. What worked before and now does nothing, or does something else |
| What must the client add? | A provider, a name, an option |
| What do their own tests notice? | A role, a name or a number of elements that changed |

Then read the component's instruction file as somebody who has never seen the component, and write one small screen from it alone. Repair the text where you had to look at the code.

## 4. In the pull request

**First, what your change could break beside it.** Name three things that worked before and that your change could break, not the thing you repaired. Try each one before and after your change, and write down both. On 31 December 2026 this was the most common finding of a night: a repair for large text made the page scroll sideways at the usual size, a repair of Undo took the cursor out of other fields, and a repair of printing left a page with a full-size map blank.

**Then the cases that matter.** The order names five to seven of the hard cases for this task. Each gets a proof: the name of the test, or what you did and what you saw. If the order names none, ask.

**Then the other cases,** in one line: "The others: does not apply", with a word on any where that is not plain, and the ones you did not try.

- "Right" and "unchanged" count only when you tried it, or when a test that you name covers it.
- "Not tried" is honest and welcome. The reviewer starts there.
