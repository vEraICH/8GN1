# Decision 5: the catalogue is an Astro site with its own shell

24 December 2026. Work package 7. Design: [the catalogue site](../design/phase-1-catalogue-design.md).

## Decision

1. **The catalogue is built with Astro**, not as the single-page Vite app the first design named. Asked for by the owner.
2. **Its shell has its own stylesheet, exempt from one check.** Samples and everything built from package components stay under the full checker.

## Why Astro

- A real page per component: its own address, and plain HTML that a person, a search engine or an agent can read without running scripts.
- It builds with the tools we already use: React for what reacts, Tailwind through its Vite plugin.
- It has an official action for GitHub Pages.

Tried on 24 December 2026 with Astro 7.5.3: 88 pages built from our real components and opened in Chrome on desktop and phone widths with no errors.

## What it costs

- Astro 7 needs Vite 8 and Node 22.23.4 or newer. Only the catalogue app moves to Vite 8. The package's build and the screenshot tests stay as they are.
- One more tool to keep up to date.

## Why the shell is exempt

The approved look needs large headlines, full-width bands and stages. 8GN1 has none: it was taken, unchanged, from a dense work application. There were two ways:

- **Chosen:** the shell has its own stylesheet. The one check that reports a class name Tailwind does not know is switched off for the shell's files, and only there. In 0.2.0 the pieces that proved themselves become 8GN1 parts.
- Rejected: add those parts to 8GN1 before 0.1.0. It delays the release and breaks "an exact match first".

## What does not change

- The site shows only tested samples, drawn live.
- The site's parts are `.tsx` files, so the checker reads them.
- The screenshot tests keep their own harness.
