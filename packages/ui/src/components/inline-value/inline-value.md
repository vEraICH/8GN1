# InlineValue

## Purpose

A value that reads as plain text and opens a picker when pressed, for editing a property in place.

## Use when

- A details panel shows a property that can be changed by picking: an owner, a status, a priority. Put it in a `Field orientation="horizontal"` and make it the trigger of a `Popover` or a `DropdownMenu`.

## Do not use when

- The value is a date. Use `InlineDate`.
- The value is typed, not picked. Use `Input`.
- You are in a form that is submitted. Use `Select`, which looks like a field.
- The value cannot be changed. Show plain text.

## Options

<!-- options:start -->

### InlineValue

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

`InlineValue` is a button. It accepts a button's attributes: `onClick`, `disabled`, `aria-label`.

`INLINE_VALUE` is the same look as a list of classes, for an element that cannot be this button.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A value at rest |
| `withMark` | A mark before the words |
| `empty` | No value yet |
| `open` | The look while its picker is open |
| `disabled` | A disabled value |

Point at a sample, or move to it with Tab, to see its edge appear.

## Rules

1. **Give it an `aria-label` that says the property and the value:** "Owner: Robin Stone". The visible text is only the value, which means nothing alone to a screen reader.
2. **Use it as the trigger of a picker** with `asChild`: `<PopoverTrigger asChild><InlineValue …>`. The trigger sets the open look for you.
3. **When there is no value, say so in words** such as "Nobody" or "None", with `className="text-placeholder"`. Never leave it blank; a blank button cannot be seen or pressed.
4. **Do not add a border or background.** Reading as text until pointed at is the point of it. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
5. **On a touch screen there is no pointing,** so nothing shows it can be pressed. Use it only where every value in the panel can be pressed, so people learn it once.
