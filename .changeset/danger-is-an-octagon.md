---
"@8gn1/ui": patch
---

A danger has a shape of its own: an octagon with "!". It was a circle, as success and neutral are, and only the colour and the small sign inside told them apart.

**What looks different**

| Where | Before | Now |
|---|---|---|
| `Banner` with `tone="danger"` | "!" in a circle | "!" in an octagon |
| `Toast` with `variant="danger"`, and a failure of `useToast`, **only with forced colours** (Windows' contrast themes) | "!" in a circle | "!" in an octagon |

The size, the colour and the place are the same, in light and dark, in both densities and on a phone. The other tones are drawn as before. Without forced colours a `Toast` looks as before. An `icon` of your own on a `Banner` still takes the place of ours.

**What your own tests may notice:** a picture of a danger banner differs, and its `svg` holds a `path` where it held a `circle`. A screen reader hears what it heard before.
