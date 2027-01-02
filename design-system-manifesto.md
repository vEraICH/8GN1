# 8GN1 manifesto

*An agent-first design system.*

Approved 23 December 2026. "How it feels" was approved on 26 December 2026 and added with 0.2.0. This is the north star. When a design choice is unclear, this page decides.

## Our bet

Interfaces are now built by agents, with people giving the intention and the approval. Most design systems still write for a developer reading docs. 8GN1 writes for the agent first.

## What we promise

1. **No surprises.** Every building block behaves exactly as its sample shows, on desktop and phone. Each sample is tested, so the promise can't drift.
2. **Instructions are part of the component.** Each block says what it is for, when to use it and when not to, in a form an agent reads directly.
3. **Human effort goes into intent and approval,** never into assembly or fixing.
4. **Agents compose, people choose.** An agent matches blocks to a stated intention and proposes options. Blocks are described by purpose, not by looks.
5. **Variety without drift.** Blocks are built only from 8GN1 parts. When nothing fits, the agent says so and proposes a new block.
6. **Strict by default, flexible only through marked doors.** Themes are open. Components have closed options. Composition is open. An override is always deliberate, visible and counted.
7. **Screens are for people.** Accessibility is a rule, not a feature.

## How it feels

1. **Calm to look at, deep in use.** A screen shows little at rest. The power is there when you reach for it, and whatever is out of sight keeps a handle you can see.
2. **At home on a phone and at a desk.** Every component is designed for both, not shrunk from one to the other.
3. **Two densities, one system.** Comfortable by default, compact when the work needs it. A person switches; the design stays the same.

## Strict by default, flexible only through marked doors

| Layer | Who changes it | How free |
|---|---|---|
| Tokens and theme (colour, type, density, brand) | A person | Fully open. A change here stays consistent everywhere |
| Components | Nobody, in place | Closed options only. No free restyling |
| Composition (layout, blocks, screens) | An agent proposes, a person approves | Open. This is where variety belongs |
| Something the system lacks | An agent or a person proposes | A new variant or block is added properly, not patched on one screen |

A person can still override a component, but only through one explicit, named escape hatch that a checker can see. An agent may use it only when the person's instruction allows it. Every use is counted, and each one is a signal that 8GN1 is missing something. Copying the code out is the same door at full size: you own it, and you have left the promise.

## How we know it's working

A fresh agent, given only 8GN1's instructions and an intention, produces a screen that passes the checks first time. We run that trial on every release.

## What we are not

- Not a showcase.
- Not a kit for restyling freely.
- Not a promise that copied-out code stays in step.
- Not a desktop kit with a phone mode added later.
