import type { CSSProperties } from "react";

/**
 * The box of the rich editor, and the box that holds its place while it loads. It is `Textarea`'s box without the border, which the editor's frame
 * draws, so that Rich and Markdown look the same and stand equally high. `rows` counts lines of text, as on a text box: the room for them is inside
 * the padding, so the box is measured from its content. It is never lower than the `Textarea` in Markdown mode is: 16 steps, padding and all.
 * The number of rows comes from `richRows`, on the box or on an element around it.
 */
export const RICH_BOX = "box-content min-h-[max(var(--rich-rows)*1lh,--spacing(13))] px-2 py-1.5 text-body max-sm:text-title";
export const richRows = (rows: number) => ({ "--rich-rows": rows }) as CSSProperties;
