# The look harness

Measures 8GN1's components against its stated identity: minimal for look, but support complex by usage. The design, with the ten claims and what would prove each wrong, is in `docs/design/0.2.0-look-harness.md`.

It measures. It changes nothing.

## The counts

```sh
pnpm look:count              # every sample, light theme, 1280 wide
pnpm look:count button badge # only some components
pnpm look:selftest           # checks the counting on two hand-made pages
```

For each sample it draws the page as the screenshot test does and records:

| Claim | What is counted |
|---|---|
| L1 | Kinds of text: a size, a weight and a colour together |
| L2 | Text sizes, gaps and corners that are not steps of the scale |
| L3 | Colours in use, and the share of the picture's pixels that are the accent's hue |
| L4 | Boxes (a visible line on at least three sides), and boxes inside boxes |

Beside the claims, with no pass mark yet: things to press, items per area, and how many different left edges the items have.

Results go to `look/out/counts.json`, which is not committed. A baseline that a report refers to is copied to `look/baseline/`.

## What the counting does not see

- Shadows, and lines drawn as shadows or outlines.
- Text inside pictures and charts drawn as SVG shapes.
- The dark theme and the phone width. One theme and one width, so far.
- Side margins, because a margin of "auto" reports as an arbitrary number.
- Whether any of it looks good. Counts measure calm, not beauty.
