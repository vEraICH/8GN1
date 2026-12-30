# AvatarStack

## Purpose

A row of overlapping avatars standing for a group of people, with a count for those that do not fit.

## Use when

- You are showing a small group in little space: who is watching an item, who is assigned, who is in a project.

## Do not use when

- There is one person. Use `Avatar`.
- People must be read by name or picked from. Use a list, or `PeoplePicker`.
- The group is large and the number matters more than the faces. Write the number.

## Options

<!-- options:start -->

### AvatarStack

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `people` (required) | `StackedPerson[]` |  | The group, in the order to show them. |
| `max` | `number` | `3` | How many avatars before the count. Past about five they stop being told apart. |
| `size` | `'sm' \| 'md' \| 'lg'` | `"sm"` | How large each avatar is. |
| `label` | `string` |  | What a screen reader reads for the group. Without it, every name. Empty when the words beside it name the people: then nothing is read. |

<!-- options:end -->

What each option does:

- `people`: the group, in the order to show them. Each has an `id`, a `name`, and optionally `kind` (`human` or `agent`) and `src` (a picture). The stack makes the letters from the name.
- `max`: how many avatars to show before the count. 3 by default.
- `size`: `sm` (the default), `md` or `lg`. The larger the discs, the more they lie on one another, so that the letters stay free. A pair with an M or a W, such as KM or WM, and a wide Arabic pair lose part of a stroke under the next disc. They can still be read.
- `label`: what a screen reader hears for the group. By default it is every name, separated by commas. The stack is one picture to a screen reader, so nothing inside it is read as well. With an empty `label` nothing is read at all: only when the words beside it already stand for these people.

The count is a disc like the others, and wider when its number needs it. From right to left the row begins at the right, and the count still reads "+3".

With no people, the stack renders nothing.

`initials(name)` is exported from the same file. It turns "Robin Stone" into "RS" and an empty name into "?". Use it wherever you need an avatar's letters.

## Samples

| Sample | Shows |
| --- | --- |
| `few` | One, two and three people |
| `overflow` | Six people shown as three and "+3" |
| `sizes` | The three sizes |
| `max` | Showing two, and five, before the count |
| `withLabel` | A stack next to words that stand for it, with an empty label |

## Rules

1. **Pass everyone in `people`, not only those you want shown.** The stack works out the count; if you cut the list yourself the "+3" will be wrong.
2. **Put the most relevant people first.** Only the first `max` are shown.
3. **Mark agents with `kind: "agent"`.**
4. **Place it on a surface-coloured background.** The ring between avatars is the surface colour, and shows as a wrong-coloured line on anything else.
5. **When words beside it already say who these are, pass an empty `label`,** or a screen reader reads every name and then the sentence. When a person must hear who they are and the words only say how many, leave `label` out.
6. **Keep `max` small.** Past about five, the avatars stop being told apart.
