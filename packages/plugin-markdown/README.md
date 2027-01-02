# @8gn1/plugin-markdown

Shows and writes Markdown in [8GN1](https://github.com/vEraICH/8GN1). A plug-in is a package of its own, installed beside `@8gn1/ui`, for work that stands on someone else's engine.

| Component | Purpose | Instructions |
|---|---|---|
| `Markdown` | Shows text written in Markdown as formatted content, safely, whoever wrote it. | `dist/markdown/markdown.md` |
| `MarkdownEditor` | A box for writing formatted text that is stored as Markdown, with a rich mode, a Markdown mode and a preview. | `dist/markdown-editor/markdown-editor.md` |

**For agents:** read a component's instruction file before you use it. The paths are inside this package.

## Install

```sh
npm install @8gn1/plugin-markdown react-markdown@~10.1.0 remark-gfm@~4.0.1
```

It needs `@8gn1/ui` 0.2.0. On an older one, run `npm install @8gn1/ui@latest` first, or npm refuses this package. In your CSS, load its stylesheet after the theme:

```css
@import "@8gn1/ui/styles/theme.css";
@import "@8gn1/plugin-markdown/styles.css";
```

For the editor's rich mode, install its engine too. Without it the editor is the Markdown mode, with its preview:

```sh
npm install @milkdown/kit@~7.23.0
```

## Use

```tsx
import { Markdown, MarkdownEditor } from "@8gn1/plugin-markdown";

<MarkdownEditor aria-label="Description" value={text} onChange={setText} />
<Markdown>{text}</Markdown>
```

## Coming from `@8gn1/ui` 0.1

| Was | Now |
|---|---|
| `import { Markdown, MarkdownEditor } from "@8gn1/ui"` | `from "@8gn1/plugin-markdown"` |
| `@8gn1/ui/components/markdown` and `@8gn1/ui/components/markdown-editor` | `@8gn1/plugin-markdown`, for both |
| `@8gn1/ui/rich-markdown` | `@8gn1/plugin-markdown/rich` |
| `@8gn1/ui/docs/markdown.md` and `@8gn1/ui/docs/markdown-editor.md` | `@8gn1/plugin-markdown/docs/markdown.md` and `…/docs/markdown-editor.md` |
| `richPreset`, from `@8gn1/ui/rich-markdown` | Gone. It was a part of the editor's inside, and nothing takes its place |
| Nothing to install beside `@8gn1/ui` | Install `@8gn1/plugin-markdown`, `react-markdown` and `remark-gfm`; and `@milkdown/kit` for Rich |
| The editor's styles came with the theme | Load `@8gn1/plugin-markdown/styles.css` after the theme |

## Inside

| Path | What it is |
|---|---|
| `src/<name>/` in the repository | A component: its code, `<name>.md`, `<name>.samples.tsx`, its tests |
| `manifest.json`, `planted.tsx` | What the verifier is told, and the faults that prove it |
| `Design.md` in the repository | How the two work, and why |
