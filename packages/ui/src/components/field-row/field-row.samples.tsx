import { InlineValue } from "../inline-value/inline-value";
import { FieldRow } from "./field-row";

/** Rows of a label and its value. The values here are `InlineValue`s, which read as text until pointed at. */
export const rows = () => (
  <div style={{ maxWidth: 300 }}>
    <FieldRow label="Owner">
      <InlineValue aria-label="Owner: Robin Stone">Robin Stone</InlineValue>
    </FieldRow>
    <FieldRow label="Status">
      <InlineValue aria-label="Status: In progress">In progress</InlineValue>
    </FieldRow>
    <FieldRow label="Estimate">
      <InlineValue aria-label="Estimate: 6 hours">6 hours</InlineValue>
    </FieldRow>
  </div>
);

/** A value that cannot be changed is plain text, padded to line up with the others. */
export const readOnly = () => (
  <div style={{ maxWidth: 300 }}>
    <FieldRow label="Created">
      <span className="block px-2 text-foreground">3 March</span>
    </FieldRow>
    <FieldRow label="Owner">
      <InlineValue aria-label="Owner: Robin Stone">Robin Stone</InlineValue>
    </FieldRow>
  </div>
);
