# Skeleton

## Purpose

A grey block that stands in for content while it loads.

## Use when

- Content is loading and you know its layout: a list, a card, a panel. Put blocks where the real pieces will be, so nothing jumps when they arrive.

## Do not use when

- You do not know what shape the content will have. Use `LoadingBar`.
- Loading has finished and there is nothing to show. Use `EmptyState`.
- The whole app is starting. Use `ShellSplash`, in the shell's instructions.
- The wait is usually too short to see. Show nothing; a flash of grey is worse.

## Options

<!-- options:start -->

### Skeleton

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

With forced colours (Windows' contrast themes) the fill is gone, and a skeleton is a dashed outline.

A skeleton has the small corner and no size of its own. Give each one a height and a width with `className`, such as `h-4 w-2/3`. Add `rounded-full` for a circle. This is the styling the component expects.

## Samples

| Sample | Shows |
| --- | --- |
| `lines` | Three lines of text |
| `row` | A round picture with two lines |
| `card` | A card with a title, text and a button |

The blocks fade in and out slowly; the pictures show one moment.

## Rules

1. **Match the real layout:** the same heights, widths and gaps as the content that will replace it. That is the whole point.
2. **Skeletons are hidden from screen readers.** Tell them the area is loading another way: `aria-busy="true"` on the container, or a `LoadingBar` with a label.
3. **Use a few blocks, not many.** Three to five rows say "a list is loading" as well as thirty.
4. **Set only size and corner shape with `className`.** Leave the colour and the motion alone. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
5. **Do not put text or controls inside a skeleton.**
