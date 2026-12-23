# 8GN1 phase 1 rough design

Approved by the owner on 23 December 2026, including all nine choices in the last section.

Phase 1 publishes `@8gn1/ui` as an exact match of the component library its first client uses today, with nothing changed on screen. This is the rough design, not a spec. Each work package gets its detail in its own issues.

## What phase 1 delivers

Phase 1 ends when `@8gn1/ui` version 0.1.0 is on npm and renders every component exactly as the source package does today.

| In phase 1 | Not in phase 1 |
| --- | --- |
| All 45 component files, tokens and the three themes, moved across unchanged in behaviour and look | Any redesign, renamed prop or removed option |
| A build, a published package and a copy path | Moving from Radix to Base UI, or closing free class overrides |
| Tests and screenshot baselines | Splitting out a work-tracking set |
| A catalogue with one tested sample per component | Blocks, and matching blocks to an intention |
| Agent instructions for every component | The first client’s migration (phase 2) |
| Licence, notices, accessibility statement, contribution rules |  |

**Done when**

- [ ] `npm install @8gn1/ui` works in a fresh React project and a button renders with the theme.
- [ ] Every test carried over from the source passes.
- [ ] Screenshots of every catalogue sample match the source package, on desktop and phone, in light, dark and tower themes.
- [ ] The repository contains no private names, internal item numbers or links to private documents.
- [ ] The copy path installs one component into a fresh project.

No code is copied until the owner confirms the source release has shipped.

## How it reaches clients

One source produces everything, so the package, the copy path and the catalogue cannot drift apart at the origin.

```mermaid
flowchart LR
  S[Source<br/>one repository] --> B[Build<br/>compiled + types]
  B --> P["@8gn1/ui<br/>versioned on npm"]
  P --> F[First client<br/>installs the package]
  B --> R[Copy path<br/>registry.json]
  R --> O[Other projects<br/>install or copy]
  S --> C[Catalogue<br/>tested samples]
```

Source · one repository\
Build · compiled + types\
@8gn1/ui · versioned on npm\
First client · installs the package\
Catalogue · tested samples\
Copy path · registry.json\
Other projects · install or copy

The package is the promise: it is versioned, tested and the path the first client uses. The copy path hands over the same source for people who want to own it, and a copied component is outside the promise from then on.

## Repository layout

One pnpm workspace with one package and one app, on Node 22 and pnpm 9, the same tools the source uses.

| Path | Holds |
| --- | --- |
| `packages/ui/` | The `@8gn1/ui` package: source, tests, build config |
| `packages/ui/src/components/<name>/` | One folder per component (see below) |
| `packages/ui/src/styles/` | The theme stylesheet and tokens |
| `apps/catalogue/` | The catalogue site, built only from component samples |
| `registry.json` | The copy path, generated from the same source, never edited by hand |
| `.changeset/` | Pending change notes |
| `docs/` | Research, design and decisions |
| Top level | `README`, `LICENSE`, `AGENTS.md`, `CONTRIBUTING.md`, `ACCESSIBILITY.md`, `THIRD-PARTY-NOTICES.md`, the manifesto |

**One folder per component, four files**

| File | Purpose |
| --- | --- |
| `button.tsx` | The component |
| `button.test.tsx` | Its behaviour tests, carried over from the source |
| `button.samples.tsx` | Its samples. The catalogue, the screenshot tests and the docs all render these same samples |
| `button.md` | Its instructions for agents: what it is for, when to use it, when not to, its options |

The samples file is the manifesto’s first promise made concrete: what the catalogue shows is exactly what is tested.

The source keeps components as flat files today. Moving each into its own folder changes file paths only, not code.

## Package shape

The package keeps today’s import style, so the first client’s migration is a change of package name and nothing else.

| Entry point | Gives | Why |
| --- | --- | --- |
| `@8gn1/ui` | Every component and helper | Matches how the 235 client files import today |
| `@8gn1/ui/components/button` | One component | One path per component from day one, so paths never need renaming later |
| `@8gn1/ui/styles/theme.css` | Tokens, themes, motion and base styles | Same sub-path the first client already imports |
| `@8gn1/ui/docs/button.md` | That component’s agent instructions | An agent working in a client project reads them from the installed package |

**Build**

- Published as compiled JavaScript modules with TypeScript types. The source ships as TypeScript today and relies on the client to compile it.
- The `"use client"` markers on 13 files are kept, so Next.js behaves as before.
- React 18 or 19 stays a peer dependency. Radix, Milkdown and the other dependencies stay as they are.

**Styles in phase 1**

- Clients must run Tailwind CSS v4, as the first client does. The client points Tailwind at the installed package so its class names are found. A build that needs no Tailwind is a phase 3 question.
- The theme stylesheet keeps its global effects: it imports Tailwind, sets the root font size to 15px and styles the page body. That is required for an exact match. Separating tokens from base styles is a phase 3 change.
- Themes stay as light, dark and tower, switched with a `data-theme` attribute. The brand accent stays one variable the client overrides.

## Versions and releases

Every change that affects users carries a change note, and the owner makes every release by merging one pull request and publishing.

1. A task’s pull request into `develop` includes a changeset file: which bump (patch, minor or major) and one line for the change notes.
2. When a release is due, the lead agent opens a release pull request from `develop` into `main`. It carries the new version number and the updated `CHANGELOG.md`.
3. The owner merges it.
4. The owner publishes from the Mac with one command and tags the release. npm asks for her second factor, so no token is stored anywhere.
5. The lead agent writes the GitHub Release notes from the changelog.

**Version rules**

- The first release is 0.1.0. While the version starts with 0, a minor bump may break things and a patch may not.
- Anything that changes a component’s look, its options or its markup counts as breaking and comes with an upgrade note.
- Version 1.0.0 is not a phase 1 goal. It follows once the first client has run on 8GN1 for a while.

Publishing from CI without a stored token (npm trusted publishing) is possible later. Phase 1 keeps publishing in the owner’s hands and CI at zero.

## Proving no visible change

Three checks, each stricter than the last, turn “nobody can see a difference” into something a machine verifies.

| Check | What it compares | When it runs |
| --- | --- | --- |
| Behaviour tests | The 46 test files carried over from the source, passing unchanged | Before every pull request, by the agent |
| Screenshot match | Each sample rendered by the source package against the same sample rendered by `@8gn1/ui`, pixel by pixel | Once at extraction, then on every pull request that touches a component |
| Client proof | The first client’s own screens before and after it switches to 8GN1 | Phase 2, in the client’s repository |

**Screenshot match in detail**

- Sizes: desktop at 1280px wide and phone at 390px wide.
- Themes: light, dark and tower. With about 45 components that is roughly 270 images per run.
- The baseline is made once, from the source package at its tagged release, rendering the same samples. It is made privately, and only images of generic components with invented text are committed.
- After extraction the baseline becomes 8GN1’s own, and any later difference must be explained in a change note.

**Where checks run**

Agents run tests and screenshots in their own environment before opening a pull request. CI repeats them only on pull requests into `main`, on standard runners, with superseded runs cancelled and a 10-minute cap.

## Clean-up before any code is public

Nothing from the source reaches the public repository until it has passed this list and an automated scan confirms it.

| Item | Size today | What happens |
| --- | --- | --- |
| Git history | All of it | Not carried over. The code arrives as new commits |
| Two test fixtures holding real documents | 175 KB | Replaced with invented text of the same shapes, so the tests still exercise the same cases |
| Internal item numbers in comments and docs | 153 mentions | The number goes, the reason stays |
| The client’s company and product names | About 20 mentions | Removed or made generic |
| Links to private documents | 12 | Removed, or replaced by the content they pointed to when it matters |
| An earlier internal name for the design system | 3 mentions | Replaced with 8GN1 |
| The source repository’s licence file | 1 file | Not copied. 8GN1 has its own MIT licence |
| Icons drawn from lucide | 5 files, one without a credit | Credited in the code, and lucide’s ISC and MIT notices go into `THIRD-PARTY-NOTICES.md` |
| Comments that name another product as the model for density and icon style | About 14 files | See the choices at the end |

**The scan**

A small script searches the repository for the patterns above (item-number formats, the private names, private link prefixes). It runs before every pull request and in CI on pull requests into `main`, and it fails on any match. The private names it looks for are stored as hashes, so the scan itself reveals nothing.

## Catalogue and agent instructions

The catalogue and the agent instructions are built from the same per-component files as the tests, so they cannot show something the package does not do.

**Catalogue**

- A small static site in `apps/catalogue`, published free on GitHub Pages.
- One page per component: its samples rendered live, a desktop and phone switch, a theme switch, and its instructions.
- It renders `*.samples.tsx` and `*.md` and nothing else. There is no separate set of demo code to drift.
- Its own screens are not drawn in this rough design. They are designed with the real components, on desktop and phone, as their own work package once the components exist in 8GN1.

**Agent instructions, one file per component**

| Section | Content |
| --- | --- |
| Purpose | One sentence: what it is for |
| Use when | The situations it fits |
| Do not use when | The situations where another component is right, naming it |
| Options | Every option and its allowed values, generated from the code so it cannot be wrong |
| Samples | The names of its samples, each a known-good starting point |
| Rules | What must stay true, such as a label on every icon-only button |

A single index file lists every component with its one-sentence purpose, so an agent can find the right part without reading them all. Both ship inside the npm package.

**Statements for people**

- `ACCESSIBILITY.md`: what is tested (keyboard use, focus, roles, reduced motion), to what standard, and the known gaps stated plainly.
- `CONTRIBUTING.md`: how to propose a change, how fast proposals are answered, and that the manifesto decides.

## Work packages

Phase 1 is ten work packages. Each becomes a parent issue in the Phase 1 milestone, broken into task sub-issues once this design is approved.

| # | Work package | Waits for | Runs on |
| --- | --- | --- | --- |
| 1 | Workspace and build skeleton: pnpm workspace, empty package that builds and packs, the scan script, changesets | Nothing | Any |
| 2 | Extraction: bring the source across from its tagged release, into per-component folders | 1, and the owner’s word that the source release has shipped | Cloud |
| 3 | Clean-up: fixtures, numbers, names, links, notices, until the scan passes | 2 | Any |
| 4 | Samples: a samples file for every component | 3 | Any, split across agents by component |
| 5 | Screenshot match: baseline from the source, comparison against 8GN1 | 4 | Mac |
| 6 | Agent instructions: one file per component and the index | 3 | Any, split across agents by component |
| 7 | Catalogue site: design on desktop and phone, then build | 4, 6 | Any |
| 8 | Copy path: generate `registry.json` and prove one component installs | 3 | Any |
| 9 | Public documents: accessibility statement, contribution rules, third-party notices | 3 | Any |
| 10 | Release 0.1.0: release pull request, publish, tag, release notes | 5, 7, 8, 9 | Owner, on the Mac |

Packages 2 and 3 land in the public repository together, as one pull request, so uncleaned code is never public even for a moment. Until then that work stays on the agent’s machine.

Packages 4 and 6 are where several agents help most: 45 components, each an independent task that touches only its own folder.

## Choices to approve or strike

Nine choices in this design were proposals. All nine were approved as proposed.

| # | Choice | Proposed | The alternative |
| --- | --- | --- | --- |
| 1 | Component files | One folder per component with four files | Keep the flat layout the source has |
| 2 | Import paths | The whole-package import and one path per component, both from day one | Whole-package only, add paths later |
| 3 | Tailwind | Clients need Tailwind v4 in phase 1 | Also ship ready-made CSS now, which is new work and new risk |
| 4 | Global styles | Keep the theme’s root font size and body styles for an exact match | Separate them now, which changes how the first client sets up |
| 5 | Publishing | The owner publishes from the Mac; no token stored, no CI | Automated publishing from CI |
| 6 | Screenshot baseline | Made once from the source package at its tagged release | Trust the carried-over tests alone |
| 7 | Catalogue | A small site of our own on GitHub Pages | Storybook, which is quicker to start and heavier to keep |
| 8 | Agent instructions | Shipped inside the npm package | Only on the catalogue site |
| 9 | Credit for the visual reference | Reword code comments to state the measurement itself, and name the products that inspired 8GN1 once, in the README | Remove every mention |

**Not yet known**

- The build tool and the screenshot tool are named in the spec, after a short trial in work package 1.
- Whether the copy path can carry the theme as well as single components has not been tried.
- Screenshot matching can show tiny differences from font rendering between machines. The baseline and the comparison will run on the same machine to avoid that.
