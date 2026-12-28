---
"@8gn1/ui": minor
---

**`Markdown` and `MarkdownEditor` leave `@8gn1/ui`** for a plug-in, `@8gn1/plugin-markdown`. With them go the three packages they stand on: `react-markdown`, `remark-gfm` and `@milkdown/kit`. Nothing changes in how they look.

| Was | Now |
|---|---|
| `import { Markdown, MarkdownEditor } from "@8gn1/ui"` | `from "@8gn1/plugin-markdown"` |
| `@8gn1/ui/rich-markdown` | `@8gn1/plugin-markdown/rich` |
| Nothing to install beside `@8gn1/ui` | Install `@8gn1/plugin-markdown`, `react-markdown` and `remark-gfm`; and `@milkdown/kit` for Rich |
| The editor's styles came with the theme | Load `@8gn1/plugin-markdown/styles.css` after the theme |

Every other name they exported moves with them, such as `safeMarkdownUrl`, `MARKDOWN_MAX_BYTES`, `RICH_HINT` and `SLASH_COMMANDS`.

The checker, `@8gn1/ui/lint`, now knows the components of 8GN1's plug-ins too, so these two are still held to layout classes only.
