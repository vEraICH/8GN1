import { InlineValue } from "./inline-value";

/** At rest it reads as plain text. Point at it, or move to it with Tab, and it shows its edge. */
export const basic = () => (
  <div className="grid gap-1 max-w-60">
    <InlineValue aria-label="Owner: Robin Stone">Robin Stone</InlineValue>
  </div>
);

/** With something before the words. */
export const withMark = () => (
  <div className="grid gap-1 max-w-60">
    <InlineValue aria-label="Status: In progress">
      <span aria-hidden className="w-2 h-2 rounded-full bg-warning" />
      In progress
    </InlineValue>
  </div>
);

/** No value yet: the words say so, in the placeholder colour. */
export const empty = () => (
  <div className="grid gap-1 max-w-60">
    <InlineValue aria-label="Owner: nobody" className="text-placeholder">
      Nobody
    </InlineValue>
  </div>
);

/** While its picker is open it keeps its edge. A `PopoverTrigger` or `DropdownMenuTrigger` sets this by itself; here it is set by hand. */
export const open = () => (
  <div className="grid gap-1 max-w-60">
    <InlineValue aria-label="Owner: Robin Stone" data-state="open">
      Robin Stone
    </InlineValue>
  </div>
);

/** Disabled. */
export const disabled = () => (
  <div className="grid gap-1 max-w-60">
    <InlineValue aria-label="Owner: Robin Stone" disabled>
      Robin Stone
    </InlineValue>
  </div>
);
