# Accessibility

The manifesto says: screens are for people, and accessibility is a rule, not a feature. This page says how far 8GN1 has got.

**Our aim is WCAG 2.2, level AA. 8GN1 has not been audited against it, and we do not claim to meet it.** What follows is what is checked today and what we know is missing. Written for version 0.1.0, on 24 December 2026.

## What is built in

- **Keyboard and focus.** Our own code handles focus, the Escape key and the arrow keys. Dialogs stand on the browser's own `<dialog>`, which makes the page behind them dead for a keyboard and a screen reader. Menus, popovers, tooltips, hover cards and toasts stand on the browser's own popover. In a dialog, the Tab key goes round through the browser's own bar, never to the page behind. A confirm dialog opens with the focus on Cancel.
- **Names.** Every component's instruction file has rules for names a screen reader reads: an icon-only button needs one, a dialog needs a title, a switch and a segmented control need one.
- **Colour is never the only sign.** States and priorities have a shape or a word as well as a colour. Charts ask for their numbers in text beside them.
- **Motion.** The theme switches its motion off for people who ask their device to reduce motion.
- **Two themes,** light and dark.

## What is checked, and how

| Check | How |
|---|---|
| Roles, names and labels | 189 checks in the components' tests, in 35 test files. They run on every change |
| A dialog with no title, an icon-only button with no name, a segmented control with no name | The checker reports them in a client's own code, before a person sees the screen |
| Every sample on desktop and phone widths, light and dark | Photographed and compared on every change. This finds a layout that breaks, not a barrier |
| Text contrast of the theme's main colours | Measured once, by calculation, for this page. The table below |

### Text contrast

WCAG asks for 4.5 to 1 for normal text.

| Pair | Light | Dark |
|---|---|---|
| Main text on the page | 14.5 | 15.3 |
| Secondary text on a surface | 7.8 | 9.7 |
| Muted text on a surface | 5.3 | 5.9 |
| White text on the brand colour | 5.6 | 4.7 |
| White text on the danger colour | 4.7 | **3.6** |
| Placeholder text in a field | **3.2** | **3.9** |

A client that sets its own brand colour must check its own contrast: white text is placed on it.

## Known gaps

- **Not audited.** No outside review, and no testing with a screen reader, by us or by anyone.
- **No automated accessibility scan** is part of the tests yet.
- **Contrast.** White on the danger colour in the dark theme, and placeholder text in both themes, are below 4.5 to 1.
- **Target size.** The small button is about 19 pixels tall and the default about 23. WCAG 2.2 asks for 24 unless there is space around the target. The look is dense on purpose, for work screens.
- **Words in English only.** A few components carry fixed English words (`ModeMark`, `DateField`, `MarkdownEditor`, the settings sheet). `PeoplePicker` takes its words from the client.
- **`DateField` opens the browser's own date picker.** How that works with assistive technology depends on the browser.
- **`Button variant="inline"` shows that it can be pressed only when pointed at.** On a touch screen nothing shows it.
- **The browser's own controls can be drawn dark on the light theme** in a page that allows both colour schemes. The catalogue states its scheme; the theme itself does not yet.
- **High contrast modes, zoom to 400% and text spacing** have not been tried.

## What the client still has to do

A component can be used badly. About half of the rules in the instruction files are about meaning, and no tool checks those: a clear title, the right component, an action that is confirmed before something is lost. The instruction files say what to do; the page is the client's.

## Telling us about a barrier

Open an issue: https://github.com/vEraICH/8GN1/issues. Say which component, which browser and, if you use one, which assistive technology. A barrier is treated as a bug.
