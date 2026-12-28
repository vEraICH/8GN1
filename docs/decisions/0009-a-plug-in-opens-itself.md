# Decision 9: a plug-in opens itself to the verifier

Decided by the owner on 27 December 2026. It changes one line of [decision 7](0007-native-and-plug-in.md), which called a plug-in's inside a closed box.

## The problem

A plug-in stands on a third party's engine. Decision 7 let the verifier check a plug-in's outside and report nothing about its inside. A design harness cannot leave it there: the more a screen is made of plug-ins, the less of it would be checked.

## The decision

**A plug-in's author registers where the verifier may look inside it.** The registration is a file shipped with the plug-in, its manifest. The verifier stays ignorant of every third party: it reads facts and never a library's name.

This makes three of one kind:

| What | Who writes the facts | Where they live |
|---|---|---|
| A native component | 8GN1 | the verifier's table |
| A block | the block's author | the composition file beside the recipe |
| A plug-in | the plug-in's author | the manifest in the plug-in's package |

## What a manifest holds

1. **The outside:** the plug-in's components and options, as a native component has them in the table.
2. **Landmarks inside:** named places on the drawn page, each with a role from a short list the verifier understands. For a chart: a mark (a bar, a line, a slice), an axis label, a value label, a legend entry, a title.
3. **What it promises about them,** each marked *checked* or *promised*, as in a block's recipe.
4. **The versions it was proven with,** and the version of the manifest's own format.

Rules are written against roles, never against a library: words on a mark are readable on its fill; two or more series have a legend; one axis.

## How a landmark is named

1. **By us, through the third party's public doors, wherever one exists.** The plug-in's own code puts an 8GN1 name on the element, such as `data-8gn1-chart-mark`. The third party's code is not changed or copied.
2. **Where no such door exists, by the third party's own address,** and the manifest marks that landmark as **fragile**.
3. A report shows a fragile landmark as fragile. A test in the plug-in fails when a landmark it registered is no longer found on the page.

The reason for this order is how each fails. A public door that closes is a breaking change: the build or a test fails loudly. A private name that changes makes the check go blind and still say "clean".

## Versions: allowed, and proven

| | Lives in | Says | Who acts on it |
|---|---|---|---|
| Allowed | the plug-in's `package.json`, as peer dependencies | which versions of `@8gn1/ui` and of the third party it may be installed with | npm, at install |
| Proven | the manifest | which versions its landmarks and planted faults were tested on | the verifier, at every run |

There is no registry of our own: npm is the registry. When the installed versions are allowed but not proven, the verifier still checks, and says so in the report.

When the third party releases, the plug-in's planted faults are run on the new version, and "proven" is widened if they pass.

## Three levels of evidence

- **Seen:** the verifier measured it on the page.
- **Declared:** the plug-in says so and the verifier cannot look, as with an engine that draws on a canvas.
- **Not promised.**

A report says which. A declared thing must never read as seen. A plug-in that describes what it drew, for the verifier, can give the same description to a screen reader: one source for both.

## A manifest must be proven

A manifest is a claim. A plug-in ships planted faults, and its own tests show that the verifier, reading only the manifest, reports each of them and stays silent on the right examples. A plug-in without that proof is reported as unproven in every run. A report also says how much of a plug-in it could see, so that silence never looks like a pass.

## Who may write one

Only 8GN1, for its own plug-ins, for now. The format is ours to change while the Markdown and the chart plug-ins teach us what it needs.

Opening it to other authors is a discussion for 0.3.0. It will need a way to know who the author is; the owner named that as a condition.

## How a plug-in is packaged

Decided by the owner on 28 December 2026, with the design of [the Markdown plug-in](../design/0.2.0-plugin-markdown.md).

- **Its engines stand beside it,** as peer dependencies. The client installs them and sees what it stands on.
- **A heavy engine may be optional,** when the plug-in is still useful without it. It then offers less, and shows nothing as broken.
- **It carries a version of its own, from 0.1.0,** and says which `@8gn1/ui` it works with as a peer range. It is not tied to the number of `@8gn1/ui`.
- **No private door.** A plug-in of ours imports only what `@8gn1/ui` offers to everyone.

## When

- **0.2.0:** the format; each plug-in ships its manifest; the verifier reads a plug-in's outside from it; the version check; landmarks are named in the chart from the first day.
- **0.3.0:** landmarks are measured on the drawn page, when the verifier ships to clients.

## What changes in decision 7

"It treats the inside as a closed box and reports nothing about it" becomes: it looks inside where the plug-in's manifest lets it, and says how much it could see. The list "what this plug-in cannot promise" stays, and gets shorter.
