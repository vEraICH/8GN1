import * as React from "react";
import { createRoot } from "react-dom/client";
import { MarkdownEditor } from "../../plugin-markdown/src";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";

// The page of editor-tools.spec.ts: one editor with an owner of its text, which a test can read, slow down and change.
export interface Case {
  value: string;
  /** The owner takes a new text this many milliseconds late. */
  late?: number;
  /** The editor is in a popover, which the button "Open" opens. */
  popover?: boolean;
  maxLength?: number;
  /** What the owner makes of a text before it takes it. */
  changes?: "trims" | "shouts";
  /** A second editor, with an owner of its own, stands under the first. */
  second?: string;
}

export interface Owner {
  /** Every text `onChange` gave, in order. */
  given: string[];
  /** The text the owner holds now. */
  holds: () => string;
  /** A new text from outside, as a draft that is put back. */
  put: (value: string) => void;
}

const CHANGED = { trims: (text: string) => text.trim(), shouts: (text: string) => text.toUpperCase() };

function Drawn({ value: first, late, popover, maxLength, changes, second }: Case) {
  const [value, setValue] = React.useState(first);
  const holds = React.useRef(first);
  const given = React.useRef<string[]>([]);
  const take = (next: string) => {
    holds.current = next;
    setValue(next);
  };
  React.useLayoutEffect(() => {
    (window as unknown as { owner: Owner }).owner = { given: given.current, holds: () => holds.current, put: take };
  });
  const [other, setOther] = React.useState(second ?? "");
  const editor = (
    <MarkdownEditor
      aria-label="Words"
      value={value}
      maxLength={maxLength}
      onChange={(next) => {
        given.current.push(next);
        const made = changes ? CHANGED[changes](next) : next;
        if (late === undefined) take(made);
        else setTimeout(() => take(made), late);
      }}
    />
  );
  return popover ? (
    <Popover>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent aria-label="Edit" className="w-96 p-2">
        {editor}
      </PopoverContent>
    </Popover>
  ) : second !== undefined ? (
    <>
      {editor}
      <MarkdownEditor aria-label="More words" value={other} onChange={setOther} />
    </>
  ) : (
    editor
  );
}

export function draw(it: Case) {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <div style={{ padding: 16 }}>
        <Drawn {...it} />
      </div>
    </React.StrictMode>,
  );
}
