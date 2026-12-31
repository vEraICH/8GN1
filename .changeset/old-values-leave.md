---
"@8gn1/ui": minor
---

The old values leave the theme. It has names of its own for them now, and only those are there.

| Old name | New name |
|---|---|
| `text-xs` | `text-caption` |
| `text-sm` | `text-small` |
| `text-base` | `text-body` |
| `text-lg` | `text-title` |
| `text-xl` | `text-title`, the nearest step (18.75 pixels before, 16.875 now) |
| `text-2xl` | `text-heading` |
| `text-3xl` to `text-9xl` | `text-heading`, the largest step |
| `text-foreground-2` | `role-default`, or `role-subtle` for supporting text. `text-neutral-text` has the same colour as before, but it is meant for words on a neutral fill |
| `bg-foreground-2`, `border-foreground-2` and the like | `bg-muted`, `border-muted` |
| `hover:text-foreground-2`, `!text-foreground-2`, `text-foreground-2/70` and the like | `hover:text-foreground` or `hover:text-muted`: a role would change the weight too, and takes no `/70` |
| `var(--foreground-2)`, `var(--color-foreground-2)` | `var(--foreground)`, or `var(--muted)` |
| `shadow-raised`, `var(--shadow-raised)`, `var(--elev-raised)` | no shadow: a border, `border border-border` |
| `never-compact` | `<Density value="comfortable">` around the part |
| `base.radius` from `@8gn1/ui` | the classes `corner-sm`, `corner-md`, `corner-lg` |
| `base.space` | the spacing classes, such as `gap-2` and `p-4`, which follow the density |
| `base.font` | `var(--font-body)` and `var(--font-display)` |

`base` is gone and not corrected: corners follow the corner dial and spacing follows the density of the part, which a constant cannot.

**What stops the build.** In your CSS, `@apply text-sm` ("Cannot apply unknown utility class") and `--theme(--text-sm)` ("Could not resolve value for theme function"), and the same with every other old name. In TypeScript, `base`.

**What breaks without an error.** Everything below. The checker (`@8gn1/ui/lint`) reports the old class names it finds in your components and says what to write instead, so run it after upgrading. It needs a CSS file in the project that imports the theme. It does not read your CSS, a `var()`, or a name that your code looks up, as `TONE[state]`. Search for those:

```sh
git grep -nwE "foreground-2|shadow-raised|elev-raised|never-compact|text-(xs|sm|base|lg|[2-9]?xl)"
```

No search finds a name that is glued together from pieces, such as `` `text-${size}` ``. Look for those by hand.

- An old class makes no CSS. Words with `text-sm` take the size of what is around them, a text with `text-foreground-2` takes its colour, a box with `shadow-raised` is flat.
- An old class passed to a component still replaces the component's own: `<Badge className="text-sm">` now has no size of its own, and `role-subtle` with `text-foreground-2` has no colour of its own.
- A `var()` with an old name, such as `var(--text-sm)` or `var(--foreground-2)` in your own CSS, resolves to nothing.
- A brand layer that sets `--foreground-2` changes nothing now, and the neutral `Badge` no longer follows it: set `--neutral-text`.
- A new line of text is a little taller than the old one of the same size, or shorter at `text-lg`: `text-sm` was 13.125 on 18.75 pixels and `text-small` is on 20; `text-xs` was on 15 and `text-caption` is on 16; `text-base` was on 22.5 and `text-body` is on 22; `text-lg` was on 26.25 and `text-title` is on 24.

**To keep one of Tailwind's sizes,** set it in an `@theme` of your own after the import, such as `--text-sm: 0.875rem;`. It must come after: one written before the import is taken away with Tailwind's.
