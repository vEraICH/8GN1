---
"@8gn1/ui": minor
"@8gn1/plugin-markdown": minor
---

A screen reader now says a `Field`'s error or hint with a `MarkdownEditor` in it, in Markdown mode and in Rich: give the `Field` an `htmlFor` and the editor the same `id`. `MarkdownEditor` takes `aria-describedby`, which stays and comes first, and `aria-invalid`, which gives it the red edge and the focus ring of an invalid `Textarea`; where the system forces its colours, that edge is 2 pixels. In Rich, an `aria-label` that changes, as with another language, now reaches the text being written.

**What you may meet.** A test that compares the editor's description or attributes will see the new `aria-describedby`. If you tied a message to the editor by hand, around it, a screen reader may now say both. The plug-in needs the `@8gn1/ui` of the same release: `useDescribedBy` is new in the door for plug-ins, `@8gn1/ui/plugin`, which is for plug-ins only.
