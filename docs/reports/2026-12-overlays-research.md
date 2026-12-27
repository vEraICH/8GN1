# Can the overlays stand on the browser's own parts?

27 December 2026. Task #234. Research: nothing here ships. Code: [`research/overlays/`](../../research/overlays/README.md), run on `develop` at `50f9ac7`.

## Result

**Yes, all six can, from iOS 17 on, and so on iOS 18.2. But on iOS 18.2 the browser does only part of the work.** It opens a panel, closes it on Escape, and draws it above everything else. Placing the panel beside its button, and closing it on a tap outside, are ours to write there.

- **One popover was built and works.** On the engine of iOS 18.2 it stood in the same place as today's in all 72 places tried, and looked the same to the pixel. **This was not yet tried on a real iPhone.** The page for it is ready.
- **Our own part is small.** Placing is 37 lines. The tap outside is about 5. That is not a library written again by hand.
- **Leave anchor positioning out for now.** It needs iOS 26, so our 37 lines must exist anyway. They match today's place exactly. The browser's own does not.
- **The dialog must move last.** Today's popover opens inside the browser's own dialog, but nothing in it can be pressed. This was so in all six browsers with the popover feature.
- **iOS 16 is lost.** On that engine the trial, as written, leaves the whole page empty.
- **Moving one overlay saves almost nothing by itself.** The six share their machinery. Without Popover, Radix still weighs 53.0 of 54.2 kB. The gain comes with the last one.

**Recommendation:** move them, on the popover feature with our own placing, in this order: popover, hover card, tooltip, menu, toast, dialog. First let the owner press the trial on their phone.

Run it:

```sh
node research/overlays/run.mjs
```

## The six

"Lines" are code without comments. Popover is counted. The others are estimates from what it taught us, and each assumes the placing file is there already.

| Overlay | What the browser gives | What we write | Rough size | Oldest Safari and iOS |
|---|---|---|---|---|
| **Popover** | Opening, Escape, top layer, tap outside from iOS 18.3 | Placing, tap outside before 18.3, where focus goes, telling React | **165 lines, and 27 of CSS. Built** | 17 |
| **Hover card** | Top layer | Opening on hover, both waiting times, the way from the button to the card, closing | 60 to 80 | 17 |
| **Tooltip** | Top layer | Opening on hover and on focus, the wait, the short time in which the next one opens at once, Escape, the link to its button for a screen reader | 70 to 90 | 17 |
| **Menu** | Top layer, Escape, tap outside from 18.3 | Arrow keys, Home and End, typing to find, the roles, the chosen item, the highlight under the pointer, closing on choice | 150 to 200 | 17 |
| **Toast** | Top layer | The time it stays, waiting while pointed at or focused, swiping away, a key to reach it, the queue, the announcement | 150 to 200 | 17 |
| **Dialog and Modal** | Top layer, the page behind goes dead, focus moves in and back, Escape, the backdrop | Name and description, a click on the backdrop, the page behind must not scroll, telling React, the closing movement | 80 to 110 | 15.4 |

More on the five that were not built:

- **Dialog.** The browser's `<dialog>` is the strongest part of all. A click on the backdrop needs our code until iOS 27.3. In the browser's dialog, Tab can also reach the browser's own bar. Radix keeps it inside.
- **Menu.** The browser has nothing for moving through items. This is the largest piece of work, and where mistakes hurt keyboard users most. Ours has no submenus today, which keeps it small.
- **Tooltip and hover card.** A popover of the ordinary kind closes other open ones. A tooltip must not close the menu beneath it. The kind made for this, `hint`, needs iOS 27.3. Until then we use the `manual` kind and close it ourselves. Opening on hover exists only in Chrome.
- **Toast.** Beside the browser's own dialog, a toast in the top layer is visible, but **its button cannot be pressed**. Measured in the same six browsers. A toast with "Undo" must be drawn inside the open dialog.

## Old browsers

From the browser compatibility data of MDN, version 8.1.14 of 17 December 2026 [1]. Safari and iOS have the same numbers, except where the table says so.

| Part | Safari, iOS | Chrome | Firefox | On iOS 18.2 |
|---|---|---|---|---|
| Popover | 17 | 114 | 125 | Yes |
| Popover: a tap outside closes it | Safari 17, **iOS 18.3** | 114 | 125 | **No.** A fault in iOS 17 to 18.2 [1] [2] |
| Anchor positioning, as the trial uses it | **26** | 129 | 147 | **No** |
| Tooltip kind of popover (`hint`) | 27.3 | 151 | 153 | No |
| Dialog | 15.4 | 37 | 98 | Yes |
| Dialog: closing on a click outside | 27.3 | 134 | 141 | No |
| Opening on hover (`interestfor`) | No | 142 | No | No |

**The tap outside is the owner's phone exactly.** iOS 18.2 is the last version with that fault. The trial listens for the tap itself. To test this without an iPhone, the popover was switched to the kind that never closes by itself. A tap outside then closed it by our code alone, in all six browsers.

**Is it still "the browser's own parts"?** Yes for opening, closing and lying on top. No for placing. Placing is our own code until iOS 26 is the oldest phone we support.

## What was measured

Our Popover of today and the trial, on the same sample (`basic` of Popover), with the same presses. 23 questions in Chromium 161, Firefox 162, and WebKit 17.4, 18.2, 26.0 and 27.2. WebKit 16.4 was asked too, and has no popover feature.

**The same in every browser with the feature:** opens by click, Enter and Space. Focus goes to the first control. Escape and "Apply" close it, and focus goes back to the button. A second click closes it. A click outside closes it, and the thing clicked still gets its click. It follows its button when the page scrolls, is not cut off by a box around it, keeps the density of its region, and obeys an owner who opens it or refuses to close it. It works inside our Dialog of today.

**Place.** Nine spots near the edges, three alignments and one wider panel, at desk width (1280) and phone width (390): 72 places in each browser. No panel left the screen or covered its button.

| Placed by | Same place as today | What differs |
|---|---|---|
| Our 37 lines | 72 of 72, in every browser | Nothing |
| The browser, in Chromium 161, Firefox 162 and WebKit 27.2 | 51 of 72 | At an edge it lines up with the other side of the button (8 pixels here). Today's slides until it touches the edge. A wide panel on a phone is centred |
| The browser, in WebKit 26.0 and real Safari 27.2 | 34 of 72 | The same, and 2 pixels more gap when it opens upwards. The cause was not found |

**Look.** Border, corners, shadow and text are the same to the pixel wherever the two stood at the same fraction of a pixel. In WebKit 26.0, four pictures of the panel placed by the browser had another size and could not be compared.

**Safari 27.2 itself.** No script may press buttons there without a change to this Mac's settings, so the page checks itself: opening, focus, "Apply", opening by its owner, and all 72 places. All right with our placing. It also found a real fault that no other test had shown clearly: pressed before React was ready, the panel opened empty. That is repaired.

**Weight, compressed.** Popover with Radix: 26.6 kB. The trial: 2.3 kB, and 0.7 kB of styles. React and the helpers both use are left out.

## Lost and gained against Radix

| | Today, on Radix | The trial |
|---|---|---|
| **Closing movement** | Plays everywhere | Plays in Chromium only. Elsewhere the panel is gone at once |
| **Tab past the last control** | Goes round to the first (Chromium and Firefox) | Leaves the panel, closes it, and goes to the next thing on the page |
| **Shift and Tab before the first** | Goes round to the last (Chromium and Firefox) | Goes to the button. The panel stays open, except in WebKit 17.4, where focus went further back and it closed |
| **Tab in WebKit** (with Option, as Safari does by default) | The panel closes and focus is lost to the page, or goes to the next button | As above |
| **Next after the button, when a screen reader moves on** | The rest of the page. The panel is at the very end | The panel |
| **Inside the browser's own dialog** | Opens, cannot be pressed | Works |
| **Before the page's code has loaded** | A press does nothing | The browser can open the panel, but it is still empty |
| **iOS 16, Chrome before 114, Firefox before 125** | Works (WebKit 16.4 measured) | The whole page stays empty (WebKit 16.4 measured) |
| **Options** | Many: distance to the edge, own boundaries, arrows, hooks for each way of closing | Side, alignment, distance |

What a screen reader is told is the same in both: a button that opens a dialog, open or closed, and a panel with the role of a dialog and no name. The missing name is a fault of the sample, in both.

**One trap while both live together.** The browser and Radix both hear Escape, and without care one press closes the native panel *and* the Radix dialog around it. Three lines in the trial prevent it. They must stay until the dialog has moved.

## The order

1. **Move the two class names first.** Popover and hover card take their look from the menu's file, and with it all of Radix's menu. Until the names have a file of their own, a native popover still brings Radix along.
2. **Popover.** It is built, and it brings the placing that the next three need.
3. **Hover card, then tooltip.** Small, and nothing depends on them.
4. **Menu.** The largest. Test it with the keyboard and a screen reader.
5. **Toast, then dialog.** Dialog last, for the reason above. Toast must know how to be drawn inside it.

## The second way: our own code only

The same popover with nothing newer than iOS 16. **Not built. About 200 to 230 lines, against 165 and 27 of CSS.**

| | Lines |
|---|---|
| Stays: parts and props, placing, tap outside, focus | about 130 |
| Goes: telling React and the browser about each other | −35 |
| New: drawing the panel at the end of the page | +10 |
| New: who is on top, and who hears Escape and the tap first, when overlays lie inside each other | +40 to 60 |
| New: staying until the closing movement has ended | +20 to 30 |

It would win iOS 16 and the closing movement in every browser. It would lose the top layer, and with it the safety: we would again decide who lies on top, and it would be dead inside the browser's own dialog, as Radix is. The extra lines are few, but they are the hard ones, and all six overlays would rest on them.

## What was not checked

- **No real iPhone.** WebKit 18.2 here is the engine on a Mac. It has the same missing parts, but not the iPhone's touch. Its fault with the tap outside was imitated, not seen.
- **VoiceOver was not heard**, on the Mac or on a phone. Only what the page hands to it was compared.
- **Real presses in Safari 27.2:** Escape, a click outside and the Tab key were tried in Playwright's WebKit, not in Safari itself. Safari's window was also not in front during the check.
- **Phones with the keyboard open, a page that is zoomed in, and right-to-left text.** The placing does not handle them, and nobody looked.
- **React 18.** The trial ran on React 19.
- **Dark theme**, and panels taller than the screen.
- **The five other overlays** are on paper. Only the two facts about the browser's own dialog were measured.
- **The table of versions** is MDN's. Of it, only the popover feature and anchor positioning were tested here, in the versions named above.

## For the owner

1. **Is iOS 17 the oldest phone we support?** Recommended: yes. If iOS 16 must work, choose the second way.
2. **May the closing movement go, outside Chromium?** Recommended: yes for now. It lasts 120 milliseconds, and opening still moves.
3. **Press the trial on your phone.** On this Mac: `node research/overlays/run.mjs --phone`, then open the address it prints on the phone, in the same network. The page checks itself with one press and lists five things to try by hand. The second one, the tap outside, matters most.

## Sources

[1] MDN browser compatibility data, <https://github.com/mdn/browser-compat-data>. Its entry for `popover` says of iOS 17 to 18.2 that popovers are not dismissed when the user taps outside them.
[2] WebKit bug 267688, <https://bugs.webkit.org/show_bug.cgi?id=267688>.
[3] Radix Primitives, what each part does, <https://www.radix-ui.com/primitives/docs/components/dropdown-menu>, and the pages for toast and tooltip.
