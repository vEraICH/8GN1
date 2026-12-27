# Pagination

## Purpose

Moves a person through a long list one page at a time.

## Use when

- A table or a list is too long for one page, and a person may want to go back to a place in it.
- The server hands out the rows a page at a time.

## Do not use when

- The rows fit on one screen or two. Show them all.
- The steps are a task to be done in order. That is not paging: use `Button`s named after the steps.
- The choices are different kinds of content. Use `Tabs`.

## Options

<!-- options:start -->

### Pagination

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `page` (required) | `number` |  | The page shown, counted from 1. |
| `pageCount` (required) | `number` |  | How many pages there are. With one page or none, nothing is drawn. |
| `onPageChange` (required) | `(page: number) => void` |  | Called with the page a person asks for. |
| `total` | `number` |  | How many rows or things there are in all. With `pageSize`, the count is shown. |
| `pageSize` | `number` |  | How many of them are on one page. |
| `label` | `string` | `"Pages"` | The name of this navigation for a screen reader. |

<!-- options:end -->

`page` and `pageCount` say where you are. `onPageChange` is called with the page a person asks for: fetch it, then pass it back as `page`. Give `total` and `pageSize` together to show the count, such as "21 to 40 of 312". `label` names the navigation when a page has more than one.

It also accepts the attributes of a `<nav>`. It has no choice of rows per page and does not sort.

On a phone it shows previous, "Page 2 of 16" and next.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A few pages |
| `withCount` | With the count |
| `inTheMiddle` | Pages left out on both sides |
| `atTheEnds` | The first and the last page |

## Rules

1. **Keep the page yourself** and pass it back: `Pagination` holds no state.
2. **Go back to page 1 when a search or a filter changes,** or the person may be left on a page that is gone.
3. **Put it under what it pages.**
4. **Give each its own `label`** when a screen has two.
5. **With one page it draws nothing.** If the count must still show, write it yourself.
6. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
