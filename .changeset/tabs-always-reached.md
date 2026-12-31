---
"@8gn1/ui": patch
---

The Tab key reaches a row of tabs also when the selected tab is disabled, when no tab has the value, and when nothing is selected (#643). The stop is the selected tab when it can be used, or else the first that can. It follows a tab that is disabled, enabled, added or removed while the page is open, also by a `<fieldset disabled>`.

**What changes without an error:** focus that comes to a tab from outside the row selects nothing: the Tab key, and your own `focus()`. Before, it selected the tab when `activationMode` was `"automatic"`. The arrow keys, Home, End and a press select as before. To open a tab from your code, set `value`.

A click with no mouse or key before it selects too, as a screen reader may press. One press calls `onValueChange` once; before, it could call it twice when you kept the value as it was.

**What your tests may notice:** a test that calls `tab.focus()` or `fireEvent.focus(tab)` to select it now needs a click. `fireEvent.click(tab)` selects.
