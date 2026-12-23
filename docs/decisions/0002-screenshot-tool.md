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
