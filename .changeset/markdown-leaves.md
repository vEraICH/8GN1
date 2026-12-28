---
"@8gn1/ui": minor
---

**`Markdown` and `MarkdownEditor` leave `@8gn1/ui`** for a plug-in, `@8gn1/plugin-markdown`. With them go the three packages they stand on: `react-markdown`, `remark-gfm` and `@milkdown/kit`. How they look now is in the plug-in's own notes.

| Was | Now |
|---|---|
| `import { Markdown, MarkdownEditor } from "@8gn1/ui"` | `from "@8gn1/plugin-markdown"` |
| `@8gn1/ui/components/markdown` and `@8gn1/ui/components/markdown-editor` | `@8gn1/plugin-markdown`, for both |
| `@8gn1/ui/rich-markdown` | `@8gn1/plugin-markdown/rich` |
| `@8gn1/ui/docs/markdown.md` and `@8gn1/ui/docs/markdown-editor.md` | `@8gn1/plugin-markdown/docs/markdown.md` and `…/docs/markdown-editor.md` |
| `richPreset`, from `@8gn1/ui/rich-markdown` | Gone. It was a part of the editor's inside, and nothing takes its place |
| Nothing to install beside `@8gn1/ui` | Install `@8gn1/plugin-markdown`, `react-markdown` and `remark-gfm`; and `@milkdown/kit` for Rich |
| The editor's styles came with the theme | Load `@8gn1/plugin-markdown/styles.css` after the theme |

Every other name moves with them, such as `safeMarkdownUrl`, `MARKDOWN_MAX_BYTES`, `RICH_HINT` and `SLASH_COMMANDS`.

The checker, `@8gn1/ui/lint`, now knows the components of 8GN1's plug-ins too, so these two are still held to layout classes only.
