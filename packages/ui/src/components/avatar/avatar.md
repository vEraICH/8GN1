# Avatar

## Purpose

A small picture or pair of letters standing for one person or one agent.

## Use when

- You are showing who something belongs to, who did something or who is in a list, next to their name or where the name is known from context.

## Do not use when

- You are showing several people together. Use `AvatarStack`, which handles overlap and "+3".
- The picture is a logo or an illustration, not a person or agent.
- The avatar must be pressed to open a menu. Wrap it in a `Button`; an avatar is not a control.

## Options

<!-- options:start -->

### Avatar

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `fallback` (required) | `string` |  | The letters shown without a picture, while it loads, and when it fails. |
| `src` | `string` |  | The address of the picture. |
| `alt` | `string` |  | The name a screen reader reads for the picture, and for the letters while they stand in its place. |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` | How large it is. It is not a control, so these are not the control heights. |
| `kind` | `'human' \| 'agent'` | `"human"` | `agent` for an AI agent or any automated actor. |

<!-- options:end -->

What each option does:

- `fallback`: the letters shown when there is no picture, or while it loads, or if it fails. Required. Use `initials(name)` from `avatar-stack` to make them.
- `src`: the address of the picture. It appears when it has loaded, and not before. With a new `src` the letters stand again until the new picture has loaded.
- `alt`: the picture's text for screen readers. Pass the person's name. It is read for the letters too, while they stand in the picture's place. If left out, `fallback` is used, which is rarely useful. Without `src` it does nothing.
- `size`: `sm` (17.5 pixels, 15 in a compact region), `md` (21.875, or 18.75; the default) or `lg` (30.625, or 26.25). The letters grow with it. These are no control heights: an avatar is not a control. It keeps its size in a row: a long name beside it does not squeeze it.
- `kind`: `human` (a circle, the default) or `agent` (a square with the small corner, in the review colour).

## Samples

| Sample | Shows |
| --- | --- |
| `sizes` | A person in the three sizes |
| `agent` | An agent in the three sizes |
| `withPicture` | A picture, and an unknown person |
| `withName` | An avatar next to a name |

## Rules

1. **Always set `kind="agent"` for an AI agent or any automated actor.** The shape and colour are how people tell a machine from a colleague at a glance.
2. **Make the letters with `initials(name)`.** It gives two capitals, and `?` when there is no name. Do not write your own.
3. **Next to a visible name, hide the avatar from screen readers** with `aria-hidden`, so the name is not read twice. Alone, pass the name in `alt` (with a picture) or `aria-label` (without one).
4. **Do not change the size with `className`.** There are three sizes; pick one. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
5. **Do not use colour to mean something else,** such as online or away. The avatar has no such option.
6. **Do not use the classes `letters-sm`, `letters-md` and `letters-lg` for words.** They size the letters in an avatar with their disc, as an icon is sized. For words there is the type ladder: `text-caption` to `text-heading`.
