/**
 * How written text looks, in one place, so that what you edit looks like what you read.
 *
 * `written` is what `Markdown` puts on each element. `writtenInRich` says the same to the rich editor, which draws its own elements and takes
 * classes only from outside: every class of `written`, behind the element it is for. Tailwind finds a class name only when it stands in the
 * code in full, so the second list is written out. written-text.test.ts holds the two in step.
 *
 * This file and rich-box.tsx end in .tsx, though they draw nothing: the site and the picture harness look for class names in .tsx files only.
 *
 * Sizes are the type ladder, corners the corner dial, colours and weights the text roles, lines the theme's borders.
 */
export const written = {
  /** The whole text. */
  text: "flex flex-col gap-2 text-body role-default",
  h1: "mt-3 text-title role-strong first:mt-0",
  h2: "mt-3 text-body role-strong first:mt-0",
  h3: "mt-2 text-body role-strong first:mt-0",
  h4: "mt-2 text-small role-strong first:mt-0",
  ul: "flex list-disc flex-col gap-0.5 ps-6",
  ol: "flex list-decimal flex-col gap-0.5 ps-6",
  li: "[&>p+p]:mt-2 [&>:is(pre,blockquote,table,div)]:my-2",
  blockquote: "border-s-2 border-border-strong ps-3 role-subtle",
  hr: "border-border",
  a: "text-accent-text underline underline-offset-2",
  strong: "role-strong",
  del: "role-subtle",
  code: "corner-sm box-decoration-clone bg-surface-2 px-1 py-0.5 font-mono text-small",
  /** A block of code. The code in it lies on the block, and has no ground of its own. */
  pre: "overflow-x-auto corner-md border border-border bg-surface-2 p-2.5 font-mono text-small role-default [&>code]:bg-transparent [&>code]:p-0",
  table: "w-full border-collapse text-left text-small",
  th: "border border-border bg-surface-2 px-2 py-1 role-strong",
  td: "border border-border px-2 py-1",
} as const;

export const writtenInRich: Record<Exclude<keyof typeof written, "text">, string> = {
  h1: "[&_h1]:mt-3 [&_h1]:text-title [&_h1]:role-strong [&_h1]:first:mt-0",
  h2: "[&_h2]:mt-3 [&_h2]:text-body [&_h2]:role-strong [&_h2]:first:mt-0",
  h3: "[&_h3]:mt-2 [&_h3]:text-body [&_h3]:role-strong [&_h3]:first:mt-0",
  h4: "[&_:is(h4,h5,h6)]:mt-2 [&_:is(h4,h5,h6)]:text-small [&_:is(h4,h5,h6)]:role-strong [&_:is(h4,h5,h6)]:first:mt-0",
  ul: "[&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-0.5 [&_ul]:ps-6",
  ol: "[&_ol]:flex [&_ol]:list-decimal [&_ol]:flex-col [&_ol]:gap-0.5 [&_ol]:ps-6",
  li: "[&_li]:[&>p+p]:mt-2 [&_li]:[&>:is(pre,blockquote,table,div)]:my-2",
  blockquote: "[&_blockquote]:border-s-2 [&_blockquote]:border-border-strong [&_blockquote]:ps-3 [&_blockquote]:role-subtle",
  hr: "[&_hr]:border-border",
  a: "[&_a]:text-accent-text [&_a]:underline [&_a]:underline-offset-2",
  strong: "[&_strong]:role-strong",
  del: "[&_del]:role-subtle",
  code: "[&_code]:corner-sm [&_code]:box-decoration-clone [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-small",
  pre: "[&_pre]:overflow-x-auto [&_pre]:corner-md [&_pre]:border [&_pre]:border-border [&_pre]:bg-surface-2 [&_pre]:p-2.5 [&_pre]:font-mono [&_pre]:text-small [&_pre]:role-default [&_pre]:[&>code]:bg-transparent [&_pre]:[&>code]:p-0",
  table: "[&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-small",
  th: "[&_th]:border [&_th]:border-border [&_th]:bg-surface-2 [&_th]:px-2 [&_th]:py-1 [&_th]:role-strong",
  td: "[&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1",
};

/** The room before a numbered list whose last number has three digits or more: "100." is wider than the room of `ps-6`, and would stand outside
 *  the text. The browser draws it in figures of one width, which are wider than the "0" that `ch` stands for, so each digit has a little more. Undefined for a shorter list, which keeps that room. Given as a style, over the class, to both boxes. */
export const listRoom = (start: number, items: number): string | undefined => {
  const digits = String(start + items - 1).length;
  return digits > 2 ? `calc(${digits}ch + ${(5 + digits) / 10}em)` : undefined;
};
