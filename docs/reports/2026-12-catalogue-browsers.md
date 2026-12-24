# The catalogue site in Safari and Firefox

24 December 2026. Task #94. Site built from `102c2ba` on `develop`.

## Result

**The site works in Safari and Firefox and looks almost the same as in Chrome.** Six faults were found. Only one depends on the browser: the top bars have no blur in Firefox and Chrome. The other five are in all three browsers.

| Fault | Safari | Firefox | Chrome | Issue |
|---|---|---|---|---|
| The rise-in motion never runs on the built site | yes | yes | yes | #108 |
| No blur behind the top bars and the find box | **no, it is right** | yes | yes | #109 |
| On a phone, opening the code pushes the page past the screen | yes | yes | yes | #110 |
| "Instructions" scrolls its heading under the bars | yes | yes | yes | #111 |
| Arrow keys in the find box go out of view | yes | yes | yes | #112 |
| A list number stands on a line of its own | yes | yes | yes | #113 |

The first two come from the build, which rewrites two rules in `site.css` into something browsers do not accept. The source is right, so reading it does not show the fault.

## What was used

| | |
|---|---|
| Safari | 27.2, the real one, on macOS 27.2 |
| Firefox | 162.0.2, the real one, without a window |
| Chrome | Chrome for Testing 161, without a window, to compare with |
| WebKit | Playwright's build, 27.2: Safari's engine, not Safari itself |

Safari did not accept remote control: the setting was on and Safari was restarted, but each session timed out. So a local page in Safari loaded the site in a frame, ran the checks and sent the answers back. The Safari pages were looked at on screen. **The pictures marked "WebKit" are not from Safari.**

## Pages

The landing page, Button, Table, the Forms group, Get started and the manifesto, at 1280 and 390 pixels wide, light and dark: 24 views in each browser. In all of them every part of the page is there, the theme is right and nothing scrolls sideways.

## What was tried

| | Safari | Firefox | Chrome |
|---|---|---|---|
| Find box: open, type, arrow, Enter, no match, Escape | works | works | works |
| Find box: Command K | works | works | works |
| Brand colour, then dark, then the default | works | works | works |
| "Show the code" | opens; #110 on a phone | same | same |
| Copy, then paste back | **WebKit only:** works | works | works |
| Phone-width frame, light and dark | works | works | works |

In Safari the presses and keys were made by a script inside the page, not by a hand on the keyboard.

## The differences, with pictures

**Motion** (#108). Left, as built. Right, with the rule as `site.css` has it: the cards fade in as they arrive.

![Motion as built and as written](2026-12-catalogue-browsers/motion.png)

**Blur** (#109). "Samples" shows through the bar. In Safari it is a soft shade.

![Text showing through the top bars in Chrome and Firefox](2026-12-catalogue-browsers/blur.png)

**Code on a phone** (#110).

![Code and sample cut off at the right](2026-12-catalogue-browsers/code.png)

**Heading under the bars** (#111).

![The heading Instructions for agents half covered](2026-12-catalogue-browsers/anchor.png)

**Find box** (#112). After 20 presses of the down arrow, no row is marked.

![The find box with no visible choice](2026-12-catalogue-browsers/find.png)

**List numbers** (#113).

![List numbers above their text](2026-12-catalogue-browsers/list.png)

### Differences that are not faults

- The six badges on the landing page take three rows in Firefox and two in the others. The tile grows to fit.

  ![Badges in three rows in Firefox](2026-12-catalogue-browsers/bento.png)

- Text breaks in slightly different places, for example in the manifesto's table on a phone. Pages differ in height by 36 pixels at most.

  ![The manifesto table in three browsers](2026-12-catalogue-browsers/mtable.png)

## Motion

| | Safari | Firefox | Chrome |
|---|---|---|---|
| Rise-in, as built | does not run | does not run | does not run |
| Rise-in, with the rule put back | runs | runs | runs |
| Smooth scrolling | runs | runs | runs |
| With "reduce motion": no smooth scrolling, no effects | **WebKit only:** right | right | right |

The rise-in could not be judged on the built site, because it does not run. It should be looked at again after #108, with "reduce motion" too.

## What was not checked

- "Reduce motion" and copy in Safari itself. The first needs a change to the Mac's own settings.
- **Motion by a person's eye, live.** It was read from measured values and still pictures.
- An iPhone or an Android phone. Phone width was a 390 pixel view on the Mac.
- Older versions of the browsers, and the other 40 component pages.
- The published site. This was the same build, served on the Mac.
