---
"@8gn1/ui": minor
---

**What is new.**

- **Components that are new:** `Shell`, `Density`, `Banner`, `Breadcrumbs`, `Combobox`, `DateField`, `DialogBody`, `Link`, `NumberInput`, `Pagination`, `RadioGroup`, `Spinner`, `DropdownMenuSwitchItem`.
- **Options that are new:** `Button` `loading`, `pressed`, `iconOnly`, `variant="inline"` and `size="xs"`; `detail` on menu items; `size` on `Input`, `Select`, `SegmentedControl` and `DialogContent`; `multiple` on `PeoplePicker` and `Combobox`.
- **Charts:** the plug-in `@8gn1/plugin-chart`, with `BarChart`, `LineChart`, `PieChart` and `Sparkline`. It needs `recharts@~3.11.3` and `@import "@8gn1/plugin-chart/styles.css";`.
- **Blocks**, recipes that you build from our parts: `dist/blocks/`.
- **In the theme:** tones (`success`, `warning`, `danger`, `neutral`, `accent`), text roles, a text ladder, a corner dial, control heights, six chart colours and the class `mirrored`. `data-corners` on the root is `sharp`, `default` or `soft`. If you have your own `mirrored` class or `--mirror` variable, rename it.
- **For your own parts, in Windows' contrast themes:** the classes `forced-chosen`, `forced-off`, `forced-edge`, `forced-edge-2`, `forced-no-edge`, `forced-line` and `forced-waiting`.
- **For plug-ins of your own:** `@8gn1/ui/plugin`. It is for plug-ins, not apps: the checker's rule `8gn1/plugin-door` reports an import of it, so switch it off in the plug-in's own files.
- **A new Vite project on TypeScript 7** can run the checker with oxlint 1.80 or newer. Add `"extends": ["./node_modules/@8gn1/ui/oxlint.json"]` to `.oxlintrc.json`. The project still needs `tailwindcss` and `@tailwindcss/vite`. On TypeScript 5 or 6.0, ESLint works as before.
- **Server components** can now draw `ConfirmDialog` and `Switch` with server actions.
- **By hand no longer:** a second line of Markdown or dialog styles, a scrolling body of your own in a large dialog (`DialogBody`), `overflow-x-auto` on tabs or segments, your own mirroring of `Progress` from right to left, your own message wiring on a `Field` with `htmlFor` (a screen reader would say it twice).
- **Parts of the checker:** it now knows the components of 8GN1's plug-ins, and reports the old theme names with what to write instead.
- **For an agent:** `rules.md` and the instruction files describe this release, and `components/index.md` names both plug-ins. Help text no longer has to stay comfortable in a compact region.
- `package.json` names the types at the top level too.
