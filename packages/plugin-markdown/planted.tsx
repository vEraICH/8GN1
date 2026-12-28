// The planted faults of the Markdown plug-in. The verifier knows the plug-in only by its manifest: it must report
// each line marked FAULT and stay silent on the rest. See docs/conventions/plugin-manifest.md.
// Not a sample: it is never drawn or shipped as an example to copy.
import { Field } from "@8gn1/ui";
import { Markdown, MarkdownEditor } from "@8gn1/plugin-markdown";

declare const text: string;
declare const setText: (next: string) => void;

// @ts-expect-error -- the type asks for a name; plain JavaScript does not
export const nameless = () => <MarkdownEditor value={text} onChange={setText} />; // FAULT visible-label

export const headingBeside = () => (
  <div>
    <h2>Notes</h2>
    <MarkdownEditor aria-label="Notes" value={text} onChange={setText} /> {/* FAULT visible-label */}
  </div>
);

export const labelToNowhere = () => (
  <Field label="Description"> {/* FAULT control-has-name */}
    <MarkdownEditor aria-label="Description" value={text} onChange={setText} /> {/* FAULT visible-label */}
  </Field>
);

// ---- Right: these must stay silent.

export const pointsAtTheEditor = () => (
  <Field htmlFor="description" label="Description">
    <MarkdownEditor id="description" aria-label="Description" value={text} onChange={setText} />
  </Field>
);
export const namedAlone = () => <MarkdownEditor aria-label="Comment" value={text} onChange={setText} />;
export const shown = () => <Markdown>{text}</Markdown>;
