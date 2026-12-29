# Shell

## Purpose

The frame of an app: its main places, a bar with the page's title and actions, and the page inside. `ShellSplash` is what it shows while it starts.

## Use when

- You build an app: more than one screen, with places a person goes back and forth between. Use one `Shell` around all of them.
- You build one job from start to end, such as sign-in or a long form. Use a `Shell` without a `ShellNav`.
- The app is starting and nothing else can be drawn yet. Use `ShellSplash`.

Choose the frame from what the person asks for:

| The person asks for | Frame | How it is written |
| --- | --- | --- |
| An app with about six or more main places, or one that will grow | Side | `<Shell nav="side">`, the default |
| A small tool with a few places, and pages that want the width | Top | Not built yet. Use the side frame: folded, it gives the page nearly the whole width |
| One job from start to end: sign-in, a set-up in steps, a form, a document to read | None | A `Shell` with no `ShellNav` in it |

## Do not use when

- You divide one page into panels. Use `Tabs`.
- You show where a page lives, inside a page. Use `Breadcrumbs` alone.
- It is one part of a page that needs a border around it. Use `Card`.
- One area is loading and the frame is there already. Use `Skeleton` or `LoadingBar`, never `ShellSplash`.

## Options

<!-- options:start -->

### Shell

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `nav` | `'side'` | `"side"` | The frame: where the navigation stands. `side` is a column beside the page. Without a `ShellNav` it says nothing. |
| `navFolded` | `boolean` |  | Whether the navigation shows icons only, when you keep the state yourself. Use it with `onNavFoldedChange`. |
| `defaultNavFolded` | `boolean` |  | Whether it is folded at first, when `Shell` keeps the state. Without it, it is open in a wide window and folded in a narrower one. |
| `onNavFoldedChange` | `(folded: boolean) => void` |  | Called when the person folds or opens the navigation. |
| `skipLabel` | `string` | `"Skip to content"` | The words of the link that leads past the navigation to the page. |
| `openNavLabel` | `string` | `"Open the navigation"` | The words of the button that opens a folded navigation, and of the menu button on a phone. |
| `closeNavLabel` | `string` | `"Close the navigation"` | The words of the button that closes the navigation on a phone. |
| `foldNavLabel` | `string` | `"Fold the navigation"` | The words of the button that folds an open one. |
| `moreActionsLabel` | `string` | `"More actions"` | The words of the button that holds this page's other actions on a phone. |

### ShellNav

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The navigation's name for a screen reader, such as "Main". |

### ShellBrand

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `name` (required) | `string` |  | The product's name. |
| `logo` | `React.ReactNode` |  | The product's mark: an element, or the address of a picture. |
| `href` | `string` |  | The address of the app's first page. Without one the brand is not a link. |
| `asChild` | `boolean` | `false` | Put the brand on the one element inside it, such as your framework's own link. |

### ShellNavGroup

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The heading over the places. |

### ShellNavItem

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `href` | `string` |  | The address of the place. With `asChild` your own link has it. |
| `current` | `boolean` | `false` | The person is at this place. At most one is. |
| `icon` | `React.ReactNode` |  | A small drawing before the words. It is all that a folded navigation shows. |
| `badge` | `React.ReactNode` |  | A count or a word at the end of the place, such as how many are waiting. |
| `asChild` | `boolean` | `false` | Put the place's look on the one element inside it, such as your framework's own link. |

### ShellNavFooter

No options of its own. It accepts the attributes of the element it renders.

### ShellBar

No options of its own. It accepts the attributes of the element it renders.

### ShellActions

No options of its own. It accepts the attributes of the element it renders.

### ShellMain

No options of its own. It accepts the attributes of the element it renders.

### ShellSplash

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `logoSrc` (required) | `string` |  | The address of the product's logo. |
| `label` (required) | `string` |  | The product's name. |

<!-- options:end -->

What each option does:

- `nav`: the frame. `side` is the only one with a navigation so far. Without a `ShellNav` it says nothing.
- `navFolded`, `defaultNavFolded`, `onNavFoldedChange`: whether the navigation shows icons only. Say nothing and it is open in a window of 1024 pixels or more and folded in a narrower one, also on a page that a server drew. From the first press on, it stays as the person left it. To remember that, store what `onNavFoldedChange` gives you and hand it back as `defaultNavFolded`. If a server draws the page, keep it where the server can read it, such as a cookie, or the navigation will move when the page wakes up.
- `skipLabel`, `openNavLabel`, `closeNavLabel`, `foldNavLabel`, `moreActionsLabel`: the shell's own words, in your app's language.
- `ShellNav` `label`: the navigation's name for a screen reader. "Main" is enough.
- `ShellBrand` `logo`: an element such as an SVG, or the address of a picture. Without one the first letter of the name stands there.
- `ShellNavItem` `icon`: 8GN1 has no icons of its own. Pass one of your app's, an SVG that uses `currentColor`. For the account, pass an `Avatar`.
- `ShellNavItem` `current`: you say which place the person is at. The shell knows nothing about routes.
- `ShellNavItem` `badge`: a count or a word. In a folded navigation it is in the tooltip.
- `ShellSplash` `logoSrc` and `label`: the address of the logo, drawn 60 pixels tall, and the product's name. A screen reader hears "`label` loading"; in another language, set `aria-label` to the whole sentence.
- `asChild`, on `ShellBrand` and `ShellNavItem`: puts the look on your framework's own link.

```tsx
<ShellNavItem asChild icon={<ListIcon />} current={path === "/tasks"}>
  <NextLink href="/tasks">Tasks</NextLink>
</ShellNavItem>
```

Every part also takes the attributes of the element it draws.

## Composition

```
TooltipProvider               once, near the top of the app
└── Shell                     the frame, one
    ├── ShellNav              the navigation, one
    │   ├── ShellBrand        the product's mark and name, one, first
    │   ├── ShellNavItem      a place, any number
    │   ├── ShellNavGroup     a heading over some places, any number
    │   │   └── ShellNavItem  a place, two or more
    │   └── ShellNavFooter    the person's account, optional, last
    │       └── ShellNavItem  the account, one
    ├── ShellBar              the bar, one
    │   ├── Breadcrumbs       where this page lives, one
    │   │   └── Breadcrumb    a step, one or more; the last is this page
    │   └── ShellActions      this page's own actions, optional
    │       └── Button        an action, one to three
    └── ShellMain             the page, one
```

```tsx
<TooltipProvider>
  <Shell nav="side">
    <ShellNav label="Main">
      <ShellBrand name="Harbour" logo="/mark.svg" href="/" />
      <ShellNavItem href="/today" icon={<HomeIcon />}>Today</ShellNavItem>
      <ShellNavGroup label="Work">
        <ShellNavItem href="/tasks" icon={<ListIcon />} badge="12" current>Tasks</ShellNavItem>
        <ShellNavItem href="/files" icon={<FolderIcon />}>Files</ShellNavItem>
      </ShellNavGroup>
      <ShellNavFooter>
        <ShellNavItem href="/account" icon={<Avatar fallback="ML" aria-hidden="true" />}>Mara Lindholm</ShellNavItem>
      </ShellNavFooter>
    </ShellNav>
    <ShellBar>
      <Breadcrumbs>
        <Breadcrumb current>Tasks</Breadcrumb>
      </Breadcrumbs>
      <ShellActions>
        <Button variant="secondary">Export</Button>
        <Button>New task</Button>
      </ShellActions>
    </ShellBar>
    <ShellMain>{page}</ShellMain>
  </Shell>
</TooltipProvider>
```

**With no navigation,** the bar is the whole frame, and the product is named at its start:

```
Shell                         the frame, one
├── ShellBar                  the bar, one
│   ├── ShellBrand            the product's mark and name, one, first
│   ├── Breadcrumbs           where this page lives, one
│   │   └── Breadcrumb        a step, one or more; the last is this page
│   └── ShellActions          this page's own actions, optional
└── ShellMain                 the page, one
```

```tsx
<Shell>
  <ShellBar>
    <ShellBrand name="Harbour" logo="/mark.svg" href="/" />
    <Breadcrumbs>
      <Breadcrumb href="/berths">Berths</Breadcrumb>
      <Breadcrumb current>New berth</Breadcrumb>
    </Breadcrumbs>
    <ShellActions>
      <Button>Add berth</Button>
    </ShellActions>
  </ShellBar>
  <ShellMain>{form}</ShellMain>
</Shell>
```

- **The trail is one step back and the title** in this frame, on every width: an arrow with the name of the page above this one, and this page's name. Write the whole trail all the same. If the name above is no page, the step goes to the nearest one before it that is. A name in a component of your own is taken for a link, so let such a component draw one, or write a name that is no page as a plain `Breadcrumb`.

`ShellSplash` stands alone, before the frame is there. It needs no `Shell` and no `TooltipProvider` around it.

```tsx
if (!session) return <ShellSplash logoSrc="/mark.svg" label="Harbour" />;
```

What the frame does:

- **Only the page scrolls,** inside `ShellMain`. A long navigation scrolls inside itself, with the mark held at its top and the account at its foot.
- **Folded,** each place is its icon. Its name is a tooltip, and a screen reader still hears the name and the badge. A group's heading becomes a thin line.
- The first thing the Tab key reaches is the link "Skip to content", which moves the focus into the page. It is also the way into a new page for the keyboard: after a change of place the focus is still on the place that was pressed.
- **On a phone,** under 640 pixels, the navigation is a drawer. A button with three lines at the start of the bar opens it from the side. It closes when a place is chosen, on a tap beside it, on Escape and with its close button, and the focus goes back to that button. When a menu or a popover is open in it, the first Escape or tap closes that, and the next one the drawer. There is nothing to write for it: it is the same `ShellNav`.
  - What a person chooses closes it: a link, a `ShellNavItem`, an entry of a menu. A button that opens a menu or a popover does not, and neither does a plain `Button` in the foot. So write a place that opens a dialog as a `ShellNavItem`: `<DialogTrigger asChild><ShellNavItem asChild icon={…}><button type="button">Settings</button></ShellNavItem></DialogTrigger>`. A dialog that a plain `Button` opens lies over the drawer, and the drawer is still there after it.
  - **The trail is one step back and the title.** Write the whole trail all the same.
  - **The main action stays in the bar,** and the others go into a menu, "More actions", with the same words, icon, press or link. A `destructive` one is red there too, and a `loading` one is off.
  - **The bar stays in sight** while the whole page scrolls under it, because the menu button is in it. Without a `ShellNav` there is no such button, and the bar scrolls away with the page.
  - **A header of your own that sticks to the top of the page** slides under that bar. Let it stick only from 640 pixels up, with `sm:sticky sm:top-0`, where the page scrolls inside `ShellMain`.
- Under 640 pixels the button that folds the navigation is gone: a drawer is never folded.
- To make the account open a menu, give the item a button: `<DropdownMenuTrigger asChild><ShellNavItem asChild icon={…}><button type="button">Mara Lindholm</button></ShellNavItem></DropdownMenuTrigger>`.

## Samples

| Sample | Shows |
| --- | --- |
| `side` | The side frame, with groups, badges and an account |
| `folded` | The navigation folded to icons |
| `longNavigation` | More places than fit |
| `drawer` | The navigation on a phone |
| `moreActions` | The other actions on a phone |
| `comfortable` | The whole frame with more room, inside `Density` |
| `withYourOwnLinks` | A small app, with a framework's own links |
| `noNavigation` | One job from start to end: no navigation, and one step back |
| `splash` | What the app shows while it starts. The mark fades in and out slowly; the picture shows one moment |

Each sample fills the window, as the real one does. Only `splash` is made shorter.

## Rules

1. **One `Shell` on a screen, with at most one `ShellNav`, one `ShellBar` and one `ShellMain`.** Keep it around your routes and change only what is inside: then the navigation stays where the person scrolled it.
2. **One `ShellBrand`: at the top of the `ShellNav`, or at the start of the `ShellBar` when there is no `ShellNav`.** The product is named in one place.
3. **Give every place an `icon`.** Folded, the icon is all that is left of it. Without one the first letter stands there, and two places may begin with the same letter.
4. **Name a place in one or two words.** A longer name is cut off.
5. **Mark one place as `current`,** the one this page belongs to. A page that belongs to none marks none.
6. **Do not write a level 1 heading in the page.** The last name on the trail, the one marked `current`, is the page's title and is that heading. So every page has a trail in the bar, if only its own name. Begin with level 2.
7. **At most three actions in the bar, and at most one `primary`, the last one.** They act on this page. What acts on one part of the page stands in that part.
8. **Write the bar's actions as `Button`s directly inside `ShellActions`.** Anything else stays in the bar on a phone and is yours to make fit. That is a field, a fragment, a component of your own around a `Button`, a `Button` in a `Hint`, the button of a `Popover` or a menu, and a `Button` with only an icon and no `aria-label`. For an icon that needs a tooltip at a desk, give up the `Hint` or write the words. **In a Next.js app, write `ShellActions` and its `Button`s in a file with `"use client"`.** In a server component the shell cannot see that they are `Button`s: they all stay in the bar, and nothing says so.
9. **Say in the badge what it counts when the number alone does not say it.** Words that are only heard go in the badge too: `badge={<>12<span className="sr-only"> late</span></>}`.
10. **Do not restyle with `className`.** The shell sets its widths, heights, colours and lines itself. Two exceptions: padding on `ShellMain`, where `p-0` lets a map or a board reach the edges, and a `min-h-*` that makes a preview of `ShellSplash` shorter than the window. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
11. **Take the page back to its top yourself when the place changes, in two ways.** From 640 pixels up the page scrolls inside `ShellMain`: give it a `key` that is the page's address, or a `ref` and call `scrollTo(0, 0)` on it. On a phone the window scrolls: call `window.scrollTo(0, 0)` too, unless your router does. An app needs both.
12. **Mount `TooltipProvider` above the shell,** once for the app. Without it the shell throws an error.
13. **Show `ShellSplash` once, while the app starts.** When the frame has appeared, never go back to it: a slow page keeps the frame and shows a `LoadingBar`.
14. **Give the splash the product's own logo and name, and nothing else.** No text, no spinner, no progress bar. The background follows the theme, so use a logo that works on light and dark, or pass another `logoSrc` for each.
