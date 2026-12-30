# A screen's settings

A block. Build it in your app from the components below; there is nothing to import. How blocks work: [the blocks index](../index.md).

## Purpose

Holds how one screen is shown behind one gear at the end of its header: what is on or off, one of several, and what opens something larger.

## Use when

- A screen has a few settings for how it is shown: which parts are drawn, how the rows are grouped, which columns. They are turned now and then, and should not take room on the screen.

## Do not use when

- The settings belong to the account, the project or the app. Those go on a settings page.
- It is a filter or a sort that people change many times a session. Keep it on the screen.
- It is something a person must see, such as a warning or an error. A closed gear hides it.
- There are more than eight entries, or a setting needs a field, a slider or an Apply button. Use a settings page, or a `Popover` or a `Dialog` of your own.

## Built from

`DropdownMenu` and its items, `Button`, and where something larger opens, `Dialog`. Read each one's own instruction file; its rules still hold inside the block.

## Composition

<!-- composition:start -->

```
screen-settings                         on the Button that opens it
└── DropdownMenu
    ├── DropdownMenuTrigger             what opens it, one, asChild "true"
    │   └── Button                      the gear, one, iconOnly "true", variant "ghost"
    └── DropdownMenuContent             the settings, one, align "end", at most 8 entries in all
        ├── DropdownMenuSwitchItem      a setting that is on or off, 0 to 6
        ├── DropdownMenuRadioGroup      one of several, 0 to 2
        │   ├── DropdownMenuLabel       its heading, one
        │   └── DropdownMenuRadioItem   a value, 2 to 5
        └── DropdownMenuItem            opens something larger, 0 to 2
```

<!-- composition:end -->

Put the block's name on the gear `Button`. The menu draws no element of its own, so there is no outer one:

```tsx
<DropdownMenuTrigger asChild>
  <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings">
    {gear}
  </Button>
</DropdownMenuTrigger>
```

What the tree does not say:

- **Always `asChild` on the trigger.** Without it a button is drawn inside a button.
- **The gear is your own drawing,** an `svg` with `aria-hidden` and no `width` or `height`: the package carries no icons.
- **An entry** is a `DropdownMenuSwitchItem`, a `DropdownMenuRadioItem` or a `DropdownMenuItem`. A heading and a line are none.
- **A `DropdownMenuSeparator`** between the kinds draws a line. Put one where a new kind begins.
- **The chosen one of several shows a tick** only if you draw it: a `DropdownMenuItemIndicator` in each `DropdownMenuRadioItem`, with `className="justify-between"` on the item to put it at the end. The tick is an `svg` of your own too, and it needs `className="size-4"`: a menu gives a drawing no size, as a `Button` does, and without one nothing is seen.
- **The heading goes inside the `DropdownMenuRadioGroup`,** as its first child.
- **A second line** is `detail` on an item. Give it to every entry, or to none.
- **A switch keeps the menu open. A choice and an action close it.**
- **What is larger stands beside the menu:** keep whether a `Dialog` is open in your state, open it from the item's `onSelect`, and write the `Dialog` next to the `DropdownMenu`, not inside it.

## What you shape

- The settings, their words and their order inside each kind.
- Whether there is a one-of-several, such as "Group by".
- What opens from the last items, such as a `Dialog` to choose columns.
- Whether the gear has a tooltip at a desk. If it does, put `Hint` around the trigger, `<Hint label="Board settings"><DropdownMenuTrigger asChild>…</DropdownMenuTrigger></Hint>`, with a `TooltipProvider` once above.
- The size of the gear: the same `size` as the buttons beside it.

## What must hold

1. **checked** One gear: an icon-only `Button`, `variant="ghost"`, inside the trigger, which has `asChild`. It has an `aria-label`: that is Button's own rule, and the package's checker reports a gear without one.
2. **checked** Simple first: settings that are on or off, then one of several, then what opens something larger.
3. **checked** A setting takes effect at once. No `Button` is inside the menu: no Save, no Apply, no Done.
4. **checked** At most eight entries in all, of them at most six switches, two groups of two to five values, and two actions.
5. **checked** Nothing in it deletes or cannot be undone: no `variant="destructive"`.
6. **checked** A one-of-several has a heading, inside its group.
7. **promised** One gear for a screen, at the end of its header, after the main action, and named for the screen: "Board settings", not "Settings".
8. **promised** Name what is on, never a mode. No "Advanced mode", no "Simple mode", and no mark beside the gear.
9. **promised** Nothing a person must see is inside: no warning and no error.
10. **promised** Only how this screen is shown. A filter or a sort that is changed often stays on the screen. What belongs to the account or the project goes on a settings page.

"checked" means the verifier can prove it. The verifier is not in this package yet, so until it ships you keep these rules yourself. "promised" means you must do it; a person or a test confirms it.

## In the app frame

In a `ShellActions`, write the menu there, after the main action. The gear stays in the bar on a phone and does not move into "More actions". Put the `Dialog` outside `ShellActions`, such as in the page.

## Example

[screen-settings.example.tsx](screen-settings.example.tsx) is one whole example, with two states: `closed` and `open`.
