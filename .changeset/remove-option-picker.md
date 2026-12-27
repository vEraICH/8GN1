---
"@8gn1/ui": minor
---

**Removed: `OptionPicker`.** These exported names are gone: `OptionPicker`, `OptionMark`, `PickOption`.

Build the **Choose and confirm** block in its place, from `RadioGroup`, `Radio` and `Button`: `blocks/choose-and-confirm/choose-and-confirm.md` in the package. It is a recipe, so there is nothing to import. A recommendation is a `Badge` in a choice's label.
