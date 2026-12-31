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
| A small tool with a few places, and pages that want the width | Top | `<Shell nav="top">` |
| One job from start to end: sign-in, a set-up in steps, a form, a document to read | None | A `Shell` with no `ShellNav` in it |

The parts inside are the same for side and top, so changing the frame is one word.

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
| `nav` | `'side' \| 'top'` | `"side"` | The frame: where the navigation stands. `side` is a column beside the page, `top` a row above it. Without a `ShellNav` it says nothing. |
| `navFolded` | `boolean` |  | Whether the navigation shows icons only, when you keep the state yourself. Use it with `onNavFoldedChange`. |
| `defaultNavFolded` | `boolean` |  | Whether it is folded at first, when `Shell` keeps the state. Without it, it is open in a wide window and folded in a narrower one. |
| `onNavFoldedChange` | `(folded: boolean) => void` |  | Called when the person folds or opens the navigation. |
| `skipLabel` | `string` | `"Skip to content"` | The words of the link that leads past the navigation to the page. |
| `openNavLabel` | `string` | `"Open the navigation"` | The words of the button that opens a folded navigation, and of the menu button on a phone. |
| `closeNavLabel` | `string` | `"Close the navigation"` | The words of the button that closes the navigation on a phone. |
| `foldNavLabel` | `string` | `"Fold the navigation"` | The words of the button that folds an open one. |
| `moreActionsLabel` | `string` | `"More actions"` | The words of the button that holds this page's other actions on a phone. |
| `moreLabel` | `string` | `"More"` | In the top frame, the words of the button that holds the places that do not fit in the row. |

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
| `icon` | `React.ReactNode` |  | A small drawing before the words. It is all that a folded navigation shows. Inside a `ShellNavSection` it is not drawn. |
| `badge` | `React.ReactNode` |  | A count or a word at the end of the place, such as how many are waiting. |
| `asChild` | `boolean` | `false` | Put the place's look on the one element inside it, such as your framework's own link. |

### ShellNavSection

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | The section's name: one or two words. |
| `icon` | `React.ReactNode` |  | A small drawing before the name. It is all that a folded navigation shows. |
| `defaultOpen` | `boolean` |  | Whether it is open at first, when the section keeps the state. Without it, it is open when the current place is inside. |
| `open` | `boolean` |  | Whether it is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the person opens or closes it. |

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

- `nav`: the frame. `side` is a column beside the page, `top` a row above it. In a window under 640 pixels both are the same drawer. In the top frame nothing folds: `navFolded`, `defaultNavFolded` and `onNavFoldedChange` say nothing, and there is no button for it. Without a `ShellNav`, `nav` says nothing.
- `navFolded`, `defaultNavFolded`, `onNavFoldedChange`: whether the navigation shows icons only. Say nothing and it is open in a window of 1024 pixels or more and folded in a narrower one, also on a page that a server drew. From the first press on, it stays as the person left it. To remember that, store what `onNavFoldedChange` gives you and hand it back as `defaultNavFolded`. If a server draws the page, keep it where the server can read it, such as a cookie, or the navigation will move when the page wakes up.
- `skipLabel`, `openNavLabel`, `closeNavLabel`, `foldNavLabel`, `moreActionsLabel`, `moreLabel`: the shell's own words, in your app's language.
- `ShellNav` `label`: the navigation's name for a screen reader. "Main" is enough.
- `ShellBrand` `logo`: an element such as an SVG, or the address of a picture. Without one the first letter of the name stands there.
- `ShellNavItem` `icon`: 8GN1 has no icons of its own. Pass one of your app's, an SVG that uses `currentColor`. For the account, pass an `Avatar`. The row of the top frame draws no icon, but for the account in its foot. Give them all the same: the drawer on a phone draws them, and changing the frame stays one word.
- `ShellNavItem` `current`: you say which place the person is at. The shell knows nothing about routes. Say `current` on the place, also when your link marks itself: the place gets its look, and its section opens, from this option.
- `ShellNavItem` `badge`: a count or a word. In a folded navigation it is in the tooltip.
- `ShellNavSection` `label` and `icon`: as for a place. The section is a button and no link: it leads nowhere by itself.
- `ShellNavSection` `defaultOpen`, `open`, `onOpenChange`: whether its places are shown. Say nothing and it is open when the current place is inside, also on a page that a server drew. It opens by itself when the person comes to a place inside, and then stays open until they close it. With `open` you decide, and nothing opens by itself. `onOpenChange` is called for a press on the section only. It is not called when the section opens by itself, nor for the small panel of a folded navigation. So an app that stores the state stores "open" too when the person goes to a place inside. In the row of the top frame these three say nothing: the name opens a small panel.
- `ShellSplash` `logoSrc` and `label`: the address of the logo, drawn 70 pixels tall (60 in a compact region), and the product's name. A screen reader hears "`label` loading"; in another language, set `aria-label` to the whole sentence.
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
    │   │   ├── ShellNavItem  a place, two or more, sections counted too
    │   │   └── ShellNavSection   as below
    │   ├── ShellNavSection   a name that opens to its places, any number
    │   │   └── ShellNavItem  a place without an icon, two or more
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
        <ShellNavSection label="Projects" icon={<BoxIcon />}>
          <ShellNavItem href="/projects/active">Active</ShellNavItem>
          <ShellNavItem href="/projects/archive">Archive</ShellNavItem>
        </ShellNavSection>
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

- **Only the page scrolls,** inside `ShellMain`. A long navigation beside the page scrolls inside itself, with the mark held at its top and the account at its foot.
- **The keys reach the page.** From 640 pixels up, while the page can scroll, `ShellMain` is a stop of the Tab key, so that PageDown and Space scroll it from there or from "Skip to content".
- **A page prints whole.** On paper the frame is as tall as its page, and the navigation, the bar and "Skip to content" are left out. To keep the bar on paper, give `ShellBar` the class `print:flex`. A part whose height comes from the window and not from what is in it, such as a map in `h-full` or anything in `absolute inset-0`, has none on paper: give `ShellMain` the class `print:h-dvh`, and it is as tall as one sheet.
- **In the top frame** the navigation is one row above the bar: the mark, the places, and the account at the far end. It never becomes two rows.
  - **What does not fit goes behind "More",** a button after the last place that opens a small panel. Places leave from the end, a section as a heading with its places under it, a group's places under its heading. The current place, or the section it is in, stays in the row: it changes places with the last one that fits. So put what matters most first.
  - **A section's name opens a small panel** under it.
  - **A page that a server drew** shows one row that hides what runs out of it, until the code runs. Nothing moves then but what goes behind "More", and "More" itself.
  - **A name longer than about 260 pixels (225 in a compact region) is cut off** there. In a window too narrow for the mark, the current place, "More" and the account, the mark's words and the account's are cut first.
  - **A group is a short line** before its places in the row. Its heading is heard there, and seen only in "More". If the heading matters, use the side frame.
  - **Only a `ShellNavItem` and a `ShellNavSection` leave the row.** Anything else you put there stays, also in a group, and takes room from the places. A place that opens a `Popover` stays too: use a menu or a `Dialog` when the place may go behind "More".
  - **The panel of "More" draws a copy** of each place in it while it is open, as the folded panel of a section does; see below what that means for a `ref`, an `id` and a `data-testid`. The one in the row stays, unseen, and keeps them.
- **Folded,** each place is its icon. Its name is a tooltip, and a screen reader still hears the name and the badge. A group's heading becomes a thin line.
- **A section** opens in place and pushes what is below it down. Closed, in a folded navigation or in the row of the top frame, it takes the accent's colour when the current place is inside. **Folded,** its icon opens a small panel beside it, with the section's name and its places. The Tab key walks them, and the panel closes on Escape, on a press outside and when a place is pressed. The panel draws the places a second time while it is open:
  - A `ref` or an `id` on a place, or on your own link inside it, stays with the one in the navigation. A place that opens something, such as a menu, has them on both.
  - What a place or its badge keeps for itself, it keeps twice. A badge that loads its number loads it again at each opening, so load it above the shell.
  - A `data-testid`, and an `id` on something inside the place, are there twice. In a test, look inside the group with the section's name.
- **With forced colours** (Windows' contrast themes) fills and our colours are gone, so a bar marks the current place: at its start in a list, under it in the row. A section that holds the current place out of sight has the same bar. The line between two groups of a folded navigation is drawn there too.
- **From right to left** the frame is mirrored: the navigation and its drawer are at the right, and the fold sign and a closed section's chevron point the other way. Write `dir="rtl"` or `dir="ltr"`; `dir="auto"` is not followed.
- The first thing the Tab key reaches is the link "Skip to content", which moves the focus into the page. It is also the way into a new page for the keyboard: after a change of place the focus is still on the place that was pressed.
- **On a phone,** under 640 pixels, the navigation is a drawer. (For a person with larger text the line lies higher, as `sm:` does.) A button with three lines at the start of the bar opens it from the side. It closes when a place is chosen, on a tap beside it, on Escape and with its close button, and the focus goes back to that button. When a menu or a popover is open in it, the first Escape or tap closes that, and the next one the drawer. When what has the focus in the open drawer goes away, the focus stays in the drawer. There is nothing to write for it: it is the same `ShellNav`.
  - What a person chooses closes it: a link, a `ShellNavItem`, an entry of a menu. A button that opens a menu or a popover does not, and neither does a plain `Button` in the foot. So write a place that opens a dialog as a `ShellNavItem`: `<DialogTrigger asChild><ShellNavItem asChild icon={…}><button type="button">Settings</button></ShellNavItem></DialogTrigger>`. Not inside a section: there, keep the `Dialog` outside the navigation and open it with `open`. A dialog that a plain `Button` opens lies over the drawer, and the drawer is still there after it.
  - **A section** opens in place there. Its name leaves the drawer open, and a place in it closes it.
  - **The trail is one step back and the title.** Write the whole trail all the same.
  - **The main action stays in the bar,** and the others go into a menu, "More actions", with the same words, icon, press or link. A `destructive` one is red there too, and a `loading` one is off.
  - **The bar stays in sight** while the whole page scrolls under it, because the menu button is in it. Without a `ShellNav` there is no such button, and the bar scrolls away with the page.
  - **A header of your own that sticks to the top of the page** slides under that bar. Let it stick only from 640 pixels up, with `sm:sticky sm:top-0`, where the page scrolls inside `ShellMain`.
- Under 640 pixels the button that folds the navigation is gone: a drawer is never folded.
- To make the account open a menu, give the item a button: `<DropdownMenuTrigger asChild><ShellNavItem asChild icon={…}><button type="button">Mara Lindholm</button></ShellNavItem></DropdownMenuTrigger>`. A place in a section can do the same: in the folded panel the menu opens over the panel, and the panel stays until the person leaves it. A `Dialog` is different. For a place in a section, keep it outside the navigation and open it with its `open` option: the panel closes when the dialog takes the focus, and would take it along.

## Samples

| Sample | Shows |
| --- | --- |
| `side` | The side frame, with groups, badges and an account |
| `top` | The top frame, with the same parts |
| `topMore` | The top frame with more places than fit: the rest are behind "More" |
| `topSection` | A section in the top frame, open |
| `folded` | The navigation folded to icons |
| `longNavigation` | More places than fit |
| `drawer` | The navigation on a phone |
| `drawerSection` | The navigation on a phone, with a section open |
| `moreActions` | The other actions on a phone |
| `sections` | A second level: one section open, with the current place inside, and one closed |
| `sectionClosed` | A closed section that holds the current place |
| `sectionsFolded` | Sections in a folded navigation. Press an icon to see its panel |
| `compact` | The whole frame with less room, inside `Density` |
| `withYourOwnLinks` | A small app, with a framework's own links |
| `noNavigation` | One job from start to end: no navigation, and one step back |
| `splash` | What the app shows while it starts. The mark fades in and out slowly; the picture shows one moment |

Each sample fills the window, as the real one does. Only `splash` is made shorter.

## Rules

1. **One `Shell` on a screen, with at most one `ShellNav`, one `ShellBar` and one `ShellMain`.** Keep it around your routes and change only what is inside: then the navigation stays where the person scrolled it.
2. **One `ShellBrand`: at the top of the `ShellNav`, or at the start of the `ShellBar` when there is no `ShellNav`.** The product is named in one place.
3. **Give every place an `icon`, and every section.** Only the places inside a section have none. Folded, the icon is all that is left of it. In the top frame nothing needs one, but the drawer on a phone draws it. Without one the first letter stands there, and two places may begin with the same letter.
4. **Name a place in one or two words.** A longer name is cut off.
5. **Mark one place as `current`,** the one this page belongs to. A page that belongs to none marks none.
6. **Do not write a level 1 heading in the page.** The last name on the trail, the one marked `current`, is the page's title and is that heading. So every page has a trail in the bar, if only its own name. Begin with level 2.
7. **At most three actions in the bar, and at most one `primary`, the last one.** A screen's gear (the [settings block](../../blocks/screen-settings/screen-settings.md)) may come after it: its menu is not counted. They act on this page. What acts on one part of the page stands in that part.
8. **Write the bar's actions as `Button`s directly inside `ShellActions`.** Anything else stays in the bar on a phone and is yours to make fit. That is a field, a fragment, a component of your own around a `Button`, a `Button` in a `Hint`, the button of a `Popover` or a menu (a screen's gear among them, which is wanted), and a `Button` with only an icon and no `aria-label`. For an icon that needs a tooltip at a desk, give up the `Hint` or write the words. **In a Next.js app, write `ShellActions` and its `Button`s in a file with `"use client"`.** In a server component the shell cannot see that they are `Button`s: they all stay in the bar, and nothing says so.
9. **Say in the badge what it counts when the number alone does not say it.** Words that are only heard go in the badge too: `badge={<>12<span className="sr-only"> late</span></>}`.
10. **Do not restyle with `className`.** The shell sets its widths, heights, colours and lines itself. Two exceptions: padding on `ShellMain`, where `p-0` lets a map or a board reach the edges, and a `min-h-*` that makes a preview of `ShellSplash` shorter than the window. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
11. **Take the page back to its top yourself when the place changes, in two ways.** From 640 pixels up the page scrolls inside `ShellMain`: give it a `key` that is the page's address, or a `ref` and call `scrollTo(0, 0)` on it. On a phone the window scrolls: call `window.scrollTo(0, 0)` too, unless your router does. An app needs both. Move the focus into the new page after the place has changed, such as in an effect. Inside the press itself it goes back to the menu button on a phone.
12. **Mount `TooltipProvider` above the shell,** once for the app. Without it the shell throws an error.
13. **Show `ShellSplash` once, while the app starts.** When the frame has appeared, never go back to it: a slow page keeps the frame and shows a `LoadingBar`.
14. **Give the splash the product's own logo and name, and nothing else.** No text, no spinner, no progress bar. The background follows the theme, so use a logo that works on light and dark, or pass another `logoSrc` for each.
15. **Use a `ShellNavSection` only for two or more places that belong under one name.** One place alone stands by itself. If the name is a page too, make that page the first place inside, such as "All projects". When the places come from data, draw the section only when there are any: an empty one opens to nothing.
16. **Two levels, never three.** A section never stands inside a section. What lies deeper belongs in the page: `Tabs`, or a list.
17. **From about six places, use the side frame.** In the top frame the places that do not fit are one press further away, behind "More", and in a narrow window that may be most of them.
