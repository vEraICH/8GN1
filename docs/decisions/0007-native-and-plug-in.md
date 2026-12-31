# Decision 7: native components, plug-in components and blocks

27 December 2026. Decided by the owner.

## Decision

8GN1 has two kinds of component, and a third thing built from both.

1. **A native component** is 8GN1's own. It depends on React and on nothing else. Every native component lives in `@8gn1/ui`.
2. **A plug-in component** stands on a third party's engine and dresses it in 8GN1. Each plug-in lives in a package of its own, named `@8gn1/plugin-…`. The first is `@8gn1/plugin-markdown`.
3. **A block** is a ready-made piece of a screen, such as a sign-in form or a list with its filters, built from components of either kind.

The goal for `@8gn1/ui`: it depends on React and nothing else.

## What makes a component a plug-in

Only what it stands on. A component is a plug-in when it wraps a third party, and for no other reason. Anyone can check it by reading the package's list of dependencies.

So Chart is native today: it is drawn by our own code, with no chart library under it. If a component is one day rebuilt on a third party, as is planned for the table, it becomes a plug-in on that day and moves to a package of its own.

## What a plug-in must obey

**Its outside obeys every rule,** the same as a native component:

- It takes its colours, corners, text steps and borders from the theme.
- It follows density, and it is comfortable on a phone.
- It writes its name on its element.
- It has an instruction file, samples, an options table and pictures.
- It names its third party and the exact version it stands on.

**What a plug-in may stand on: the door for plug-ins, `@8gn1/ui/plugin`** (the owner, 31 December 2026, #668). A plug-in imports what every app can, and besides that only this entry. It holds what a plug-in needs to behave like a native part and cannot build from the components: first the placing of a panel (`keepPlaced`, `area` and their types). It is promised to plug-ins, not to apps: the checker refuses it in an app's code. It may change in a minor version; a plug-in's manifest says which versions of 8GN1 it is proven for ([decision 9](0009-a-plug-in-opens-itself.md)), and the verifier warns when they do not fit. A plug-in keeps no copy of our code.

**Its inside obeys what the engine allows.** Each plug-in keeps a short list, "what this plug-in cannot promise".

**The verifier** checks a plug-in's outside and how a screen uses it. It treats the inside as a closed box and reports nothing about it. *Changed by [decision 9](0009-a-plug-in-opens-itself.md): a plug-in registers where the verifier may look inside it.*

## How a block reaches a client

As a recipe, not as copied code and not as a component. We publish each block as a living example: its picture, its written intention, its code to read and its rules. The client's agent builds it in the client's app from our components, and the verifier confirms that it was built right.

This is the part of 8GN1 that bends. The owner's picture for it: a phone made of modules. A person or an agent chooses the combination they want, and the harness still works for every combination. If we do this well, a screen that breaks 8GN1's promise is a rare case.

One line divides a block from a component: what every app needs in the same form becomes a component, as the shell did. What every app shapes for itself is a block.

The copy path stays removed, as decided on 26 December 2026. A block does not bring it back.

## Why

- **Independence.** 8GN1 does not take its look from any other library and does not plan to. What it still takes from others is behaviour. A design harness should own what it vouches for.
- **Honesty.** Some things are not worth writing ourselves: a rich text editor is a product by itself. A plug-in says openly what it stands on, where a hidden dependency would not.
- **A promise anyone can check.** With plug-ins in packages of their own, the core's list of dependencies is the proof.

## Where we are

`@8gn1/ui` has 17 dependencies today.

| Group | Count | What happens |
|---|---|---|
| The Markdown engines | 3 | Leave with `@8gn1/plugin-markdown`, during 0.2.0 |
| Simple parts from Radix: avatar, progress, tabs, slot | 4 | Replaced by our own code in 0.2.0 |
| Class helpers | 3 | Looked at in 0.2.0. Two are small. The one that merges class names is not, and is decided after a closer look |
| The lint tool under the checker | 1 | Leaves when the verifier ships and replaces it, in 0.3.0 |
| Overlays from Radix: dialog, menu, popover, hover card, tooltip, toast | 6 | **Research first, then decide** |

The six overlays are the hard part. They hold the behaviour that is easy to get wrong: keeping focus inside a dialog, moving through a menu with the keyboard, keeping a popover on the screen, what a screen reader says. They keep Radix for now. No client sees it, because it is behind our own components.

The research: build one overlay on the browser's own parts and measure it on older phones and with a screen reader. The owner's phone, on iOS 18.2, is one of the phones it must work on.

## Decided after the research

27 December 2026, the same day. The research came back (`docs/reports/2026-12-overlays-research.md`): all six overlays can stand on the browser's own parts from iOS 17 on.

- **All six move in 0.2.0,** onto the browser's popover feature and dialog element, with our own placing. Dialog last. If the last one or two prove hard, they may slip to the next release.
- **iOS 17 is the oldest phone 8GN1 supports.** An older browser still gets a working page: the overlay opens in a plain way and nothing else breaks.
- **Outside Chromium the closing movement is lost for now.**
- **Combobox is built once,** on the popover after it has moved.
- **The browser's own way back** (added on 31 December 2026, #645). Where the browser offers a way to close a panel that is not a key of ours, as an Android phone's way back through `CloseWatcher`, a panel that stays open by itself may hear it. That is a part of the browser, and no dependency. Escape keeps our own listener beside it.
- **Before the release, each new overlay, Tabs and Combobox are heard once with a screen reader.** 8GN1 now writes that behaviour itself, so it must also listen to it.

Two more dependencies are gone already: the part behind `asChild`, and the one under `Tabs`.

## What we say in public

**Nothing, until it is true.** No claim of zero dependencies and no count of how far we are, in the README, on the site or in the manifesto. It is announced once, when `@8gn1/ui` depends on React alone. This document records the goal for the people and agents who work on 8GN1.

The manifesto gains the two kinds of component and the block at the 0.2.0 release, with wording the owner approves first.

## What this changes

- The first client imports the Markdown components from `@8gn1/ui` today. From 0.2.0 it imports them from `@8gn1/plugin-markdown`. It stays on 0.1.x until its public debut, so it meets this together with the other changes of 0.2.0. It goes in the upgrade note.
- The idea of splitting the core from what is about tracking work, kept for later, is a different split and is not decided here.

## Found on a real phone, 27 December 2026

The owner tried the popover trial on her iPhone, iOS 18.2. A tap opened nothing and the page froze. The research had tested a Mac build of the same browser engine, which does not have the fault.

- **The cause:** a fault in Safari, WebKit bug 285811, fixed in iOS 18.4. A panel opened through the browser's own `popovertarget` link freezes the page when a field inside it takes the focus.
- **The rule:** while iOS before 18.4 is supported, no overlay uses `popovertarget` or `showPopover({ source })`. We open with our own click and `showPopover()`.
- **The check:** every overlay must pass on real mobile Safari, iOS 18.2 and iOS 17, in Apple's simulator, before it is merged. A browser built for the desk is not proof for a phone.

The owner decided to keep the route, the browser's own popover, with this rule and this check.
