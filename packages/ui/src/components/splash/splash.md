# Splash

## Purpose

A full-screen page showing the product's mark while the app starts.

## Use when

- The app is starting and nothing else can be drawn yet: before sign-in is known, before the frame of the app exists.

## Do not use when

- The frame of the app is on screen and one area is loading. Use `Skeleton` or `LoadingBar`.
- A page change inside the app is slow. Keep the frame and show a `LoadingBar`.

## Options

<!-- options:start -->

### Splash

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `logoSrc` (required) | `string` |  | Logo asset URL (from brand config, e.g. brand.logoUrl). |
| `label` (required) | `string` |  | Accessible label, e.g. brand.productName. |
| `className` | `string` |  |  |

<!-- options:end -->

- `logoSrc`: the address of the logo picture. It is drawn 64 pixels tall.
- `label`: the product's name. It is the picture's text for screen readers, and the page is announced as "`label` loading".

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | The mark in the middle of the screen |

The mark fades in and out slowly; the picture shows one moment. The sample is shorter than a real splash, which is as tall as the window.

## Rules

1. **One splash per app start.** Once the frame of the app has appeared, never go back to it.
2. **Pass the product's own logo and name.** The component has no brand of its own.
3. **Use a logo that works on both light and dark backgrounds,** or pass a different `logoSrc` for each theme. The background follows the theme.
4. **Add no text, spinner or progress bar.** If starting takes long enough to need explaining, fix the start.
5. **Leave the height alone.** It fills the window by itself. Only a preview of it, as in the sample, may be shorter, with a `min-h-*` class. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
