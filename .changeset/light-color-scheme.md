---
"@8gn1/ui": patch
---

The light theme now says `color-scheme: light`, as the dark theme says `color-scheme: dark`. So the browser's own controls (`Checkbox`, `RadioGroup`, `DateField` and its calendar, `Select`, the arrows of `NumberInput`, fields filled in by the browser) stay light on our light theme.

**What looks different.** Only a page that allows both schemes, such as one with `<meta name="color-scheme" content="light dark">`, on a computer or phone that is set to dark. There the browser's own controls turned dark on the light theme. Now they are light. Sizes do not change, and the dark theme looks as before.

**What else may change there, without an error.**

- A page that draws dark colours of its own, **without** `data-theme="dark"`, and leaves the scheme to the browser: its controls are now light. Set `data-theme="dark"`, or state `color-scheme: dark` in your own CSS.
- Your own CSS that follows the scheme, such as `light-dark()` or system colours such as `Canvas`, takes the light value.
- A part marked `data-theme="light"` inside a dark page now has light controls. Its surfaces and words stay dark, as before, unless you give that part its own colours.

**A scheme that you state yourself still wins**, for example `html { color-scheme: dark }` or a class such as `scheme-dark`. Our line is written in `@layer base` with `:where()`, so it is weaker than yours. So if you state `color-scheme: light dark` yourself, the controls can still be dark on the light theme: write `light`, or remove it.
