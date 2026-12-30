# Breadcrumbs

## Purpose

Shows where a page lives in the app, as a line of names that lead back up.

## Use when

- Pages stand inside other pages: a project in a list of projects, an order of a customer.
- A person may land on a page from outside, from a message for example, and needs the way up.

## Do not use when

- The app has one level of pages. The navigation says where the person is.
- The names are the steps of a task. A trail shows places, not progress.
- The names are the pages the person came through. That is what the browser's Back does.
- It switches between panels of one page. Use `Tabs`.

## Options

<!-- options:start -->

### Breadcrumbs

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  | The names, from the top of the app to this page: one `Breadcrumb` each. |
| `label` | `string` | `"Breadcrumb"` | The name of this navigation for a screen reader. |
| `moreLabel` | `string` | `"More places"` | The name of the button with three dots, and of the panel it opens. |

### Breadcrumb

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `href` | `string` |  | The address of the page. Without one the name is plain text: a section that is not a page. |
| `asChild` | `boolean` | `false` | Put the name's look on the one element inside it, such as your framework's own link. |
| `current` | `boolean` | `false` | This page: the last name. It is never a link. |

<!-- options:end -->

How the parts fit:

- `Breadcrumbs` is the trail. `label` is its name for a screen reader. `moreLabel` names the button with three dots and the panel it opens. It also accepts the attributes of a `<nav>`.
- `Breadcrumb` is one name. With `href` it is a link. Without, it is plain text: a section that is not a page. `current` marks this page: plain text too, whatever else you give it. It also accepts the attributes of an `<a>`.
- `asChild` puts the look on the one element inside it, so your framework's own link does the navigating:

```tsx
import NextLink from "next/link";

<Breadcrumbs>
  <Breadcrumb asChild>
    <NextLink href="/projects">Projects</NextLink>
  </Breadcrumb>
  <Breadcrumb current>Quay repairs</Breadcrumb>
</Breadcrumbs>
```

What it does by itself:

- **A long trail is shortened.** With more than four names, the first and the last two stay, and the rest are links in a small panel behind three dots.
- **A name with too little room is cut at its end.** Its full words are its tooltip, for the pointer and for the keyboard. A short name stays whole first, and the long ones share what is left. The last name keeps room for about eight letters, because it says where the person is. In the panel a long name is written out on several lines.
- **A name is never cut to less than about three letters.** Where there is no room for that, it goes behind the three dots too: from the front, but the first name last. The last name never goes. This is measured in the browser, so a page from a server may show all names for a moment.
- **In the bar of a `Shell` a phone shows one step back and the title:** an arrow with the name above this page, and this page's name.
- **From right to left** the trail runs from the right, and the sign between two names and the arrow back point the other way. Both follow the nearest `dir="rtl"` or `dir="ltr"`, not `dir="auto"`.
- **Elsewhere on a phone the trail goes on to a second line** when it is too long for one. A finger cannot open a tooltip, so a name is cut there only when it is longer than a whole line.
- **In the bar of a `Shell` the last name is the page's title:** a heading of level 1, in the look of a title. Everywhere else it is plain text.
- **In a `Shell` without a navigation the trail is one step back and the title,** on every width. Write the whole trail all the same.
- **It closes the panel** when a name in it is pressed, also when your router moves without loading the page. On Escape, the focus goes back to the dots.

## Composition

```
TooltipProvider           once, near the top of the app
└── Breadcrumbs           the trail, one
    └── Breadcrumb        a name, one or more: from the top of the app to this page, and the last is `current`
```

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | Two links and this page |
| `oneName` | A page at the top of the app: its own name alone |
| `notAPage` | A section that is not a page, as plain text |
| `long` | Seven names: the middle ones behind the dots |
| `hiddenNames` | The panel with the hidden names |
| `longNames` | Names that are cut, and the tooltip with the full words |
| `narrowRow` | A long trail with long names in little room |
| `leastRoom` | Four names where only two have room: the others behind the dots |
| `withYourOwnLink` | A framework's link wearing the look, with `asChild` |

## Rules

1. **The last name is this page, and only it is `current`.** Give it no `href`: a link to the page a person is on goes nowhere.
2. **A `TooltipProvider` must be above it,** once, near the top of the app. Without one it throws an error. A name that is cut has a tooltip.
3. **The trail shows where the page lives, not how the person came.** The same page always has the same trail. A page at the top of the app has a trail of one: its own name.
4. **Give every name, from the first to this page.** Do not shorten the trail yourself: `Breadcrumbs` does it, and keeps the hidden names within reach.
5. **Each child of `Breadcrumbs` is one name.** It counts its children to decide what to hide. A list or a fragment of names is fine; a component of yours that draws two names counts as one.
6. **Use the page's own title as its name,** in words alone. A name that differs from the title makes people think they are somewhere else.
7. **A name goes to a page or is plain text.** It is never an action: with `onClick` and no `href`, the keyboard cannot press it.
8. **At most one trail on a page,** above what it is about.
9. **In another language, set `label` and `moreLabel`.** Both are only heard, so a word left in English is easy to miss.
10. **Do not restyle it with `className`,** neither the trail nor a name: no colour, no height, no width. If it must be narrower, put it in a narrower box. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
