---
"@8gn1/ui": minor
"@8gn1/plugin-markdown": minor
---

What a person needs stays in what they can see while a phone's keyboard is up. No name is removed, and a client changes no code.

**What looks or works differently**

- **`Popover`:** while a field in it is being written in and the keyboard is up, the panel stands in what is seen, also away from its trigger. A press where it stood a moment before does not close it.
- **`Dialog` on a phone:** the field in use is brought into sight when the keyboard comes. When the keyboard grows later, only if it was in sight. Before, the dialog jumped back to the field although the person was reading elsewhere.
- **`MarkdownEditor`, the list of `/`:** it stays in what is seen and scrolls where there is little room. **In the Markdown mode it now stands under the line of the `/`**, or above it. Before, it stood under the whole text box, and a dialog or a part that scrolls could cut it off.
- **`MarkdownEditor` in a `Dialog`:** Escape with the list of `/` open closes only the list. Before, the dialog closed too.
- **`MarkdownEditor`, "Code block" in Rich** keeps the line breaks of a paragraph. Before, the words on two lines became one word.
- **`MarkdownEditor`, Enter in the list of `/`** takes away all that was typed after the `/`, also after the cursor has moved back in it.

**New**

- `@8gn1/ui/plugin`, a door for plug-ins: `keepPlaced`, `area`, their types and `useClientLayoutEffect`. **It is promised to plug-ins, not to apps,** and may change in a minor version. In an app, use `Popover`.
- The checker has a new rule, `8gn1/plugin-door`: it reports an import from `@8gn1/ui/plugin`. **A plug-in of your own that is linted with `@8gn1/ui/lint` switches it off** for its own files.
- `@8gn1/plugin-markdown` needs `@8gn1/ui` 0.2.0 or newer.

**What your own tests may notice**

- The list of `/` has the `popover` attribute in the Markdown mode too.
