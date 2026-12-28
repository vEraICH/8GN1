---
"@8gn1/ui": minor
---

New: `Shell`, the frame of an app, with the navigation in a column beside the page. It is built from `ShellNav`, `ShellBrand`, `ShellNavGroup`, `ShellNavItem`, `ShellNavFooter`, `ShellBar`, `ShellActions` and `ShellMain`. Only the page scrolls. The navigation folds to icons by a button in the bar, and starts folded in a window under 1024 pixels wide. In the bar, the last name of `Breadcrumbs` is the page's title and its heading of level 1. A link "Skip to content" is the first thing the Tab key reaches. On a phone the places stand in rows above the page.

It needs a `TooltipProvider` above it.
