# Spinner

## Purpose

A small turning mark that says something is being waited for.

## Use when

- A part of the page is waiting and there is no telling how long: a panel being filled, a search running.
- You want a few words beside it that say what is being waited for.

## Do not use when

- A button was pressed and its action is running. Use `loading` on `Button`, which draws this spinner itself.
- The shape of what is coming is known. Use `Skeleton`, so the page does not jump.
- A whole surface is fetching and keeps its content. Use `LoadingBar`.
- You know how far the task has got. Use `Progress`.
- The app is starting. Use `ShellSplash`, in the shell's instructions.

## Options

<!-- options:start -->

### Spinner

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` | `string` | `"Loading"` | Its name for a screen reader: what is being waited for. |

<!-- options:end -->

`label` is the name a screen reader hears. Say what is being waited for when that is not clear from the words around it.

It takes the colour of the text around it and is as large as an icon; it grows with density. It also accepts the attributes of an `<svg>`. With reduced motion asked for, it stands still.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | On its own |
| `withWords` | Beside words that say what is being waited for |

## Rules

1. **Show it only while something is really being waited for,** and take it away when that ends.
2. **One spinner for one wait.** A list with a spinner on every row says less than one for the list.
3. **For a wait of more than a few seconds, add words** that say what is happening.
4. **Do not put it inside a `Button` yourself.** Use `loading`, which also keeps the width and stops a second press.
5. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
