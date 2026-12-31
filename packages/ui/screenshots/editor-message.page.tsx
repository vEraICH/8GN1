import * as React from "react";
import { createRoot } from "react-dom/client";
import { MarkdownEditor } from "../../plugin-markdown/src";
import { Field, Textarea } from "../src/components/input/input";

// The page of editor-message.spec.ts: an editor in a Field with its label, one outside a Field, and an invalid Textarea
// to hold the look of an invalid editor to. A test says what the app says, without taking the focus.
export interface Says {
  hint?: string;
  error?: string;
  /** The app's own `aria-describedby`: the text under this id stands on the page. */
  own?: string;
  invalid?: boolean | "true";
  disabled?: boolean;
  /** The label of the Field and the name of the editor, as in another language. */
  name?: string;
  /** The text, from outside. */
  value?: string;
}

function Drawn({ first }: { first: Says }) {
  const [says, setSays] = React.useState(first);
  const [value, setValue] = React.useState(first.value ?? "");
  React.useLayoutEffect(() => {
    (window as unknown as { say: (next: Says) => void }).say = (next) => {
      setSays((was) => ({ ...was, ...next }));
      if (next.value !== undefined) setValue(next.value);
    };
  });
  const name = says.name ?? "Words";
  const [other, setOther] = React.useState("");
  return (
    <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 16, maxWidth: 560 }}>
      <Field htmlFor="words" label={name} hint={says.hint} error={says.error}>
        <MarkdownEditor id="words" aria-label={name} aria-describedby={says.own} aria-invalid={says.invalid} disabled={says.disabled} value={value} onChange={setValue} rows={3} />
      </Field>
      <p id="own">Kept for a year.</p>
      <MarkdownEditor id="alone" aria-label="Alone" value={other} onChange={setOther} rows={3} />
      <Textarea aria-label="Wrong" aria-invalid="true" />
      <button type="button">Away</button>
    </div>
  );
}

export function draw(first: Says) {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <Drawn first={first} />
    </React.StrictMode>,
  );
}
