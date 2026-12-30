# Tooltip

## Purpose

Shows a few words naming or explaining a control when the pointer rests on it or it takes the keyboard focus.

## Use when

- An icon-only button needs its name shown: use `Hint`.
- A control's label is short and a few more words would help.

## Do not use when

- The person must read it to use the page. A tooltip is hidden until asked for, and a finger never opens one. Put the words on the page.
- The content is more than a short line, or has anything to press. Use `HoverCard` or `Popover`.
- The thing it would sit on is not a control: plain text or an icon that cannot take focus. Make it a control first, or show the words.

## Options

<!-- options:start -->

### TooltipProvider

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactNode` |  |  |
| `delayDuration` | `number` | `250` | How long the pointer rests before a tooltip appears, in milliseconds. |
| `skipDelayDuration` | `number` | `400` | How long after one tooltip has closed the next one appears at once, in milliseconds. |

### Tooltip

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `open` | `boolean` |  | Whether the tooltip is open, when you keep the state yourself. Use it with `onOpenChange`. |
| `defaultOpen` | `boolean` |  | Whether it is open at first, when `Tooltip` keeps the state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when the pointer or the keyboard opens or closes it. |
| `delayDuration` | `number` | `250` | How long the pointer rests before this one appears, in milliseconds. `TooltipProvider` says it for all. |

### Hint

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"top"` | The side of the control it opens on. It takes the other side when this one has too little room. |
| `align` | `'start' \| 'center' \| 'end'` | `"center"` | Which edge of the control it lines up with. It slides along it to stay on the screen. |
| `sideOffset` | `number` | `6` | The gap between the tooltip and its control, in pixels. |
| `label` (required) | `React.ReactNode` |  | The few words. Without them there is no tooltip, only the control. |
| `children` (required) | `React.ReactNode` |  | The one control it belongs to. |

### TooltipTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the trigger, instead of a plain button around it. |

### TooltipContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"top"` | The side of the control it opens on. It takes the other side when this one has too little room. |
| `align` | `'start' \| 'center' \| 'end'` | `"center"` | Which edge of the control it lines up with. It slides along it to stay on the screen. |
| `sideOffset` | `number` | `6` | The gap between the tooltip and its control, in pixels. |

<!-- options:end -->

With forced colours (Windows' contrast themes) a tooltip has a line round it, in the system's colour.

## Composition

```
TooltipProvider             once, near the top of the app
└── Hint                    around one control, with the words in `label`
    └── the control         a Button, a link or a field, one
```

`Hint` is made of these, for the rare case where you need them separately:

```
Tooltip
├── TooltipTrigger          around the control, one, with `asChild`
└── TooltipContent          the words, one
```

How the parts fit:

- `Hint` is the usual way. Wrap one control and pass `label`. `side` (`top` by default) and `align` place it. If `label` is empty, `Hint` shows the control alone, so a label that is sometimes missing needs no extra code.
- `TooltipProvider` must be somewhere above every tooltip, once, near the top of the app. It sets the delay before a tooltip appears: 250 milliseconds. After one has closed, the next one appears at once for 400 milliseconds. The keyboard never waits.
- `Tooltip`, `TooltipTrigger` and `TooltipContent` are the parts `Hint` is made of, for the rare case where you need them separately.

## Samples

| Sample | Shows |
| --- | --- |
| `hint` | `Hint` on an icon-only button |
| `below` | A tooltip placed below its control |
| `parts` | The three parts used directly |

There is never more than one tooltip open. It is drawn above everything else and takes the density of the region its control is in. Escape closes it, and leaves the dialog or the panel around it open.

Rest the pointer on a button, or move to it with the Tab key, to see its tooltip.

## Rules

1. **A tooltip adds to a control's name; it does not replace it.** An icon-only button still needs `aria-label`.
2. **Mount `TooltipProvider` once, near the top of the app.** A tooltip with no provider above it throws an error.
3. **Keep it to one short line,** a few words. No full stop.
4. **Wrap exactly one control,** and it must be able to take focus: a `Button`, a link, an input.
5. **Never put the only copy of important information in a tooltip.** People on phones will not see it.
6. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
