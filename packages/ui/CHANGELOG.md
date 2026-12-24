# @8gn1/ui

## 0.1.0

### Minor Changes

- f6a62ad: First release. Right the first time: components an AI agent can use correctly at once.
  
  **What is in it**
  
  - 42 React components for work screens, in eight groups, with light and dark themes and one brand colour to set.
  - An instruction file for every component, written for agents and shipped in the package: what it is for, when to use it, when not to, its options and its rules. Start at `dist/components/index.md`.
  - 139 samples, every one tested, on desktop and phone widths, in light and dark.
  - A checker, `@8gn1/ui/lint`: an ESLint config that reports code which breaks a component's rules, names the instruction file and the rule, and says what is allowed. Twelve rules, all under the name `8gn1/`. To break a rule on purpose, switch it off for one line and write the reason.
  - The theme, `@8gn1/ui/styles/theme.css`. Importing it after Tailwind is all the styling set-up there is.
  
  **Where it comes from**
  
  It is the component library of its first client, a product already in production, moved across with no change in look or behaviour. Every sample was compared with the source, picture by picture.
  
  Three things differ from that library, and the first client changes them when it moves to this package:
  
  - The data attribute for arrival motion is now `data-8gn1-arrive`.
  - The data attribute on a toast is now `data-8gn1-toast`.
  - The tower theme, a larger dark theme for wall displays, is not included.
  
  Import paths also change: components come from `@8gn1/ui`, and the stylesheet from `@8gn1/ui/styles/theme.css`.

  One fault of that library is fixed, with no change in look: a `Table` whose column of buttons has a visually hidden heading no longer makes the page scroll sideways on a phone.
  
  **What is not in it**
  
  - A way to copy a component's source into a project. That comes in 0.2.0.
  - An accessibility audit. The aim is WCAG 2.2 level AA; the known gaps are listed in `ACCESSIBILITY.md` in the repository.
