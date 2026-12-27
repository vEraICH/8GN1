---
"@8gn1/ui": minor
---

`Button` takes its height, text, corners and focus ring from the theme's foundations.

- **Sizes are `xs`, `sm`, `md` and `lg`**, the same four names and heights as every control: 18.75, 22.5, 30 and 37.5 pixels in compact. Before: `sm` 18.75, `md` 22.5, `lg` 26.25. So a button with unchanged code is taller. To keep a height, move one name down: `sm` to `xs`, `md` to `sm`.
- **`size="icon"` is removed.** Write `iconOnly`, at any size: `<Button iconOnly aria-label="Add">`.
- An icon inside a Button is sized by the Button, 15 pixels in compact, and grows with density. Remove `width` and `height` from it.
- Corners are 3.75 pixels at the default step, where they were 6.
- `secondary` has no shadow. `ghost` uses the main text colour.
- Every Button writes `data-8gn1-button` with its variant on its element.
- `asChild` stands on 8GN1's own code. One dependency fewer.
