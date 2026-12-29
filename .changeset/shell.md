---
"@8gn1/ui": minor
---

New: `Shell`, the frame of an app, with the navigation in a column beside the page. It is built from `ShellNav`, `ShellBrand`, `ShellNavGroup`, `ShellNavItem`, `ShellNavSection`, `ShellNavFooter`, `ShellBar`, `ShellActions` and `ShellMain`. Only the page scrolls. The navigation folds to icons by a button in the bar, and starts folded in a window under 1024 pixels wide. A `ShellNavSection` holds a second level of places: it opens in place, and in a folded navigation as a small panel beside its icon. In the bar, the last name of `Breadcrumbs` is the page's title and its heading of level 1. A link "Skip to content" is the first thing the Tab key reaches. On a phone the places stand in rows above the page.

Without a `ShellNav` the bar is the whole frame, for one job from start to end: `ShellBrand` stands at its start, and the trail is one step back and the page's title.

`ShellSplash` is what an app shows while it starts. It takes the place of `Splash`, which has left: the look and the two options, `logoSrc` and `label`, are the same.

| Was | Now |
|---|---|
| `Splash`, from `@8gn1/ui` | `ShellSplash` |
| The type `SplashProps` | `ShellSplashProps` |
| `@8gn1/ui/components/splash` | `@8gn1/ui/components/shell` |
| `@8gn1/ui/docs/splash.md` | `@8gn1/ui/docs/shell.md` |

The shell needs a `TooltipProvider` above it. `ShellSplash` does not.
