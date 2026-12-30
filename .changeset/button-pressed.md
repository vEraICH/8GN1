---
"@8gn1/ui": minor
"@8gn1/plugin-markdown": patch
---

**`Button` can stay pressed: the new option `pressed`.** Given `true` or `false`, the button is a switch and sets `aria-pressed`. On, a `ghost`, `secondary` or `outline` button has a border and a light background in the brand colour and its words in the brand's text shade; where the system forces its own colours, it takes those for a chosen thing. `primary`, `destructive` and `inline` look the same on and off, and `primary` is the default: write the `variant`. Around a link with `asChild`, `pressed` does nothing.

**What looks different**

- Nothing, until you give `pressed`.
- A `ghost` button with `pressed`, on or off, has a border of 1 pixel that is unseen when off. With words it is 2 pixels wider than a `ghost` without `pressed`. Its height, and the square of an icon-only button, are the same.
- In the Markdown editor, "MD" and "Preview" look as before. Where the system forces its colours, their border and focus ring are now the system's too.

**If you pass `aria-pressed` to a `Button` yourself,** nothing changes: the look hangs on `pressed` alone. With both, `pressed` is what is said.

**Nothing to add.** If you made the pressed look with classes of your own, give `pressed` and take them off.
