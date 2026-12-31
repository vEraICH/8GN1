import * as React from "react";
import { Card, Field } from "@8gn1/ui";
import { MarkdownEditor } from "@8gn1/plugin-markdown";

function Editor({ start, ...props }: { start: string } & Partial<React.ComponentProps<typeof MarkdownEditor>>) {
  const [value, setValue] = React.useState(start);
  return (
    <div className="max-w-xl">
      <MarkdownEditor aria-label="Description" value={value} onChange={setValue} {...props} />
    </div>
  );
}

/** Text the rich editor can hand back unchanged opens in Rich. The switch "MD" at the end of the row shows it as Markdown. */
export const rich = () => (
  <Editor
    start={`## Harbour redesign

The current map **predates the new quay**.

- Survey the quay
- Draw the map
`}
  />
);

/** Text the rich editor would change (here, bullets written with a star) opens in Markdown, and says why. "MD" cannot be turned off for this text. */
export const opensInMarkdown = () => (
  <Editor
    start={`Harbour redesign
================

* Survey the quay
* Draw the map
`}
  />
);

/** Rich looks as `Markdown` will show it: a single line break is a line, a task has its box, which a press ticks, and a high number has its room. */
export const asRead = () => (
  <Editor
    start={`The survey is done,
and the map is next.

- [x] Survey the quay
- [ ] Draw the map

100. Print
101. Send
`}
  />
);

/** A table in Rich, inside a card. On a phone the columns get narrower, and the table stays inside its box. */
export const table = () => (
  <Card className="max-w-xl">
    <div className="p-3">
      <Editor
        rows={4}
        start={`| Milestone       | Responsible | Deadline   | Hours | Status      |
| --------------- | ----------- | ---------- | ----- | ----------- |
| Survey the quay | Robin       | 14 January | 12    | Finished    |
| Draw the map    | Noor        | 20 January | 6     | In progress |
`}
      />
    </div>
  </Card>
);

/** Empty. It opens in Rich, which shows no placeholder; the placeholder shows in Markdown mode. The box is four lines high in both. */
export const empty = () => <Editor start="" placeholder="Describe the task" rows={4} />;

/** Disabled. */
export const disabled = () => <Editor start="The current map **predates the new quay**." disabled />;

function Labelled() {
  const [value, setValue] = React.useState("The current map **predates the new quay**.");
  return (
    <div className="max-w-xl">
      <Field htmlFor="sample-description" label="Description" hint="Markdown. Say what changes and why.">
        <MarkdownEditor id="sample-description" aria-label="Description" value={value} onChange={setValue} rows={4} />
      </Field>
    </div>
  );
}

/** With a visible label. The label and `aria-label` say the same words; `id` joins them, so a click on the label puts the cursor in the editor. */
export const withLabel = () => <Labelled />;

function Wrong() {
  const [value, setValue] = React.useState("");
  return (
    <div className="max-w-xl">
      <Field htmlFor="sample-summary" label="Summary" error="Say what changes before you save.">
        <MarkdownEditor id="sample-summary" aria-label="Summary" aria-invalid value={value} onChange={setValue} rows={3} />
      </Field>
    </div>
  );
}

/** With a message that says what is wrong: `aria-invalid` gives the red edge, and the `Field` gives the message. */
export const invalid = () => <Wrong />;

/** In a narrow box the lists, and then "Code" and "Link", go behind "More". The row stays one line. */
export const narrow = () => (
  <div className="max-w-56">
    <Editor start="The current map **predates the new quay**." rows={3} />
  </div>
);
