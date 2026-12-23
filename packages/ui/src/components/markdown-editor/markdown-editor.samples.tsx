import * as React from "react";
import { MarkdownEditor } from "./markdown-editor";

function Editor({ start, ...props }: { start: string } & Partial<React.ComponentProps<typeof MarkdownEditor>>) {
  const [value, setValue] = React.useState(start);
  return (
    <div style={{ maxWidth: 520 }}>
      <MarkdownEditor aria-label="Description" value={value} onChange={setValue} {...props} />
    </div>
  );
}

/** Text the rich editor can hand back unchanged opens in Rich, with its toolbar. Write and Preview are the other two tabs. */
export const rich = () => (
  <Editor
    start={`## Harbour redesign

The current map **predates the new quay**.

- Survey the quay
- Draw the map
`}
  />
);

/** Text the rich editor would change (here, bullets written with a star) opens in Write, and says why. Rich is off for this text. */
export const opensInWrite = () => (
  <Editor
    start={`Harbour redesign
================

* Survey the quay
* Draw the map
`}
  />
);

/** Empty. It opens in Rich, which shows no placeholder; the placeholder text and the four-line height show in the Write tab. */
export const empty = () => <Editor start="" placeholder="Describe the task" rows={4} />;

/** Disabled. */
export const disabled = () => <Editor start="The current map **predates the new quay**." disabled />;
