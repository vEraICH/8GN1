# HoverCard

## Purpose

Shows a card of details about a link or an item when the pointer rests on it.

## Use when

- A link or a row names something, and a glance at its details saves opening it: a task, a person, a file.
- The details are extra. The page works without them.

## Do not use when

- A few words are enough. Use `Hint`.
- The card has controls the person must use. Use `Popover`, which opens on a press and works on a phone.
- The details are needed to use the page. Show them on the page.

## Options

<!-- options:start -->

### HoverCard

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `open` | `boolean` |  | Whether the card is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `defaultOpen` | `boolean` |  | Whether it is open at first, when `HoverCard` keeps the state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the pointer or the keyboard opens or closes it. |
| `openDelay` | `number` | `400` | How long the pointer rests before the card appears, in milliseconds. |
| `closeDelay` | `number` | `120` | How long the card stays after the pointer has left, in milliseconds. |

### HoverCardTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the trigger, instead of a link around it. |

### HoverCardContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"bottom"` | The side of the trigger it opens on. It takes the other side when this one has too little room. |
| `align` | `'start' \| 'center' \| 'end'` | `"start"` | Which edge of the trigger it lines up with. It slides along it to stay on the screen. |
| `sideOffset` | `number` | `8` | The gap between the card and its trigger, in pixels. |

<!-- options:end -->

## Composition

```
HoverCard
├── HoverCardTrigger    around the link or item, one, with `asChild`
└── HoverCardContent    the card, one
    └── your rows       a title and a few facts, each with its own padding
```

How the parts fit:

- `HoverCard` is the root. `openDelay` is how long the pointer must rest before the card appears, 400 milliseconds by default, and `closeDelay` how long it stays after the pointer leaves, 120 milliseconds.
- `HoverCardTrigger` wraps the link or item. Use `asChild`.
- `HoverCardContent` is the card: 80 steps wide, which is 300 pixels in compact and 350 in comfortable, no padding, placed below the trigger and aligned to its start. `side`, `align` and `sideOffset` change the placement.

The card may stand in the middle of a sentence. It is drawn above everything else and takes the density of the region its trigger is in.

The card has no padding so that rows can run edge to edge. Add padding to the blocks you put inside.

## Samples

| Sample | Shows |
| --- | --- |
| `details` | A link in a sentence, with a card of details |

Rest the pointer on the link to see the card, or move to it with the Tab key.

## Rules

1. **The trigger goes somewhere.** It is a link or a control that opens the full item, so a person who cannot hover still reaches the details.
2. **Nothing in the card is the only way to do something.** A finger never opens a hover card, and the Tab key does not go into one.
3. **Keep the default open delay.** A card that appears at once flickers as the pointer crosses the page.
4. **Keep the card short:** a title and a few rows. No scrolling.
5. **Do not change its width.** If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
