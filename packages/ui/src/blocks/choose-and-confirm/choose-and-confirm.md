# Choose and confirm

A block. Build it in your app from the components below; there is nothing to import. How blocks work: [the blocks index](../index.md).

## Purpose

Lets a person choose one of a few options and then confirm it with a second, separate press, so a single tap never commits a decision.

## Use when

- A person makes a decision that is recorded or sent, and a slip would matter: approve a plan, answer a question, choose between proposals.
- Someone, a person or an agent, has recommended an option, and you want to show that without choosing for the person.

## Do not use when

- The choice applies at once and is easy to undo. Use `SegmentedControl`, `Select` or a `RadioGroup` by itself.
- The person confirms one destructive action with no alternatives. Use `ConfirmDialog`.
- There are more than about six options. Use `Select` and a `Button`.

## Built from

`RadioGroup` and `Radio`, `Button`, and where it helps `Card` and `Badge`. Read each one's own instruction file; its rules still hold inside the block.

## Composition

<!-- composition:start -->

```
choose-and-confirm   on a Card, or on an element of your own
├── RadioGroup       the question, one
│   └── Radio        a choice, 2 to 6
│       └── Badge    a recommendation, optional
└── Button           the one that confirms, one, variant "primary"
```

<!-- composition:end -->

Put the block's name on its outer element. It says what you meant to build, to a person reading the page's code and to the verifier when it ships:

```tsx
<Card data-8gn1-block="choose-and-confirm">
```

## What you shape

- The question and the choices, in your own words. A choice may have a `hint`.
- Whether it sits on a `Card` or on an element of your own.
- Whether a choice carries a recommendation, and its words.
- What the confirming `Button` says, and what happens after it is pressed.
- A second, quiet button, such as "Not now", if the person may leave without deciding.

A card with a width of its own, such as `w-80`, also gets `max-w-full`, so that it is never wider than the window. A recommendation beside its words gets `flex-wrap` around the two, so that it goes under them where the room is narrow.

## What must hold

1. **checked** It holds exactly one `RadioGroup`, with two to six `Radio` choices. Choices drawn from a list of unknown length cannot be counted, so keep to that number yourself.
2. **checked** It holds exactly one primary `Button`, and it comes after the `RadioGroup`. Other buttons are quieter kinds.
3. **checked** No `Button` is inside the `RadioGroup`. A choice is a `Radio`, and a tap on a choice cannot be an action.
4. **promised** A recommendation is a `Badge` in the choice's label. It is not shown by choosing for the person.
5. **promised** Nothing is sent or saved when a choice is tapped. Only the confirming `Button` does that.
6. **promised** No choice is chosen at the start, unless the person chose it before. A recommendation never sets `defaultValue`.
7. **promised** The confirming `Button` cannot be pressed while nothing is chosen, and its words say what will happen: "Confirm: Ship it this week".
8. **promised** While the decision is being sent, the `Button` is `loading` and the choices cannot be changed.

"checked" means the verifier can prove it. The verifier is not in this package yet, so until it ships you keep these rules yourself. "promised" means you must do it; a person or a test confirms it.

## Example

[choose-and-confirm.example.tsx](choose-and-confirm.example.tsx) is one whole example, with two states: `nothingChosen` and `chosen`.
