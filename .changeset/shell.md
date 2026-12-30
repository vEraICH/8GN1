---
"@8gn1/ui": minor
---

New: `Shell`, the frame of an app, with the navigation in a column beside the page or, with `nav="top"`, in a row above it. It is built from `ShellNav`, `ShellBrand`, `ShellNavGroup`, `ShellNavItem`, `ShellNavSection`, `ShellNavFooter`, `ShellBar`, `ShellActions` and `ShellMain`. Only the page scrolls. The navigation folds to icons by a button in the bar, and starts folded in a window under 1024 pixels wide. A `ShellNavSection` holds a second level of places: it opens in place, and in a folded navigation as a small panel beside its icon. In the bar, the last name of `Breadcrumbs` is the page's title and its heading of level 1. A link "Skip to content" is the first thing the Tab key reaches.

In the top frame the places that do not fit the row go behind a button, "More" (`moreLabel`), from the end. The current place stays in the row. The row never becomes two, and nothing folds. A `ShellNavSection` opens there as a small panel under its name. A test with no layout, such as one in jsdom, sees every place in the row and no "More"; in a browser a place behind "More" is not seen, and while "More" is open it is twice in the document, so are its `data-testid` and what it keeps for itself.

On a phone the navigation is a drawer on the browser's own `dialog`. A button at the start of the bar opens it, and it closes when a place is chosen, on a tap beside it, on Escape and with its close button. The trail is one step back and the title. The main action stays in the bar, and every other `Button` that stands directly in `ShellActions` goes into a menu, "More actions". The bar stays in sight while the page scrolls. Without a `ShellNav` it scrolls away with the page.

Without a `ShellNav` the bar is the whole frame, for one job from start to end: `ShellBrand` stands at its start, and the trail is one step back and the page's title.

`ShellSplash` is what an app shows while it starts. It takes the place of `Splash`, which has left: the look and the two options, `logoSrc` and `label`, are the same.

| Was | Now |
|---|---|
| `Splash`, from `@8gn1/ui` | `ShellSplash` |
| The type `SplashProps` | `ShellSplashProps` |
| `@8gn1/ui/components/splash` | `@8gn1/ui/components/shell` |
| `@8gn1/ui/docs/splash.md` | `@8gn1/ui/docs/shell.md` |

The shell needs a `TooltipProvider` above it. `ShellSplash` does not.

What happens without a warning:

- **In a Next.js server component nothing goes into "More actions".** Write `ShellActions` and its `Button`s in a file with `"use client"`.
- **A `Button` in a `Hint`, in a fragment or in a component of your own stays in the bar** on a phone.
- **A header of your own that sticks to the top of the page** slides under the bar on a phone. Let it stick from 640 pixels up only.

What your tests may notice: the navigation is always inside one `<dialog>` element, also at a desk, where it has no role. In a test browser without a stylesheet the navigation is seen, and the menu button is not.
