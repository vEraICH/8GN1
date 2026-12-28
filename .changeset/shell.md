---
"@8gn1/ui": minor
---

New: `Shell`, the frame of an app, with the navigation in a column beside the page. It is built from `ShellNav`, `ShellBrand`, `ShellNavGroup`, `ShellNavItem`, `ShellNavFooter`, `ShellBar`, `ShellActions` and `ShellMain`. Only the page scrolls. The navigation folds to icons by a button in the bar, and starts folded in a window under 1024 pixels wide. In the bar, the last name of `Breadcrumbs` is the page's title and its heading of level 1. A link "Skip to content" is the first thing the Tab key reaches.

On a phone the navigation is a drawer on the browser's own `dialog`. A button at the start of the bar opens it, and it closes when a place is chosen, on a tap beside it, on Escape and with its close button. The trail is one step back and the title. The main action stays in the bar, and every other `Button` that stands directly in `ShellActions` goes into a menu, "More actions". The bar stays in sight while the page scrolls.

Without a `ShellNav` the bar is the whole frame, for one job from start to end: `ShellBrand` stands at its start, and the trail is one step back and the page's title.

`ShellSplash` is what an app shows while it starts. It takes the place of `Splash`, which has left: the look and the two options, `logoSrc` and `label`, are the same.

| Was | Now |
|---|---|
| `Splash`, from `@8gn1/ui` | `ShellSplash` |
| The type `SplashProps` | `ShellSplashProps` |
| `@8gn1/ui/components/splash` | `@8gn1/ui/components/shell` |
| `@8gn1/ui/docs/splash.md` | `@8gn1/ui/docs/shell.md` |

The shell needs a `TooltipProvider` above it. `ShellSplash` does not.
