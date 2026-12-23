---
"@8gn1/ui": minor
---

First release. The component library of its first client, moved across with no change in look or behaviour.

Three things differ from the library as its first client had it, and that client changes them when it moves to this package:

- The data attribute for arrival motion is now `data-8gn1-arrive`.
- The data attribute on a toast is now `data-8gn1-toast`.
- The tower theme, a larger dark theme for wall displays, is not included. There are two themes: light and dark.

Import paths also change: components are imported from `@8gn1/ui`, and the stylesheet from `@8gn1/ui/styles/theme.css`.
