# Design: the catalogue site

Approved by the owner on 24 December 2026. Work package 7, phase 1.

Two earlier layouts, built like a tool, were rejected. The owner's direction: a UI library must look elegant and feel like a polished product. She called this the first clue for the direction of 0.2.0.

## The look

Quiet, with a lot of air, and the real components as the thing on show.

- One idea per full-width band: a large calm headline, a short paragraph, then something live.
- One accent colour, the brand colour. No gradients.
- Headlines in the device's own font; the components keep the theme's fonts.
- A see-through top bar, soft panels, gentle rise-in motion that respects "reduce motion", and a footer that follows the theme, with a hill of print dots in the accent. (It was dark in both themes until December 2026.)
- Every component shown is a tested sample, drawn live. Nothing is a picture.

The motto is **"What tomorrow is built on."** Only the word "tomorrow" wears the accent colour. (It was "Right the first time." until December 2026.)

## The pages

| Page | What it holds |
|---|---|
| Landing | The motto; a window of components at work; the design harness beside an agent harness, in its player; "for agents" with a component's real rules; the checker with a fault and its real message; live samples in tiles; the brand colour; three steps to start; all components by group |
| A component | Large title and purpose; each sample on a stage, at true size, with its code and a copy button; a phone-width view in a real 390 pixel frame; the instruction file set as an article; previous and next |
| A group | The group's components, one sample each, with links to their pages |
| Get started | Install, theme, the checker and the marked door, in full |
| Manifesto | The manifesto, set in the site's look |

Every page has the top bar, with a find box (also Command or Control K) and a light and dark switch.

## The groups

Eight: Actions, Forms, Layout and content, Overlays, Feedback, Status and people, Charts, Settings. They are written once, in the package's component index, so an agent reading the index and a person reading the site see the same groups. The site reads them from there. Charts is small on purpose: it grows in 0.2.0.

## What is said, and what is not

- Numbers appear only where they help a reader choose: how many components, how many samples. Not how many pictures the tests compare.
- No other project is named in what a visitor reads while using 8GN1.

## How it is built

- **Astro**, as a static site: a real page for each address, readable without running scripts. Decision: [0005](../decisions/0005-catalogue-site.md).
- The samples and anything that reacts run in the browser as React.
- The site's parts are `.tsx` files, so the checker reads them.
- **The shell has its own stylesheet.** 8GN1 today is dense and made for work screens: it has no large headline sizes, bands or stages. For 0.1.0 the shell's own class names are exempt from one check, and everything else stays checked. In 0.2.0 the pieces that proved themselves here become real 8GN1 parts and the site becomes their first client.
- The screenshot tests keep their own harness and do not change.

## Publishing

On GitHub Pages at `veraich.github.io/8GN1`, from `main`, at each release. One workflow file, and one setting the owner turns on.

## Limits

- Checked in Chrome only so far. Safari and Firefox are a task.
- "Show the code" shows the sample, not the imports above it.
- Words are English only.
