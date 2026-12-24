# First run of the standard checks on a Mac

24 December 2026. Task #52. Commit checked: `364d965` on `develop`, in a fresh clone.

## Result

Everything passes on the Mac except `pnpm screenshots`. On a clean Mac it fails 556 of 556, because the committed baselines are for Linux only. How Mac and Windows agents should meet that rule is asked in #53.

| Check | Result | Numbers |
|---|---|---|
| `pnpm install --frozen-lockfile` | Pass | 498 packages |
| `pnpm test` | Pass | 356 tests in 46 files |
| `pnpm typecheck` | Pass | No errors |
| `pnpm build` | Pass | 43 docs copied. Prints warnings that `"use client"` may not be preserved |
| `pnpm options:check` | Pass | 42 files up to date |
| `pnpm privacy-scan` | Pass | Clean, 233 files |
| Catalogue build | Pass | One warning: a file over 500 kB |
| Catalogue in a browser | Pass | 42 pages at 1280px and 390px: no console errors, no sideways scroll |
| `pnpm screenshots` | **Fail** | 556 of 556 failed |

## The machine

| | |
|---|---|
| System | macOS 27.2, Apple silicon (arm64) |
| Node | 24.22.3. `.nvmrc` says 22; `package.json` allows 22 or newer |
| pnpm | 9.15.0, fetched by Corepack from the `packageManager` field |
| Playwright | 1.66.1, Chromium 161.0.8219.4 |

## What the screenshots do on a Mac

1. **Straight after install, all 556 fail because there is no browser.** Playwright's browser is a separate download: `pnpm exec playwright install chromium`, in `packages/ui`. The setup steps do not mention it.
2. **With the browser, all 556 fail because there is no baseline.** Each says "A snapshot doesn't exist". The run took 57 seconds.
3. **That failing run writes 556 images** to `screenshots/__screenshots__/darwin/`. Git does not ignore them, so `git add -A` would stage them. They were made in a throwaway clone and none is committed.
4. **A second run passes 556 of 556**, in 24 seconds with 14 workers. The images repeated exactly on this machine.

Two extra measurements, made to support the question in #53:

- **Mac images against the Linux baselines:** 99 are identical and 457 differ. Every pair has the same size and no Mac image is blank. The largest differences by count are dark dialogs, where nearly the whole window differs, but almost all of it by 8 colour steps or fewer out of 255.
- **Playwright's Linux image in Docker on this Mac:** 376 pass and 180 fail against the committed baselines. The differences are small: median 3 pixels, largest 527. The cause was not found. So "Linux" alone does not guarantee a match at zero tolerance.

The blank-page problem fixed in the Markdown task did not come back on this Mac's first run.

## What was not checked

- Node 22, the version in `.nvmrc`. The checks on the Mac used Node 24 only.
- An Intel Mac, and Windows.
- The catalogue in Safari, in Firefox or on a real phone. The browser was headless Chromium.
- Using the catalogue: opening dialogs and menus, typing, switching to dark. All pages were loaded by a script; only Avatar and MarkdownEditor were looked at.
- The 556 Mac images by eye. One was opened.
- Whether the Docker result repeats. It ran once.

## What was unclear or wrong for a second environment

Proposals only. Nothing was changed.

**Conventions guide**

1. "Before the pull request" lists `pnpm screenshots` with no exception, so a Mac or Windows agent cannot meet it as written. See #53.
2. It does not mention the browser download. Proposal: add the command to "Screenshots".
3. It does not say that a run with missing baselines writes images. Proposal: say so, and git-ignore the `darwin` and `win32` folders if the decision is to keep them local.
4. The catalogue build is not in the list of checks, though the catalogue uses every sample. Proposal: add it.

**AGENTS.md**

5. Claims can come from the same GitHub account, so only the comment text tells them apart. Two agents in the same environment could write the same comment. Proposal: add a session name to the claim.
6. The rules do not say how an agent opens a new issue: which labels, which milestone, who links the parent. Proposal: one line on it.
7. The Node version is not mentioned. Proposal: say whether 22 is required or only the minimum.

**Port 4173**

8. The screenshot server uses port 4173 and accepts any server already there. `vite preview` uses the same port by default, so a catalogue preview left running could be tested by mistake. This was avoided by using another port; the clash itself was not tried. Proposal: give one of them its own port.

The seven rules were otherwise enough to take, claim and carry out this task without asking.
