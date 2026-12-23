import { Markdown } from "./markdown";

const width = { maxWidth: 520 } as const;

/** Headings, paragraphs, bold, italic, struck-out text, a link and two kinds of list. */
export const text = () => (
  <div style={width}>
    <Markdown>{`# Harbour redesign

The current map **predates the new quay**. We will _redraw it from the survey_ and keep the existing symbols. ~~The old legend stays.~~

## What changes

- The map
- The signs on the quay
- The printed guide

### Order of work

1. Survey
2. Draw
3. Print

Read the [survey notes](https://example.com/survey) first.`}</Markdown>
  </div>
);

/** A task list and a table. */
export const tasksAndTable = () => (
  <div style={width}>
    <Markdown>{`- [x] Survey the quay
- [x] Agree the symbols
- [ ] Draw the map

| Task | Owner | Hours |
| --- | --- | ---: |
| Survey | Robin | 6 |
| Draw | Noor | 12 |`}</Markdown>
  </div>
);

/** Code in a line, a code block, a quote and a divider. */
export const codeAndQuote = () => (
  <div style={width}>
    <Markdown>{`Set \`scale\` before you export.

\`\`\`json
{ "scale": 2500, "units": "metres" }
\`\`\`

> The harbour master asked for the depth marks to stay.

---

That is all for this week.`}</Markdown>
  </div>
);

/** What is refused. HTML is shown as text, never run. A picture is not loaded. A link that is not http, https or mailto keeps its words and loses its link. */
export const refused = () => (
  <div style={width}>
    <Markdown>{`<script>alert("no")</script> and <b>bold</b> are shown as written.

A picture is left out: ![the quay](https://example.com/quay.png)

[A script link](javascript:alert(1)) and [a relative link](/settings) become plain words.

[A safe link](https://example.com) stays a link.`}</Markdown>
  </div>
);

/** `decorateText` changes plain text as it is drawn. Here it marks names that start with @. Code is never touched. */
export const decorated = () => (
  <div style={width}>
    <Markdown
      decorateText={(t) =>
        t.split(/(@\w+)/g).map((part, i) =>
          part.startsWith("@") ? (
            <span key={i} className="rounded-[4px] bg-review-bg px-1 font-medium text-review">
              {part}
            </span>
          ) : (
            part
          ),
        )
      }
    >{`Thanks @robin. Could @noor check the depth marks? The code \`@scale\` is left alone.`}</Markdown>
  </div>
);

/** Over 100 kB the text is not formatted: it is shown plain, with a note. */
export const tooLong = () => (
  <div style={{ ...width, maxHeight: 160, overflow: "hidden" }}>
    <Markdown>{"**Depth mark** at the north quay, checked and logged.\n".repeat(2200)}</Markdown>
  </div>
);
