## 0.1.1
0.1.0

### You must change

Nothing. Every name, every import path and every component's look is as it was in 0.1.0.

### Look at

- **Your pictures.** None of them should change.
- **A `MarkdownEditor` with an `id`.** The `id` is now also on the editing box in Rich. Nothing else on the page may use the same one, and a test that looks for a text area by that `id` needs a look.
- **A script that reads the file path in the checker's messages.** The path may now be a different, correct one.

### You may change

- **The theme import can be one line.** `@import "@8gn1/ui/styles/theme.css";` is enough. A separate line for Tailwind before it does no harm.
- **A test that reads the rich editor's built file by its path** can import from `@8gn1/ui/rich-markdown` instead.
- **The note your agent reads** can name the rule book too: `node_modules/@8gn1/ui/dist/components/rules.md`.
