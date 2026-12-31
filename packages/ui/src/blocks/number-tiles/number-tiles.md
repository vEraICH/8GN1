# Number tiles

A block. Build it in your app from the components below; there is nothing to import. How blocks work: [the blocks index](../index.md).

## Purpose

Shows a few numbers that matter, side by side: each with its label and, if you like, how it has changed.

## Use when

- The top of a dashboard or a record: this month's revenue, open tickets, the average rating.
- A person reads the numbers at a glance and does not work through them.

## Do not use when

- There are more than four, or they are compared row by row. Use a `Table`.
- The shape over time is the point. Use a chart from the chart plug-in.
- The number is a share of a whole that is on its way, such as an upload. Use `Progress`.
- A tile would be pressed to do something, or lead somewhere. A tile is read. Where a number has a list behind it, put a `Link` under the row, or beside the heading over it, and let it say where it goes: "All open complaints".

## Built from

`Card` and `CardContent`, text of your own, and `Skeleton` while the numbers load. Read each one's own instruction file; its rules still hold inside the block.

## Composition

<!-- composition:start -->

```
number-tiles           on an element of your own
└── Card               a tile, 1 to 4
    └── CardContent    its label and its number, one
        └── Skeleton   in place of what has not come, 0 to 2
```

<!-- composition:end -->

Put the block's name on the element around the row:

```tsx
<div data-8gn1-block="number-tiles" className="@container w-full">
```

## The row

The row has as many columns as it has room for. It asks its own width, not the window's, so it is right in a narrow panel too:

```tsx
<div className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @5xl:grid-cols-4">
```

With three tiles, write `@5xl:grid-cols-3`. With two, stop at `@lg:grid-cols-2`, and with one leave out both, or half of the row stays empty. `w-full` on the element with `@container` matters: without it, in a flex row, the element has no width at all.

## A tile

```tsx
<Card>
  <CardContent className="pt-3.5">
    <dl className="flex flex-col gap-1 wrap-anywhere">
      <dt className="text-small role-subtle">Revenue</dt>
      <dd className="text-heading role-strong tabular-nums"><bdi>{revenue}</bdi></dd>
      <dd className="text-small text-success-text">Up 8% from last month</dd>
    </dl>
  </CardContent>
</Card>
```

`bdi` keeps a number in its own order on a page that is read from right to left. A change written with a sign, such as "+8%", needs one too: without it, it is drawn as "8%+" there. A unit belongs to the number: write it inside the `bdi`, "14 kg".

## Which direction is good

Decide it for each number, not for the direction: more revenue is good, more complaints are bad. Good news gets `text-success-text`, bad news `text-danger-text`, and no change or nothing to compare `role-subtle`. The colour comes on top. The words say the direction by themselves: "Up 3 from last month". An arrow is not enough: a drawn one is not read aloud, and a typed one is often left out.

A person who does not see the colours, or has asked the system for its own, gets the words only. So read the label and the change together, without the colour. "Open complaints, up 3" is plainly bad news. "Time on a page, up 3 minutes" may be either: add it, "Up 3 minutes from last month, better". When in doubt, add it.

## A number that is wider than its tile

With large text on a phone a long number does not fit on one line. Let it break after its separators, by putting a `<wbr />` after each: see `breakable` in the example. Without it the browser breaks between two digits, and "12,480,900.0" with a "0" under it is read wrong.

## Loading

Keep the labels, and put a `Skeleton` where the number will stand, and another where the change will. Each is as tall as the line that comes when it stands beside a space, in a `flex` row inside the `dd`: the space gives the row its height. Only this row is `flex`. In a `flex` line of words the space between two of its parts is lost, so "**Up 3** from last month" would be drawn as "Up 3from last month".

```tsx
<dd className="text-heading">
  <div className="flex">
    <Skeleton className="w-2/3" />
    &nbsp;
  </div>
</dd>
```

Put `aria-busy` on the element with the block's name.

A tile that compares keeps its second line when there is nothing to compare: "No ratings this month". Without it the tile would be shorter than it was while it loaded.

When the numbers cannot be fetched, take `aria-busy` away, show "—" and say it in the second line: "Could not be loaded". A `Button` to try again stands outside the tiles.

## What you shape

- The labels, the numbers and the words about the change, written ready: currency, separators, the unit, the date they compare with.
- Which direction is good, for each number.
- Whether a tile has a second line at all.
- A heading over the row, if the page needs one.

## What must hold

1. **checked** One to four tiles, each a `Card` with one `CardContent`. Tiles drawn from a list of unknown length cannot be counted, so keep to that number yourself.
2. **checked** No `Button`, no `Link` and no `CardFooter` in a tile. It is read, not pressed.
3. **promised** The label is the `dt` and the number a `dd` of one `dl`, so that a screen reader hears them together, once.
4. **promised** At most one more thing beside the number.
5. **promised** A change says its direction in words or with a plus or a minus, never by colour or an arrow alone.
6. **promised** The colour follows whether the news is good, not whether the number went up.
7. **promised** The number arrives written. The block does not format it: your app knows the currency and the language. With no number, show "—".
8. **promised** While loading, the labels stand and each tile has the size it will have.
9. **promised** A long label, a long word or a long number breaks, a number after a separator. Nothing widens the page: no `whitespace-nowrap` and no fixed width.

"checked" means the verifier can prove it. The verifier is not in this package yet, so until it ships you keep these rules yourself. "promised" means you must do it; a person or a test confirms it.

## Example

[number-tiles.example.tsx](number-tiles.example.tsx) is one whole example, with three states: `month`, `loading` and `long`.
