# Blocks

A block is a recipe for a piece of a screen. You build it in your app from the components of this package, with your own words and data. There is nothing to import, and no tool copies code into your project.

## How to use one

1. Find the block below by its purpose.
2. Read its recipe and its example.
3. Write it in your app from the components it names.
4. Put the block's name on its outer element: `data-8gn1-block="<name>"`. Where the outer component draws no element, such as a menu, the recipe says where the name goes instead.
5. Check your work, as the component index says.

Each recipe has a **Composition**: a tree of the parts, what each is for and how many. It also has two lists. **What you shape** is yours to decide. **What must hold** is the rules, and each rule says whether it is *checked* or *promised*. A checked rule is one the verifier can prove. The verifier is a second checker that is still being built, and it is not in this package yet. Until it ships, nothing checks these rules for you: keep a checked rule as carefully as a promised one.

## The blocks

| Block | Purpose | Recipe |
| --- | --- | --- |
| A screen's settings | Holds how one screen is shown behind one gear at the end of its header: what is on or off, one of several, and what opens something larger. | [screen-settings.md](screen-settings/screen-settings.md) |
| Choose and confirm | Lets a person choose one of a few options and then confirm it with a second, separate press, so a single tap never commits a decision. | [choose-and-confirm.md](choose-and-confirm/choose-and-confirm.md) |
| Number tiles | Shows a few numbers that matter, side by side: each with its label and, if you like, how it has changed. | [number-tiles.md](number-tiles/number-tiles.md) |
