# Decision 2: screenshots with Playwright Test and a sample harness

23 December 2026. Made in task #18.

## Decision

Screenshots are taken and compared with [Playwright Test](https://playwright.dev) (`toHaveScreenshot`). A small Vite page, the harness, renders one sample at a time in a real browser.

## How it works

1. Each component keeps its samples in `<name>.samples.tsx`. Every named export is one sample.
2. The harness page renders one sample, chosen by the address: component, sample and theme.
3. The test reads the sample files, and for every sample takes one screenshot per theme (light, dark) and per screen size (desktop 1280px wide, phone 390px wide).
4. Each screenshot is compared with its stored baseline. Any differing pixel fails the test.

Commands, run in `packages/ui`:

- `pnpm screenshots` compares against the baselines.
- `pnpm screenshots:update` writes new baselines. Only do this on purpose, and say why in the pull request.

## What was tried

Playwright 1.66 with its headless Chromium, on Linux, with the placeholder component.

| Requirement | Result |
|---|---|
| Renders at 1280px and 390px | Yes, as two Playwright projects |
| Two renders of the same sample are identical | Yes: 6 of 6 pass on a second run |
| A change is caught | Yes: changing one corner radius from 6px to 7px failed all 6, reporting 2 differing pixels |
| New samples are covered without editing the test | Yes: the list is read from the sample files |
| Runs in the cloud environment | Yes: the browser (132 MB) downloaded and ran |

## Why this approach

- A real browser renders the real component, including parts that only exist after the page runs, such as dialogs and menus.
- The comparison, the baselines and the report of what differs are built in. Nothing of our own to maintain.
- The same harness can later feed the catalogue, because both render the same sample files.

## What was not tried

- Other tools, such as the browser mode of the test runner or a hosted visual-testing service. Playwright met every requirement first, and a hosted service would add a cost and an account.
- Mac and Windows.
- The real components and the real theme. The placeholder theme is empty, so today the themes produce the same image.

## Things to know

- **Baselines are per operating system.** Text is drawn slightly differently on each, so the baseline path includes the platform (`linux`, `darwin`, `win32`). An image made on one is never compared on another.
- **The tolerance is zero pixels.** That is right for proving an exact match. If machines of the same kind ever disagree by a pixel, raise it deliberately, in its own change.
- **Fonts.** The harness uses whatever fonts the machine has. Once the real theme names its fonts, the harness must load them, or screenshots will differ between machines for a reason that has nothing to do with the components.
- The six placeholder baselines are removed with the placeholder component.

## Later change

The tower theme was removed on 23 December 2026 (task #36). Screenshots now cover light and dark.

## Added in task #50: source mode and the match command

24 December 2026.

The screenshot match asks one question: does our code draw every sample exactly as the source package's code does? Two additions answer it.

**Source mode.** When the environment variable `SOURCE_UI_SRC` points at a copy of the source package's `src` folder, the harness answers every import of one of our component, `lib`, token or theme files with the matching source file. Sample files and the harness stay ours. The source keeps its components flat and ours are in folders; source mode maps one to the other, and stops with an error naming the file if the source has no match.

**The match command.** In `packages/ui`:

```
pnpm screenshots:match
```

1. Renders every sample in source mode into `screenshots/.match/`.
2. Renders every sample with our code into `screenshots/.match/ours/`, and compares the two sets of picture files byte for byte (changed in task #57, see below).
3. Prints how many match and lists the ones that differ. It exits with an error if any differ.

Both renders happen on the same machine, one after the other, so differences between machines cannot show up.

**What stays private.** The source copy goes in `packages/ui/.source/src`. That folder and `screenshots/.match/` are git-ignored and are never committed. Keeping the copy inside `packages/ui` lets its imports of third-party packages resolve from our own installed versions, which the lock file keeps equal to the source's.

**How it was proved to work.** A match that always passes proves nothing, so the tool was tested by breaking the copy on purpose. Changing one corner radius in the copy's button made the button comparison fail (40 differing pixels). Changing one colour in the copy's theme made the badge comparison fail (112 differing pixels). With the copy restored, both pass.

**One change to the normal test.** After pressing a marked trigger, the test now recognises a toast by `data-swipe-direction`, an attribute the toast primitive itself sets, so the same test works in both modes. The committed baselines did not change.

## Corrected in task #57: what "zero tolerance" really was

24 December 2026.

**This document said "any differing pixel fails the test". Until task #57 that was not true.** A second agent, on a Mac, changed a button's corner radius from 6px to 8px in a copy of the source and the comparison still passed.

The cause: `maxDiffPixels: 0` limits how many pixels may differ, but another setting, `threshold`, decides what counts as different. It was not set, and its default (0.2) lets small colour and corner changes pass.

What changed:

1. **`threshold: 0` for the everyday check.** A pixel now counts as different as soon as its colour differs at all. One limit remains and is the tool's own: it leaves out pixels it takes for smoothed edges, so it can count fewer differing pixels than there are.
2. **The match compares files, not pictures-through-the-tool.** `pnpm screenshots:match` renders both sides into two folders and compares each pair of files byte for byte. Both sides are written by the same browser and the same picture writer on the same machine, so equal pixels give equal files. This has no blind spot.
3. **Every page is drawn again from nothing before its picture is taken.** The strict setting exposed three samples (the Markdown editor in light) that did not draw the same way twice: a few corner pixels differed by one or two colour steps from load to load. The page is first drawn with "Loading", then with the editor, and pixels from the first drawing could stay. The test now scrolls far away and back before the picture, which throws every drawn tile away. Six stored pictures were rewritten because of it; each changed by 30 to 45 pixels, by two colour steps at most.

How it was proved, on Linux:

| Change made on purpose | Everyday check | Match |
|---|---|---|
| Button corner radius, 6px to 8px | Fails, 4 of 4 | 4 of 4 files differ |
| One theme colour moved by 6 steps out of 255 | Fails, 4 of 4 | 4 of 4 files differ |
| Nothing | 556 of 556 pass, three runs in a row | 556 of 556 files identical |

Not known: why the first drawing leaves pixels behind. The fix removes the effect; the cause inside the browser was not found. One other picture (`dropdown-menu / pickOne / light` on phone) differed once across a large area before this fix and was identical in every later render; it was not seen again and is not explained.

## Corrected in task #384: the comparison is our own

28 December 2026.

The decision stands: Playwright Test and the harness take the pictures. What compares them has changed.

- **Why.** The limit named above, "it leaves out pixels it takes for smoothed edges", let a small change of a corner pass. Two official pictures were out of date and no run said so. Playwright has no setting for it.
- **What compares now.** `screenshots/same-picture.ts` compares every pixel. `toHaveScreenshot` is no longer used. Playwright's `toMatchSnapshot` still writes a picture that is missing or updated, and shows a difference it sees.
- **A second drawing.** A picture that differs by 200 pixels or less is drawn once more in a new window, after 0.4 seconds. The run names every picture that needed it.
- **A server of its own.** A run no longer takes a server that already answers on its port. One that was left behind could draw the code of another folder.
