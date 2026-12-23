import { InlineValue } from "./inline-value";

const column = { display: "grid", gap: 4, maxWidth: 240 } as const;

/** At rest it reads as plain text. Point at it, or move to it with Tab, and it shows its edge. */
export const basic = () => (
  <div style={column}>
    <InlineValue aria-label="Owner: Robin Stone">Robin Stone</InlineValue>
  </div>
);

/** With something before the words. */
export const withMark = () => (
  <div style={column}>
    <InlineValue aria-label="Status: In progress">
      <span aria-hidden style={{ width: 8, height: 8, borderRadius: 999, background: "var(--warn)" }} />
      In progress
    </InlineValue>
  </div>
);

/** No value yet: the words say so, in the placeholder colour. */
export const empty = () => (
  <div style={column}>
    <InlineValue aria-label="Owner: nobody" className="text-placeholder">
      Nobody
    </InlineValue>
  </div>
);

/** While its picker is open it keeps its edge. A `PopoverTrigger` or `DropdownMenuTrigger` sets this by itself; here it is set by hand. */
export const open = () => (
  <div style={column}>
    <InlineValue aria-label="Owner: Robin Stone" data-state="open">
      Robin Stone
    </InlineValue>
  </div>
);

/** Disabled. */
export const disabled = () => (
  <div style={column}>
    <InlineValue aria-label="Owner: Robin Stone" disabled>
      Robin Stone
    </InlineValue>
  </div>
);
