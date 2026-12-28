import type { CSSProperties } from "react";

/**
 * The box of the rich editor, and the box that holds its place while it loads. It is `Textarea`'s box, so that Rich and Write look the same and
 * stand equally high. `rows` counts lines of text, as on a text box: the room for them is inside the padding and the border, so the box is
 * measured from its content. It is never lower than a `Textarea` is: 13 steps with its border, so 2 pixels less without.
 * The number of rows comes from `richRows`, on the box or on an element around it.
 */
export const RICH_BOX = "box-content min-h-[max(var(--rich-rows)*1lh,--spacing(13)-2px)] border border-border-strong bg-surface px-2 py-1.5 corner-sm text-body max-sm:text-title";
export const richRows = (rows: number) => ({ "--rich-rows": rows }) as CSSProperties;
