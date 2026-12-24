# Screenshot match on the Mac

24 December 2026. Task #51. Our code: `513efa8` on `develop`. Compared with: the source package at its tagged release.

## Result

**Yes: `@8gn1/ui` draws every sample exactly as the source package does.** All 556 pictures match, and a stricter comparison found them identical in every pixel.

| Check | Result |
|---|---|
| `pnpm screenshots:match` | 556 of 556 match (139 samples × 2 themes × 2 sizes), in 52 seconds |
| The same pictures, every pixel value compared directly | 556 of 556 identical |
| Source pictures that are blank | None |

There are no differences to list, so no group has an entry:

| Group | Differences |
|---|---|
| Expected from a recorded decision | 0 |
| Caused by a sample or the harness | 0 |
| A real difference in our code | 0 |

## The match command is less strict than it says

`pnpm screenshots:match` alone does not prove "exactly". It passes some small, real changes. This is in #57, with options.

It was found by breaking a copy of the source on purpose, as in #50:

| Change in the copy | Pixels that really differ | The command's own comparison | With `threshold: 0` |
|---|---|---|---|
| Button corner radius, 6px to 8px | 387 (light), 406 (dark) | **Passes** | Fails |
| One light theme colour, slightly | 209 | **Passes** | Fails |
| Nothing (Skeleton) | 0 | Passes | Passes |

The cause is Playwright's `threshold` setting. It is not set here, and its default allows small colour differences.

That is why the second row of the result exists. All 556 pictures were rendered again with our code, and every pixel value was compared with the source's pictures, outside Playwright. The same direct comparison did find every change made on purpose, and nothing else.

## How the code differs

The code of the 50 source files was also compared, ignoring comments, layout and import paths. 46 are the same. The other four differ only in ways that do not change these pictures:

| File | Difference |
|---|---|
| `empty-state.tsx`, `toast.tsx`, `theme.css` | Two internal attribute names were renamed to `data-8gn1-…` |
| `theme.css`, `tokens.ts` | The tower theme was removed (decision 3) |

## The machine

macOS 27.2 on Apple silicon, Node 24.22.3, pnpm 9.15.0, Playwright 1.66.1, Chromium 161.0.8219.4. Both renders ran on this machine.

## What was not checked

- Anything no sample shows. The match is only as wide as the 139 samples.
- Movement, and the look on hover, focus or press, except where a sample opens something.
- The tower theme. It was removed, so it has nothing to compare with.
- Other browsers, an Intel Mac and Windows.
- The first client's real pages. Both sides were drawn in our harness, with our installed versions of the third-party packages.
- Class names used only by the source. The harness does not turn them into styles (see #55). The code comparison found none.

## What stayed private

The source was read from its tag and nothing in its repository was changed. The copy and every picture made from it stayed in git-ignored folders. None is committed.
