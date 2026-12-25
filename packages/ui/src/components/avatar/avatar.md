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
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` |  |
| `kind` | `'human' \| 'agent'` | `"human"` |  |
| `src` | `string` |  |  |
| `alt` | `string` |  |  |
| `fallback` (required) | `string` |  |  |
| `asChild` | `boolean` |  |  |

<!-- options:end -->

What each option does:

- `fallback`: the letters shown when there is no picture, or while it loads, or if it fails. Required. Use `initials(name)` from `avatar-stack` to make them.
- `src`: the address of the picture.
- `alt`: the picture's text for screen readers. If left out, `fallback` is used, which is rarely useful. Pass the person's name.
- `size`: `sm` (15 pixels), `md` (about 19, the default) or `lg` (about 26).
- `kind`: `human` (a circle, the default) or `agent` (a rounded square in the review colour).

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
