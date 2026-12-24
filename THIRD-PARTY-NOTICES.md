# Third-party notices

8GN1 includes material from the projects below. Each is used under its own licence, reproduced here as that licence asks.

There are three kinds:

1. **Copied into the package.** Lucide icons. Their licence texts are below.
2. **Installed beside the package.** Not copied; each comes as its own package with its own licence file. They are listed below, so nothing is a surprise.
3. **Served by the catalogue site.** Two fonts. Listed below.

## Installed beside the package

`@8gn1/ui` depends on these. A client's package manager installs them; none is copied into this repository or into our package. Versions are those this release was built and tested with.

| Package | Version | Licence | Used for |
|---|---|---|---|
| `@radix-ui/react-avatar`, `-dialog`, `-dropdown-menu`, `-hover-card`, `-popover`, `-progress`, `-slot`, `-tabs`, `-toast`, `-tooltip` | 1.1 to 2.1 | MIT | The behaviour under the windows, menus, tabs and toasts |
| `@milkdown/kit` | 7.23.0 | MIT | The rich mode of the Markdown editor |
| `react-markdown` | 10.1.0 | MIT | Showing Markdown |
| `remark-gfm` | 4.0.1 | MIT | Tables and task lists in Markdown |
| `class-variance-authority` | 0.7.1 | Apache-2.0 | Variants of a component |
| `clsx` | 2.1.1 | MIT | Joining class names |
| `tailwind-merge` | 3.6.0 | MIT | Joining class names without clashes |
| `@shadcn/lint` | 0.2.5 | MIT | The checker's class-name rules. Our thanks to its authors: the checker is built on their work |

A client also brings its own React, Tailwind CSS and, for the checker, ESLint and a TypeScript parser.

## Served by the catalogue site

The site at `veraich.github.io/8GN1` serves two fonts, taken from the Fontsource packages. They are not in `@8gn1/ui`: a client loads the fonts it wants.

| Font | Licence | Source |
|---|---|---|
| Inter | SIL Open Font License 1.1 | https://github.com/rsms/inter |
| Space Grotesk | SIL Open Font License 1.1 | https://github.com/floriankarsten/space-grotesk |

The licence text: https://openfontlicense.org/open-font-license-official-text/

## Lucide

Several icons in `@8gn1/ui` are Lucide drawings, copied inline as SVG paths. They are in:

- `packages/ui/src/components/git-icon/git-icon.tsx`
- `packages/ui/src/components/inline-date/inline-date.tsx`
- `packages/ui/src/components/mode-mark/mode-mark.tsx`
- `packages/ui/src/components/screen-settings/screen-settings.tsx`
- `packages/ui/src/components/type-icon/type-icon.tsx`

Source: https://lucide.dev

```
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

Some Lucide icons are derived from the Feather project, and Lucide's licence lists them. Of the icons used here, the calendar icon is on that list. Those icons are under this licence:

```
The MIT License (MIT)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
