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
| `people` (required) | `StackedPerson[]` |  |  |
| `max` | `number` | `3` | How many faces before the +N disc. Default 3 — past that the discs stop being distinguishable. |
| `size` | `'sm' \| 'md' \| 'lg'` | `"sm"` |  |
| `label` | `string` |  | Overrides the generated aria-label when the surrounding text already names the group. |

<!-- options:end -->

What each option does:

- `people`: the group, in the order to show them. Each has an `id`, a `name`, and optionally `kind` (`human` or `agent`) and `src` (a picture). The stack makes the letters from the name.
- `max`: how many avatars to show before the count. 3 by default.
- `size`: `sm` (the default), `md` or `lg`.
- `label`: what a screen reader hears for the group. By default it is every name, separated by commas.

With no people, the stack renders nothing.

`initials(name)` is exported from the same file. It turns "Robin Stone" into "RS" and an empty name into "?". Use it wherever you need an avatar's letters.

## Samples

| Sample | Shows |
| --- | --- |
| `few` | One, two and three people |
| `overflow` | Six people shown as three and "+3" |
| `sizes` | The three sizes |
| `max` | Showing two, and five, before the count |
| `withLabel` | A stack next to words, with its own label |

## Rules

1. **Pass everyone in `people`, not only those you want shown.** The stack works out the count; if you cut the list yourself the "+3" will be wrong.
2. **Put the most relevant people first.** Only the first `max` are shown.
3. **Mark agents with `kind: "agent"`.**
4. **Place it on a surface-coloured background.** The ring between avatars is the surface colour, and shows as a wrong-coloured line on anything else.
5. **When words beside it already say who these are, pass the same words as `label`,** or a screen reader reads every name and then the sentence.
6. **Keep `max` small.** Past about five, the avatars stop being told apart.
