import { Markdown } from "@8gn1/plugin-markdown";

/** Headings, paragraphs, bold, italic, struck-out text, a link and two kinds of list. */
export const text = () => (
  <div className="max-w-xl">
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
  <div className="max-w-xl">
    <Markdown>{`- [x] Survey the quay
- [x] Agree the symbols
- [ ] Draw the map

| Task | Owner | Hours |
| --- | --- | ---: |
| Survey | Robin | 6 |
| Draw | Noor | 12 |`}</Markdown>
  </div>
);

/** Tasks as people write them: bold words, code and a link in one, tasks under a task, an item that is not a task, and a task with two paragraphs. */
export const tasks = () => (
  <div className="max-w-xl">
    <Markdown>{`- [x] Survey the **north quay** first, with \`scale\` set and the [old notes](https://example.com/survey) at hand, before the boats go out
- [ ] Draw the map
  - [x] The depth marks
  - [ ] The signs
- An item that is not a task

### Before the print

- [x] Send the guide.

  The printer needs two days.

- [ ] Fetch the paper.`}</Markdown>
  </div>
);

/** Code in a line, a code block, a quote and a divider. */
export const codeAndQuote = () => (
  <div className="max-w-xl">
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
  <div className="max-w-xl">
    <Markdown>{`<script>alert("no")</script> and <b>bold</b> are shown as written.

A picture is left out: ![the quay](https://example.com/quay.png)

[A script link](javascript:alert(1)) and [a relative link](/settings) become plain words.

[A safe link](https://example.com) stays a link.`}</Markdown>
  </div>
);

/** `decorateText` changes plain text as it is drawn. Here it marks names that start with @. Code is never touched. */
export const decorated = () => (
  <div className="max-w-xl">
    <Markdown
      decorateText={(t) =>
        t.split(/(@\w+)/g).map((part, i) =>
          part.startsWith("@") ? (
            <span key={i} className="rounded-sm bg-review-bg px-1 font-medium text-review">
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
  <div className="max-w-xl max-h-40 overflow-hidden">
    <Markdown>{"**Depth mark** at the north quay, checked and logged.\n".repeat(2200)}</Markdown>
  </div>
);
